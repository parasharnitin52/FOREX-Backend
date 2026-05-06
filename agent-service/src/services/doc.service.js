import { AgentDocument,Agent } from "../config/db.js";
import { ApiError } from "../utils/apierror.js";
import { generatePresignedUrl, getSignedDownloadUrl,ensureObjectExists } from "./agents3service.js";
import { verifyPanFromS3 } from "./deepvue.service.js";

class AgentDocumentService {
  async requestUpload({ agentId, documentType, fileName }) {
    if (!agentId) throw new ApiError(400, "agentId is required");
    if (!documentType) throw new ApiError(400, "documentType is required");
    if (!fileName) throw new ApiError(400, "fileName is required");

    const { uploadUrl, s3Key } = await generatePresignedUrl(documentType, agentId, fileName);
    console.log("Generated S3 Key:", s3Key);
    console.log("Generated Upload URL:", uploadUrl);
    let doc = await AgentDocument.findOne({ where: { agent_id: agentId, documentType } });
    if (doc) {
      const newStatus = doc.verification_status === "REJECTED" ? "PENDING" : "UPLOADED";
      await doc.update({ file_path: s3Key, verification_status: newStatus, reason: null });
    } else {
      doc = await AgentDocument.create({
        agent_id: agentId,
        documentType,
        file_path: s3Key,
        verification_status: "PENDING",
        //status: "PENDING",
      });
    }

    return { document: doc, uploadUrl, s3Key };
  }

  async listByAgent(agentId) {
    const docs = await AgentDocument.findAll({ where: { agent_id: agentId } });
    const result = [];
    for (const doc of docs) {
      const downloadUrl = await getSignedDownloadUrl(doc.file_path);
      result.push({
        id: doc.id,
        agentId: doc.agent_id,
        documentType: doc.documentType,
        filePath: doc.file_path,
        downloadUrl,
        status: doc.status,
        reason: doc.reason,
      });
    }
    return result;
  }

  async approve(documentId) {
  const doc = await AgentDocument.findByPk(documentId);
  if (!doc) throw new ApiError(404, "Document not found");

  await doc.update({ verification_status: "APPROVED", reason: null });

  // Fetch all documents of the agent
  const docs = await AgentDocument.findAll({ where: { agent_id: doc.agent_id } });

  // Helper function to check if a document type is approved
  const isApproved = (type) =>
    docs.some((d) => d.documentType === type && d.verification_status === "APPROVED");

  // Check for at least one from each required group
  const chequeOrPassbookApproved = isApproved("cancelled_cheque") || isApproved("passbook");
  const panOrGstApproved = isApproved("pan_certificate") || isApproved("gst_certificate");
  const businessLicenseApproved = isApproved("business_license");
  const agreementApproved = isApproved("agreement");

  // Final condition
  const allApproved =
    chequeOrPassbookApproved &&
    panOrGstApproved &&
    businessLicenseApproved &&
    agreementApproved;

  if (allApproved) {
    const agent = await Agent.findByPk(doc.agent_id);
    if (agent) {
      agent.verification_status = "CONFIRMED";
      await agent.save();
    }
  }

  return doc;
}


  async reject(documentId, reason) {
    if (!reason) throw new ApiError(400, "Reason is required");
    const doc = await AgentDocument.findByPk(documentId);
    if (!doc) throw new ApiError(404, "Document not found");
    await doc.update({ verification_status: "REJECTED", reason });
    // Revert agent status to PENDING if previously CONFIRMED
    const agent = await Agent.findByPk(doc.agent_id);
    if (agent && agent.verification_status === "CONFIRMED") {
      agent.verification_status = "PENDING";
      await agent.save();
    }
    return doc;
  }

  async verifyPanDocument(documentId) {
    const doc = await AgentDocument.findByPk(documentId);
    if (!doc) throw new ApiError(404, "Document not found");
    if (doc.documentType !== "pan_certificate")
      throw new ApiError(400, "Only PAN documents can be verified");

    const verificationResult = await verifyPanFromS3(doc.file_path);

    await doc.update({
      panNumber: verificationResult.panNumber,
      nameOnCard: verificationResult.nameOnCard,
      panVerified: verificationResult.verified,
      deepvueResponse: verificationResult.deepvueResponse,
      verification_status: verificationResult.verified ? "APPROVED" : "REJECTED",
    });

    return doc;
  }

  async verifyUpload(agentId, documentType) {
  if (!agentId) throw new ApiError(400, "agentId is required");
  if (!documentType) throw new ApiError(400, "documentType is required");

  // Find document record in DB
  const doc = await AgentDocument.findOne({ where: { agent_id: agentId, documentType } });
  if (!doc) throw new ApiError(404, "Document not found in database");

  // Check if file exists in S3
  const exists = await ensureObjectExists(doc.file_path);
  if (!exists) throw new ApiError(404, "File not found in S3 — upload might have failed");

  // Update document status to UPLOADED if not already
  if (doc.status !== "UPLOADED") {
    await doc.update({ status: "UPLOADED", reason: null });
  }

  return {
    message: "Upload verified successfully",
    document: {
      id: doc.id,
      agentId: doc.agent_id,
      documentType: doc.documentType,
      status: doc.status,
      filePath: doc.file_path,
    },
  };
}

}

export default new AgentDocumentService();


//test
//test2