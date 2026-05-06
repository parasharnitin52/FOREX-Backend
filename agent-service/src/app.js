import express from "express";
import dotenv from "dotenv";
import path from "path";
import cors from "cors";

// Routes
//import authRoutes from "./routes/authRoutes.js";
import authRoutes from "./routes/agentauth.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import rateRoutes from "./routes/rate.routes.js";
import payoutRoutes from "./routes/payout.routes.js";
import reportRoutes from "./routes/report.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import agentBankRoutes from "./routes/agentbank.routes.js";
import paymentDasboardRoutes from "./routes/paymentdashboard.routes.js";
import docRoutes from "./routes/doc.routes.js";

// Middlewares
import { errorHandler } from "./middlewares/error.middleware.js";

dotenv.config();

const app = express();
app.use(cors({
    origin: process.env.CORS_ORIGIN,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).send("agent-service is up and running!");
});
// Static folder for uploaded documents
app.use("/uploads", express.static(path.join(path.resolve(), "uploads")));

// API Routes
app.use("/api/agent/auth", authRoutes);
app.use("/api/agent/profile", profileRoutes);
app.use("/api/agent/rates", rateRoutes);
app.use("/api/agent/payouts", payoutRoutes);
app.use("/api/agent/reports", reportRoutes);
app.use("/api/agent/dashboard", dashboardRoutes);
app.use("/api/agent", agentBankRoutes);
app.use("/api/agent/payment",paymentDasboardRoutes);
app.use("/api/documents",docRoutes);


// Error Handling Middleware
app.use(errorHandler);

export default app;
