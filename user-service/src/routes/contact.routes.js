import express from "express";
import { submitContactForm, getAllContacts , createSubscriberController,getAllSubscribersController} from "../controllers/contact.controller.js";
import {verifyAdmin} from "../middlewares/auth.middleware.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
const router = express.Router();

router.post("/", submitContactForm);   // POST /api/contacts
router.get("/enquiry",verifyAdmin, getAllContacts);       // GET /api/contacts
router.post("/subscribe", createSubscriberController); // POST /api/contacts/subscribe
router.get("/subscribers",verifyAdmin, getAllSubscribersController); // GET /api/contacts/subscribers

export default router;
