// src/controllers/agent.controller.js
//import { Agent } from "../db/index.js"; // adjust import to how you export models

// Create new agent
export const createAgent = async (req, res) => {
  try {
    const agent = await Agent.create(req.body);
    res.status(201).json({
      success: true,
      message: "Agent created successfully",
      data: agent,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
}; 

// Get all agents
export const getAgents = async (req, res) => {
  try {
    const agents = await Agent.findAll();
    res.status(200).json({
      success: true,
      message: "Agents fetched successfully",
      data: agents,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};
