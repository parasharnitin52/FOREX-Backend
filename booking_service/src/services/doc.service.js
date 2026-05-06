// import { Booking, Doc } from "../db/models.js";
// import { ApiError } from "../utils/apierror.js";
// import { generatePresignedUrl, getSignedDownloadUrl,PREFIX_MAP } from "./s3service.js";

// class DocumentService {
//   // Request presigned URL to upload a document
// //   async requestUpload({ bookingId, documentType, userId, fileName, contentType }) {
// //     const booking = await Booking.findByPk(bookingId);
// //     if (!booking) throw new ApiError(404, "Booking not found");

// //     const { uploadUrl, s3Key } = await generatePresignedUrl(documentType, userId, fileName, contentType);

// //     const doc = await Doc.create({
// //       bookingId,
// //       userId,
// //       documentType,
// //       filePath: s3Key,
// //       status: "UPLOADED",
// //     });

// //     return { doc: doc, uploadUrl, s3Key };
// //   }
// async requestUpload({ bookingId, documentType, userId, fileName, contentType }) {
//     if (!PREFIX_MAP[documentType]) throw new ApiError(400, "Invalid document type");

//     const booking = await Booking.findByPk(bookingId);
//     if (!booking) throw new ApiError(404, "Booking not found");

//     // Generate presigned upload URL
//     const { uploadUrl, s3Key } = await generatePresignedUrl(documentType, userId, fileName, contentType);

//     // Check if doc already exists
//     let doc = await Doc.findOne({ where: { bookingId, userId, documentType } });

//     if (doc) {
//       if (doc.status === "APPROVED") {
//         throw new ApiError(400, `${documentType} already approved, cannot re-upload`);
//       }
//       // Update for re-upload (reset status to PENDING)
//       await doc.update({ filePath: s3Key, status: "PENDING", reason: null });
//     } else {
//       doc = await Doc.create({
//         bookingId,
//         userId,
//         documentType,
//         filePath: s3Key,
//         status: "PENDING",
//       });
//     }

//     // Check if all required docs uploaded → update booking status
//     const requiredDocs = Object.keys(PREFIX_MAP);
//     const uploadedDocs = await Doc.findAll({ where: { bookingId, userId } });
//     const uploadedTypes = uploadedDocs.map(d => d.documentType);

//     if (requiredDocs.every(docType => uploadedTypes.includes(docType))) {
//       await booking.update({ status: "DOCUMENTS_UPLOADED" },{ where: { id: bookingId }});
//     }

//     return { document: doc, uploadUrl, s3Key };
//   }

//   // List all documents for a booking with temporary download URLs
//   async listByBooking(bookingId) {
//     const docs = await Doc.findAll({ where: { bookingId } });
//     const result = [];
//     for (const doc of docs) {
//       const downloadUrl = await getSignedDownloadUrl(doc.filePath);
//       result.push({
//         id: doc.id,
//         bookingId: doc.bookingId,
//         documentType: doc.documentType,
//         fileKey: doc.filePath,
//         downloadUrl,
//         status: doc.status,
//         reason: doc.reason,
//       });
//     }
//     return result;
//   }

//   async approve(documentId) {
//     const doc = await Doc.findByPk(documentId);
//     if (!doc) throw new ApiError(404, "Document not found");
//     await doc.update({ status: "APPROVED" });
//     return doc;
//   }

//   async reject(documentId, reason) {
//     const doc = await Doc.findByPk(documentId);
//     if (!doc) throw new ApiError(404, "Document not found");
//     if (!reason) throw new ApiError(400, "Reason is required");
//     await doc.update({ status: "REJECTED", reason });
//     return doc;
//   }
// }

// export default new DocumentService();

//testing push 

// import { Booking, Document } from "../db/models.js";
// import { ApiError } from "../utils/apiError.js";
// import bookingService from "./booking.service.js";
// import { generatePresignedUrl, getSignedDownloadUrl } from "./s3Service.js";

// class DocumentService {
//   // Request presigned URL to upload a document
//   async requestUpload({ bookingId, documentType, userId, fileName, contentType }) {
//     const booking = await Booking.findByPk(bookingId);
//     if (!booking) throw new ApiError(404, "Booking not found");

//     const { uploadUrl, s3Key } = await generatePresignedUrl(documentType, userId, fileName, contentType);

//     const doc = await Document.create({
//       bookingId,
//       userId,
//       documentType,
//       filePath: s3Key,
//       status: "UPLOADED",
//     });

//     if (booking.status === "PAYMENT_COMPLETED") {
//       await bookingService.markDocumentsUploaded(bookingId);
//     }

//     return { document: doc, uploadUrl, s3Key };
//   }

//   // List all documents for a booking with temporary download URLs
//   async listByBooking(bookingId) {
//     const docs = await Document.findAll({ where: { bookingId } });
//     const result = [];
//     for (const doc of docs) {
//       const downloadUrl = await getSignedDownloadUrl(doc.filePath);
//       result.push({
//         id: doc.id,
//         bookingId: doc.bookingId,
//         documentType: doc.documentType,
//         fileKey: doc.filePath,
//         downloadUrl,
//         status: doc.status,
//         reason: doc.reason,
//       });
//     }
//     return result;
//   }

//   async approve(documentId) {
//     const doc = await Document.findByPk(documentId);
//     if (!doc) throw new ApiError(404, "Document not found");
//     await doc.update({ status: "APPROVED", reason: null });
//     return doc;
//   }

//   async reject(documentId, reason) {
//     const doc = await Document.findByPk(documentId);
//     if (!doc) throw new ApiError(404, "Document not found");
//     if (!reason) throw new ApiError(400, "Reason is required");
//     await doc.update({ status: "REJECTED", reason });
//     return doc;
//   }
// }

// export default new DocumentService();




import { Booking, Doc } from "../db/models.js";
import { ApiError } from "../utils/apierror.js";
import { generatePresignedUrl, getSignedDownloadUrl, PREFIX_MAP, ensureObjectExists } from "./s3service.js";

class DocumentService {

  // Request presigned URL to upload a document
  async requestUpload({ bookingRef, documentType, userId, fileName, contentType }) {
    const booking = await Booking.findOne({ where: { bookingRef } });
    if (!booking) throw new ApiError(404, "Booking not found");
    if (!PREFIX_MAP[documentType]) throw new ApiError(400, "Invalid document type");

    const { uploadUrl, s3Key } = await generatePresignedUrl(documentType, userId, fileName, contentType);

    let doc = await Doc.findOne({
      where: { bookingRef, userId, documentType }
    });

    if (doc) {
      if (doc.status === "APPROVED") throw new ApiError(400, `${documentType} already approved`);
      await doc.update({ filePath: s3Key, status: "PENDING", reason: null });
    } else {
      doc = await Doc.create({
        bookingRef,
        userId,
        documentType,
        filePath: s3Key,
        status: "PENDING",
      });
    }

    // Check if all required docs uploaded → update booking status
    const requiredDocs = Object.keys(PREFIX_MAP);
    const uploadedDocs = await Doc.findAll({ where: { bookingRef, userId } });
    const uploadedTypes = uploadedDocs.map(d => d.documentType);

    if (requiredDocs.every(docType => uploadedTypes.includes(docType))) {
      await booking.update({ status: "DOCUMENTS_UPLOADED" });
    }

    return { document: doc, uploadUrl, s3Key, bookingRef };
  }

  // List all documents by bookingRef
  async listByBookingRef(bookingRef) {
    const booking = await Booking.findOne({ where: { bookingRef } });
    if (!booking) throw new ApiError(404, "Booking not found");

    const docs = await Doc.findAll({ where: { bookingRef } });
    const result = [];

    for (const doc of docs) {
      const downloadUrl = await getSignedDownloadUrl(doc.filePath);
      result.push({
        id: doc.id,
        bookingRef,
        userId: doc.userId,
        documentType: doc.documentType,
        downloadUrl,
        status: doc.status,
        reason: doc.reason || null,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
      });
    }

    return result;
  }
async approve(documentId) {
    // 1️⃣ Find document
    const doc = await Doc.findByPk(documentId);
    if (!doc) throw new ApiError(404, "Document not found");

    // 2️⃣ Approve the current document
    await doc.update({ status: "APPROVED", reason: null });

    // 3️⃣ Define mandatory document types
    const requiredDocs = ["passport_first", "passport_last", "ticket", "pan"];

    // 4️⃣ Fetch all docs for this booking
    const allDocs = await Doc.findAll({
      where: { bookingRef: doc.bookingRef },
      attributes: ["documentType", "status"],
    });

    // 5️⃣ Check that all mandatory docs exist and are approved
    const allApproved = requiredDocs.every((type) =>
      allDocs.some(
        (d) => d.documentType === type && d.status === "APPROVED"
      )
    );

    // 6️⃣ If all required docs are approved, mark booking as APPROVED
    if (allApproved) {
      await Booking.update(
        { status: "APPROVED" },
        { where: { bookingRef: doc.bookingRef } }
      );
    }

    // 7️⃣ Return updated document
    return doc;
  }

  async reject(documentId, reason) {
    const doc = await Doc.findByPk(documentId);
    if (!doc) throw new ApiError(404, "Document not found");
    if (!reason) throw new ApiError(400, "Reason is required");
    await doc.update({ status: "REJECTED", reason });
    return doc;
  }

  async verifyUpload({ bookingRef, documentType, userId }) {
    const doc = await Doc.findOne({ where: { bookingRef, userId, documentType } });
    if (!doc) throw new ApiError(404, "Document not found");

    const exists = await ensureObjectExists(doc.filePath);
    if (!exists) throw new ApiError(400, "File not found in S3. Upload may have failed.");

    // Update doc status if file exists
    await doc.update({ status: "UPLOADED" });

    return {
      bookingRef,
      documentType,
      userId,
      filePath: doc.filePath,
      status: "UPLOADED",
      verified: true,
    };
  }
}

export default new DocumentService();