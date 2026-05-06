import express from "express";
import multer from "multer";
import { extractPAN, verifyPAN } from "../controllers/kyc.controller.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// Upload + OCR
router.post("/ocr/pan", upload.single("document1"), extractPAN);

// PAN verification
router.post("/verify-pan", verifyPAN);

export default router;
