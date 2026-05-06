

import express from "express";
//import multer from "multer";
//import path from "path";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  addBankAccount,
  getBankAccounts,
  getBankAccount,
  updateBankAccount,
  deleteBankAccount,
} from "../controllers/agentbank.controller.js";

const router = express.Router();
// const upload = multer({ dest: "uploads/cheques/" });

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, "uploads/"),
//   filename: (req, file, cb) => {
//     cb(null, `${Date.now()}-${file.originalname}`);
//   }
// });

// // Validate file type (e.g., only images and pdf)
// const fileFilter = (req, file, cb) => {
//   const allowedTypes = /jpeg|jpg|png|pdf/;
//   const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
//   if (extname) {
//     cb(null, true);
//   } else {
//     cb(new Error("Only images and PDF files are allowed"));
//   }
// };

// Max file size 5MB
// const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });


// ✅ Create new bank account
router.post("/bank-accounts",authMiddleware ,addBankAccount);

// ✅ Get all accounts
router.get("/bank-accounts",authMiddleware, getBankAccounts);

// ✅ Get single account
router.get("/bank-accounts/:accountId",authMiddleware, getBankAccount);

// ✅ Update account
router.put("/bank-accounts/:accountId",authMiddleware, updateBankAccount);

// ✅ Delete account
router.delete("/bank-accounts/:accountId",authMiddleware, deleteBankAccount);

// router.post("/bank-accounts/:accountId/upload-cheque", //upload.single("file"), uploadCheque);

export default router;
