import express from "express";
import bodyParser from "body-parser";

import adminExchangeRateRoutes from "./routes/adminexchangerate.routes.js";
import adminSchedulerRoutes from "./routes/adminscheduler.routes.js";
import currencyRoutes from "./routes/currency.routes.js";
import schedulerRoutes from "./routes/scheduler.routes.js";
import cors from "cors";

const app = express();
app.use(express.json());
app.use(bodyParser.json());

app.use(cors({
    origin: process.env.CORS_ORIGIN   || '*' }));

// Admin routes
app.use("/admin/exchange-rates", adminExchangeRateRoutes);
app.use("/admin/scheduler", adminSchedulerRoutes);
app.use("/admin/rates", schedulerRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).send("forex-service is up and running!");
});

//currency Convertor
app.use("/api/currency", currencyRoutes);

export default app;
