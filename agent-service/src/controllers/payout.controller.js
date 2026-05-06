// import Payout from "../models/payoutModel.js";
// import {Agent} from "../config/db.js";
// import { Op } from "sequelize";

// // Get all payouts for the logged-in agent (with search, pagination, and date range)
// export const getPayouts = async (req, res) => {
//   try {
//     const { page = 1, limit = 10, status, start, end, search } = req.query;
//     const offset = (page - 1) * limit;

//     let whereClause = { agent_id: req.agent.id };

//     if (status) {
//       whereClause.status = status; // Paid / Pending
//     }

//     if (start && end) {
//       whereClause.createdAt = {
//         [Op.between]: [new Date(start), new Date(end)]
//       };
//     }

//     if (search) {
//       whereClause.transaction_id = { [Op.iLike]: `%${search}%` };
//     }

//     const { rows: payouts, count } = await Payout.findAndCountAll({
//       where: whereClause,
//       order: [["createdAt", "DESC"]],
//       limit: parseInt(limit),
//       offset: parseInt(offset),
//     });

//     res.json({
//       payouts,
//       pagination: {
//         total: count,
//         page: parseInt(page),
//         pages: Math.ceil(count / limit)
//       }
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// // Request a new payout
// export const requestPayout = async (req, res) => {
//   try {
//     const { amount, payment_method, transaction_id, payout_date } = req.body;

//     if (!amount || !payment_method)
//       return res.status(400).json({ message: "Amount and payment method are required" });

//     const payout = await Payout.create({
//       agent_id: req.agent.id,
//       amount,
//       payment_method,
//       transaction_id,
//       payout_date
//     });

//     res.status(201).json({ message: "Payout requested successfully", payout });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// // Update payout status (Admin only)
// export const updatePayoutStatus = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { status } = req.body; // Paid / Pending

//     const payout = await Payout.findByPk(id);
//     if (!payout) return res.status(404).json({ message: "Payout not found" });

//     await payout.update({ status });
//     res.json({ message: "Payout status updated", payout });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Server error" });
//   }
// };
import { Payout } from "../config/db.js"; // now it's the actual model
import { Agent } from "../config/db.js";
import { Op } from "sequelize";

// Helper to get integer agent_id from UUID
const getAgentId = async (userId) => {
  const agent = await Agent.findOne({ where: { userId } });
  if (!agent)
    return res.status(400).json({
      statusCode: 200,
      data: {
        statusCode: 404,
        data: null
      },
      message: "Agent not found",
      success: false
    });
  return agent.id;
};

// Get all payouts for the logged-in agent (with search, pagination, and date range)
export const getPayouts = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, start, end, search } = req.query;
    const offset = (page - 1) * limit;

    // Get integer agent_id
    const agent_id = await getAgentId(req.userId);

    let whereClause = { agent_id };

    if (status) whereClause.status = status;
    if (start && end) {
      whereClause.createdAt = { [Op.between]: [new Date(start), new Date(end)] };
    }
    if (search) {
      whereClause.transaction_id = { [Op.iLike]: `%${search}%` };
    }

    const { rows: payouts, count } = await Payout.findAndCountAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    return res.status(200).json({
      statusCode: 200,
      data: {
        statusCode: 200,
        data: {
          payouts,
          pagination: {
            total: count,
            page: parseInt(page),
            pages: Math.ceil(count / limit),
          },
        },
        message: payouts.length > 0 ? "Payouts fetched successfully" : "No payouts found",
        success: true,
      },
      message: "Payouts API",
      success: true,
    });
  } catch (error) {
    //console.error(error);
    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: {},
        message: error.message || "Server error",
        success: false,
      },
      message: "Payouts API",
      success: false,
    });
  }
};

// Request a new payout
export const requestPayout = async (req, res) => {
  try {
    const { amount, payment_method, transaction_id, payout_date } = req.body;

    if (!amount || !payment_method) {
      return res.status(400).json({
        statusCode: 200,
        data: {
          statusCode: 400,
          data: {},
          message: "Amount and payment method are required",
          success: false,
        },
        message: "Payouts API",
        success: false,
      });
    }

    const agent_id = await getAgentId(req.userId);

    const payout = await Payout.create({
      agent_id,
      amount,
      payment_method,
      transaction_id,
      payout_date,
    });

    return res.status(201).json({
      statusCode: 200,
      data: {
        statusCode: 201,
        data: { payout },
        message: "Payout requested successfully",
        success: true,
      },
      message: "Payouts API",
      success: true,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: {},
        message: error.message || "Server error",
        success: false,
      },
      message: "Payouts API",
      success: false,
    });
  }
};

// Update payout status (Admin only)
export const updatePayoutStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const payout = await Payout.findByPk(id);
    if (!payout) 
    return res.status(404).json({
        statusCode: 200,
        data: {
          statusCode: 404,
          data: {},
          message: "Payout not found",
          success: false,
        },
        message: "Payouts API",
        success: false,
      });

    await payout.update({ status });
    return res.status(200).json({
      statusCode: 200,
      data: {
        statusCode: 200,
        data: { payout },
        message: "Payout status updated successfully",
        success: true,
      },
      message: "Payouts API",
      success: true,
    });
  } catch (error) {
    //console.error(error);
    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: {},
        message: error.message || "Server error",
        success: false,
      },
      message: "Payouts API",
      success: false,
    });
  }
};
