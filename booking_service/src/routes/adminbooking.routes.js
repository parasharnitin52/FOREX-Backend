import express from "express";
import {
  getAllBookingsController,
  confirmBookingController,
  markDeliveredController,
  rejectBookingController,
  pendingBookingController,
  getTotalPaymentsCollected,
  getUserBookingsUser,
  getUserBookingss,
  upsertCharges,
  getCharges
} from "../controllers/adminbooking.controller.js";
import { 
  createTable,
  alterTable,
  getTableSchema,
  listTables,
  getTableColumns,
  executeSQL,
  
} from "../controllers/dbmanagement.controller.js";
import { verifyToken,verifyAdmin } from "../middlewares/authmiddleware.js";

const router = express.Router();

// Get all bookings
router.get("/",verifyToken,verifyAdmin, getAllBookingsController);

// Confirm
router.put("/:bookingId/status",verifyToken,verifyAdmin, confirmBookingController);

// Deliver
router.put("/:bookingId/deliver",verifyToken,verifyAdmin, markDeliveredController);

// Reject
router.put("/:bookingId/reject", rejectBookingController);

// Pending
router.put("/:bookingId/pending", pendingBookingController);

//PAYMENTS COLLECTED
router.get("/payments-collected", getTotalPaymentsCollected);

// Get User Bookings
router.get("/users/:userId",verifyToken,verifyAdmin, getUserBookingss);

router.get("/users/userdetails/:userId", getUserBookingss);


router.get("/userbookings/:userId", getUserBookingsUser);

router.post("/charges",verifyToken, upsertCharges);
router.get("/getcharges",verifyToken,getCharges);

// DB Management Routes
router.post("/db/tables/create", createTable);
router.post("/db/tables/alter", alterTable);
router.get("/db/tables/:name", getTableSchema);
router.get("/db/tables", listTables);
router.get("/db/columns/:table", getTableColumns);
router.post("/db/execute", executeSQL);

export default router;

//test
