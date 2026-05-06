import express from "express";
import { getAgentBookingsController,getAdminAgentBookings,exportAdminAgentBookingsCSV } from "../controllers/allbookings.controller.js";
import { verifyToken,verifyAgentAdmin, verifyAdmin } from "../middlewares/authmiddleware.js";

const router = express.Router();

// GET /api/agent/bookings
router.get("/agent/bookings",verifyToken,verifyAgentAdmin, getAgentBookingsController);
router.get("/agent/bookings/admin",verifyToken,verifyAdmin,getAdminAgentBookings);
router.get("/export",verifyToken,verifyAdmin,exportAdminAgentBookingsCSV);

export default router;
