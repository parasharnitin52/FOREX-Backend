// src/routes/agent.routes.js
import { Router } from "express";
import { createAgent, getAgents } from "../controllers/agent.controller.js";

const router = Router();

router.post("/", createAgent);
router.get("/", getAgents);

export default router;
  