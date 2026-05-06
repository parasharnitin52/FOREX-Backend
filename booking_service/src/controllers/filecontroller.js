// // import DocumentService from "../services/doc.service.js";

// // export async function getUploadUrl(req, res) {
// //   try {
// //     const { bookingId, documentType, fileName, contentType, userId: bodyUserId } = req.body;
// //     const { role, sub: tokenId } = req.user;

// //     // Role-based userId
// //     const userId = role === "AGENT" ? bodyUserId : tokenId;
// //     if (!userId) return res.status(400).json({ success: false, message: "userId is required" });

// //     const result = await DocumentService.requestUpload({
// //       bookingId,
// //       documentType,
// //       userId,
// //       fileName,
// //       contentType,
// //     });

// //     res.json({ success: true, ...result });
// //   } catch (err) {
// //     res.status(err.status || 500).json({ success: false, message: err.message });
// //   }
// // }

// // export async function listDocuments(req, res) {
// //   try {
// //     const { bookingId } = req.params;
// //     const documents = await DocumentService.listByBooking(bookingId);
// //     res.json({ success: true, documents });
// //   } catch (err) {
// //     res.status(err.status || 500).json({ success: false, message: err.message });
// //   }
// // }
// import DocumentService from "../services/doc.service.js";
// import { successResponse,errorResponse } from "../utils/apiresponse.js";
// import { getSignedDownloadUrl } from "../services/s3service.js";

// export async function getUploadUrl(req, res) {
//   try {
//     const { bookingId, documentType, fileName, contentType } = req.body;
//     const { role, sub: tokenId } = req.user;

//     // Determine userId or agentId based on role
//     const userId = role === "AGENT" ? req.user.sub : tokenId;
//     if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

//     // Request S3 presigned URL
//     const result = await DocumentService.requestUpload({
//       bookingId,
//       documentType,
//       userId,
//       fileName,
//       contentType,
//     });

//     res.json({ success: true, ...result });
//   } catch (err) {
//     res.status(err.status || 500).json({ success: false, message: err.message });
//   }
// }

// export async function listDocuments(req, res) {
//   try {
//     const { bookingId } = req.params;
//     const documents = await DocumentService.listByBooking(bookingId);
//     res.json({ success: true, documents });
//   } catch (err) {
//     res.status(err.status || 500).json({ success: false, message: err.message });
//   }
// }

// // Admin approve
// export const approveDocument = async (req, res) => {
//   try {
//     const doc = await DocumentService.approve(req.params.id);
//     const downloadUrl = await getSignedDownloadUrl(doc.filePath);

//     const responseData = {
//       id: doc.id,
//       bookingId: doc.bookingId,
//       userId: doc.userId,
//       documentType: doc.documentType,
//       //filePath: doc.filePath,
//       downloadUrl,
//       status: doc.status,
//       createdAt: doc.createdAt,
//       updatedAt: doc.updatedAt,
//     };
//     return successResponse(res, "Document approved", responseData);
//   } catch (e) {
//     return errorResponse(res, e.message);
//   }
// };

// // Admin reject
// export const rejectDocument = async (req, res) => {
//   try {
//     const doc = await DocumentService.reject(req.params.id, req.body.reason);
//     const downloadUrl = await getSignedDownloadUrl(doc.filePath);

//     const responseData = {
//       id: doc.id,
//       bookingId: doc.bookingId,
//       userId: doc.userId,
//       documentType: doc.documentType,
//       //filePath: doc.filePath,
//       downloadUrl,
//       status: doc.status,
//       reason: doc.reason, // include reason for rejected document
//       createdAt: doc.createdAt,
//       updatedAt: doc.updatedAt,
//     };
//     return successResponse(res, "Document rejected", doc);
//   } catch (e) {
//     return errorResponse(res, e.message);
//   }
// };



import DocumentService from "../services/doc.service.js";
import { successResponse, errorResponse } from "../utils/apiresponse.js";
import { getSignedDownloadUrl } from "../services/s3service.js";

// Upload URL
export async function getUploadUrl(req, res) {
  try {
    const { bookingRef, documentType, fileName, contentType } = req.body;
    const userId = req.user.sub;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const result = await DocumentService.requestUpload({
      bookingRef,
      documentType,
      userId,
      fileName,
      contentType,
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}


export async function getUploadUrll(req, res) {
  try {
    const { bookingRef, documentType, fileName, contentType } = req.body;

    // ✅ userId comes from params (not token)
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required in params",
      });
    }

    const result = await DocumentService.requestUpload({
      bookingRef,
      documentType,
      userId,
      fileName,
      contentType,
    });

    return res.status(200).json({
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



// List documents
export async function listDocuments(req, res) {
  try {
    const { bookingRef } = req.params;
    const documents = await DocumentService.listByBookingRef(bookingRef);
    res.json({ success: true, documents });
  } catch (err) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
}

// Approve document
export const approveDocument = async (req, res) => {
  try {
    const doc = await DocumentService.approve(req.params.id);
    const downloadUrl = await getSignedDownloadUrl(doc.filePath);

    return successResponse(res, "Document approved", {
      id: doc.id,
      bookingRef: doc.bookingRef,
      userId: doc.userId,
      documentType: doc.documentType,
      downloadUrl,
      status: doc.status,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  } catch (e) {
    return errorResponse(res, e.message, e.statusCode || 500);
  }
};

// Reject document
export const rejectDocument = async (req, res) => {
  try {
    const doc = await DocumentService.reject(req.params.id, req.body.reason);
    const downloadUrl = await getSignedDownloadUrl(doc.filePath);

    return successResponse(res, "Document rejected", {
      id: doc.id,
      bookingRef: doc.bookingRef,
      userId: doc.userId,
      documentType: doc.documentType,
      downloadUrl,
      status: doc.status,
      reason: doc.reason,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  } catch (e) {
    return errorResponse(res, e.message, e.statusCode || 500);
  }
};

export const verifyDocumentUpload = async (req, res, next) => {
  try {
    const { bookingRef, documentType } = req.body;
    const userId = req.user.sub; // or however you get userId

    const result = await DocumentService.verifyUpload({ bookingRef, documentType, userId });
    res.status(200).json({
      success: true,
      message: "Document verified successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

