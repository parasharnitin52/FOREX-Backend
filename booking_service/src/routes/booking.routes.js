import express from "express";
import {
  // startBooking,
  // updateBookingStep,
  processBookingStepController,
  reviewBookingController,
  confirmBooking,
  listBookings,
  listAgentBookings,
  getAgentBookingSummary,
  getUserBookingSummary,
  getBookingDetailsControllerr,
  calculateForexAmount,
  createPaymentController,
  addAdminRemark,
  processSaleCurrency,
  saveDeclarations,
  addDeliveryDetails,
  addReceivingMethod,
  triggerBookingEmail,
  triggerSellBookingConfirmationEmail
} from "../controllers/booking.controller.js";
import { verifyToken,verifyAdmin ,verifyAgentAdmin} from "../middlewares/authmiddleware.js";
import { checkAgentPermission } from "../middlewares/checkpermission.js";

const router = express.Router();

// Start booking
// router.post("/:serviceType/start", verifyToken, startBooking);

// // Update booking step with step in params: orderDetails, travelDetails, travellerDetails
// router.put("/:id/update/:step", verifyToken, updateBookingStep);

router.post("/step", verifyToken,checkAgentPermission("Bookings","create"), processBookingStepController);
router.get("/:bookingRef/review", verifyToken, reviewBookingController);


// Confirm booking
router.put("/:bookingRef/confirm", verifyAdmin, confirmBooking);

// List bookings
router.get("/", verifyToken,checkAgentPermission("Bookings","view"), listBookings);
router.get("/agent", listAgentBookings);
router.get("/summary/:agentId", getAgentBookingSummary);
router.get("/summary/user/:userId", getUserBookingSummary);

//Booking Details
router.get("/:bookingRef/details",verifyAgentAdmin, getBookingDetailsControllerr);
router.get("/:bookingRef/detailss", getBookingDetailsControllerr);
router.post("/calculate-forex",calculateForexAmount);
router.post("/create-payment",verifyToken, createPaymentController);

router.put(
  "/:bookingRef/remark",
  verifyToken,
  // authenticateAdmin,
  addAdminRemark
);

router.post(
  "/sale-currency/process",
  verifyToken, // 🔒 USER token required
  processSaleCurrency
);
router.post(
  "/booking/declarations",verifyToken,
  saveDeclarations
);

router.post(
  "/booking/delivery-details",
  verifyToken,
  addDeliveryDetails
);


router.post(
  "/booking/receiving-method",
  verifyToken,
  addReceivingMethod
);
router.post("/trigger-booking-email", triggerBookingEmail);

router.post("/:bookingRef/trigger-sale-email",verifyToken,triggerSellBookingConfirmationEmail);

export default router;








