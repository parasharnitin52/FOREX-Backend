import express from "express";
import { initiateBookingPayment ,verifyPayment,handleWebhook,triggerBookingEmail} from "../controllers/payment.controller.js";

const router = express.Router();

/**
 * Initiate payment
 * You can pass bookingId either as URL param or in request body
 */
router.post("/pay/:bookingRef", initiateBookingPayment);
router.get("/verify/:orderId", verifyPayment); 
router.post("/webhook", handleWebhook);

router.post('/trigger-booking-email', triggerBookingEmail);


export default router;
