//express 
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler} from "./middlewares/errorhandler.middleware.js";
import userRoutes from "./routes/user.routes.js";
import adminRoutes from "./routes/admin.routes.js"
import ratingRoutes from "./routes/rating.routes.js";
import paymentRoutes from './routes/payment.routes.js';
import roleRoutes from "./routes/role.routes.js";
import agentRoutes from "./routes/agent.routes.js";
// import bookingRoutes from "./routes/booking.routes.js";
import auditLogRoutes from "./routes/auditlog.routes.js";
import permissionRoutes from "./routes/permission.routes.js";
import rolePermissionRoutes from "./routes/rolepermission.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import kycRoutes from "./routes/kyc.routes.js";
import uploadRoutes from './routes/upload.routes.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
// import auditLogRoutes from "./routes/auditLog.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
// Needed for ES modules:
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import bankRoutes from "./routes/bankroutes.js";

import userAddressRoutes from "./routes/useraddress.routes.js";
const app = express();

//for domain setup 

app.use((req, res, next) => {
  console.log('Incoming request path:', req.path);
  next();
});

// Apply CORS
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*'}));

    
// Add this middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1/permissions", permissionRoutes);
app.use("/api/v1/roles", rolePermissionRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/v1/roles", roleRoutes);
// app.use("/api/v1/audit-logs", auditLogRoutes);

 app.use("/api/v1/admin", adminRoutes);

app.use("/api/v1/agents", agentRoutes);
app.use("/api/kyc", kycRoutes);
// Parse incoming JSON and URL-encoded data
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true }));

// Serve static files and parse cookies
app.use(express.static("public"));
app.use(cookieParser());

// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).send("user-service is up and running!");
});

// Import user routes
app.use("/v1/auth", userRoutes);
//app.use("/v1/admin", adminRoutes);
app.use("/v1/rating", ratingRoutes);
app.use("/v1/payment", paymentRoutes);

app.use("/api/user/addresses", userAddressRoutes);

app.use('/v1/upload', uploadRoutes);
// Serve uploads from root folder
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));
// app.use("/bookings", bookingRoutes);
// Add the error handler as the **last middleware**
app.use(errorHandler);

app.use("/api/user/banks", bankRoutes);

app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/v1/auth", auditLogRoutes);
app.use("/", auditLogRoutes);
export { app };



