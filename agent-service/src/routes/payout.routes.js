import express from "express";
import { getPayouts, requestPayout, updatePayoutStatus } from "../controllers/payout.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/", getPayouts);
router.post("/", requestPayout);
router.put("/:id", updatePayoutStatus); // Admin can update

export default router;
