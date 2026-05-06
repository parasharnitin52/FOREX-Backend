import { Router } from "express";
import { currencyConvertController } from "../controllers/currency.controller.js";

const router = Router();

router.post("/convert", currencyConvertController);

export default router;
