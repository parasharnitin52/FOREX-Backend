import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";

import bookingRoutes from "./routes/booking.routes.js";
//import travellerRoutes from "./routes/traveller.routes.js";
//import documentRoutes from "./routes/document.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import bookingDetailsRoutes from "./routes/bookingdetails.routes.js";
import allBookingRoutes from "./routes/allbookings.routes.js";
//import transferRoutes from "./routes/transfer.routes.js";
import adminBookingRoutes from "./routes/adminbooking.routes.js";
import paymentDashboardRoutes from "./routes/paymentdasboard.routes.js";
import adminDashboardRoutes from "./routes/adminpaymentdashboard.routes.js";
import fileRoutes from "./routes/fileroutes.js";

import { errorHandler } from "./middlewares/errormiddleware.js";


const app = express();

// ✅ Global Middlewares
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// ✅ Serve static files for uploaded documents
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));


// ✅ API Routes
app.use("/api/bookings", bookingRoutes);
//app.use("/api/travellers", travellerRoutes);
//app.use("/api/documents", documentRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/bookings", bookingDetailsRoutes);
app.use("/api/all",allBookingRoutes);
//app.use("/api", transferRoutes);
app.use("/api/admin/bookings", adminBookingRoutes);
app.use("/api",paymentDashboardRoutes);
app.use("/api/admin/payment", adminDashboardRoutes);
app.use("/api",fileRoutes);
 
 
// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).send("booking-service is up and running!");
});

// ✅ Error Handling Middleware
app.use(errorHandler);

export default app;
