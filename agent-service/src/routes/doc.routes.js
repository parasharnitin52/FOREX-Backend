import express from "express";
import {
  uploadDocumentController,
  listDocumentsController,
  approveDocumentController,
  rejectDocumentController,
  verifyUploadController,
  uploadDocumentControllerr
} from "../controllers/doc.controller.js";
import { verifyPanController } from "../controllers/doc.controller.js";
import { authMiddleware,authorizeRole } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Upload a document
router.post("/upload", authMiddleware, uploadDocumentController);

router.post(
  "/upload/:agentId/upload-document",
  uploadDocumentControllerr
);


// List agent documents
router.get("/", authMiddleware, listDocumentsController);

// Approve document (admin only)
router.put("/approve/:documentId",  approveDocumentController);

// Reject document (admin only)
router.put("/reject/:documentId", rejectDocumentController);

router.post("/:documentId/verify-pan",authMiddleware,authorizeRole(["admin"]), verifyPanController);
router.post("/verify-upload",authMiddleware,authorizeRole(["admin","agent"]), verifyUploadController);


export default router;
