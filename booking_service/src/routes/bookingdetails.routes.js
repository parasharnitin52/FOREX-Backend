import express from "express";
import { getBookingDetailsController } from "../controllers/bookingdetails.controller.js";
import { verifyToken} from "../middlewares/authmiddleware.js";

const router = express.Router();

// ✅ Get complete booking details by booking ID
// Method: GET
// URL: /api/bookings/:id/details
router.get("/:bookingRef/details", verifyToken, getBookingDetailsController);

export default router;
//git