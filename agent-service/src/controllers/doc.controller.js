import AgentDocumentService from "../services/doc.service.js";
import { Agent } from "../config/db.js";
import { logAudit } from "../utils/logaudit.js";

// Upload a document (jpg/png only)
export async function uploadDocumentController(req, res) {
  try {
    const { documentType, fileName } = req.body;

    // Get agentId from logged-in user
    const agent = await Agent.findOne({ where: { userId: req.userId } });
    if (!agent) return res.status(400).json({ success: false, message: "Agent not found" });

    const result = await AgentDocumentService.requestUpload({
      agentId: agent.id,
      documentType,
      fileName,
    });

    // Clean document object before sending response
    if (result.document && result.document.dataValues) {
      const { reason, ...cleanedDocument } = result.document.dataValues;
      result.document = cleanedDocument;
    }
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: `Uploaded document: ${documentType} (${fileName})`,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}


export async function uploadDocumentControllerr(req, res) {
  try {
    const { documentType, fileName } = req.body;
    const { agentId } = req.params; // ✅ Get from params

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "agentId is required in params",
      });
    }

    // ✅ Check agent exists
    const agent = await Agent.findOne({ where: { id: agentId } });
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    const result = await AgentDocumentService.requestUpload({
      agentId: agent.id,
      documentType,
      fileName,
    });

    // ✅ Clean document object before sending response
    if (result.document && result.document.dataValues) {
      const { reason, ...cleanedDocument } = result.document.dataValues;
      result.document = cleanedDocument;
    }

    // ✅ Optional: Audit log (without token info)
    await logAudit({
      userId: agent.userId, // since no token, use agent's userId
      userName: "SYSTEM_UPLOAD",
      userType: "ADMIN",
      activity: `Uploaded document: ${documentType} (${fileName})`,
    });

    return res.json({
      success: true,
      ...result,
    });

  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
    });
  }
}



// List all documents for an agent
export async function listDocumentsController(req, res) {
  try {
    const agent = await Agent.findOne({ where: { userId: req.userId } });
    if (!agent) return res.status(400).json({ success: false, message: "Agent not found" });

    const documents = await AgentDocumentService.listByAgent(agent.id);
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: "Viewed all uploaded documents",
    });
    res.json({ success: true, documents });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

// Approve document (Admin only)
export async function approveDocumentController(req, res) {
  try {
    const { documentId } = req.params;
    const doc = await AgentDocumentService.approve(documentId);
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: `Approved document (ID: ${documentId})`,
    });
    res.json({ success: true, document: doc });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

// Reject document (Admin only)
export async function rejectDocumentController(req, res) {
  try {
    const { documentId } = req.params;
    const { reason } = req.body;
    const doc = await AgentDocumentService.reject(documentId, reason);
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: `Rejected document (ID: ${documentId}) Reason: ${reason}`,
    });
    res.json({ success: true, document: doc });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

// Verify PAN (Admin or automated)
export async function verifyPanController(req, res) {
  try {
    const { documentId } = req.params;
    const doc = await AgentDocumentService.verifyPanDocument(documentId);
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: `Verified PAN document (ID: ${documentId})`,
    });
    res.json({ success: true, document: doc });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

export async function verifyUploadController(req, res) {
  try {
    const { documentType } = req.body;

    // Get agentId from logged-in user
    const agent = await Agent.findOne({ where: { userId: req.userId } });
    if (!agent) return res.status(400).json({ success: false, message: "Agent not found" });

    const result = await AgentDocumentService.verifyUpload(agent.id, documentType);

    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: `Verified upload for document: ${documentType}`,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}