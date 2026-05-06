import express from "express";
import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  getAddress
} from "../controllers/useraddress.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.use(verifyJWT);
// GET all addresses
router.get("/", getAddresses);

// GET specific address by addressId
router.get("/:addressId", getAddress);

// CREATE address
router.post("/", createAddress);

// UPDATE address
router.put("/:addressId", updateAddress);

// DELETE address
router.delete("/:addressId", deleteAddress);

export default router;
