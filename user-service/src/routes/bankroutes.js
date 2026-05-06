import express from "express";
import {
  addBankAccountController,
  editBankAccountController,
  getBankAccountsController,
  deleteBankAccountController,
  getBankAccountController
} from "../controllers/bankcontroller.js";
import{ verifyJWT } from "../middlewares/auth.middleware.js";


const router = express.Router();

// All routes require authentication
router.use( verifyJWT );

// CRUD routes
router.post("/", addBankAccountController);              // Add
router.put("/:id", editBankAccountController);          // Edit
router.get("/", getBankAccountsController);             // Get all
router.delete("/:id", deleteBankAccountController);  
// Get a specific bank account
router.get("/:id", getBankAccountController);
   // Delete

export default router;
