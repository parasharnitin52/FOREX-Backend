import PaymentDashboardService from "../services/paymentdashboard.service.js";
import { logAudit } from "../utils/logaudit.js";

export async function getAgentDashboard(req, res) {
  try {
    const agentId = req.userId; // fetched from auth middleware
    const { page, limit, startDate, endDate } = req.query;

    const dashboard = await PaymentDashboardService.getAgentDashboard(agentId, { page, limit, startDate, endDate },req.headers.authorization);
    await logAudit({
      userId: agentId,
      userName: req.fullName,
      userType: req.role,
      activity: `Viewed agent payment dashboard (Page: ${page || 1}, Limit: ${limit || 'all'}, Range: ${startDate || 'N/A'} to ${endDate || 'N/A'})`,
    });

    res.status(200).json({
      statusCode: 200,
      data: dashboard,
      message: "Agent payment dashboard fetched",
      success: true
    });
  } catch (err) {
    console.error("Error fetching agent dashboard:", err);
    res.status(500).json({ statusCode: 500, message: "Internal server error", success: false });
  }
}

export async function exportAgentDashboardCSV(req, res) {
  try {
    const agentId = req.userId;
    const { startDate, endDate } = req.query;

    const csv = await PaymentDashboardService.exportAgentDashboard(agentId, { startDate, endDate },req.headers.authorization);
    await logAudit({
      userId: agentId,
      userName: req.fullName,
      userType: req.role,
      activity: `Exported agent payment dashboard CSV (Range: ${startDate || 'N/A'} to ${endDate || 'N/A'})`,
    });

    res.header("Content-Type", "text/csv");
    res.attachment(`agent_dashboard_${Date.now()}.csv`);
    return res.send(csv);
  } catch (err) {
    console.error("Error exporting agent dashboard CSV:", err);
    res.status(500).json({ statusCode: 500, message: "Failed to export CSV", success: false });
  }
}


// import agentDashboardService from "../services/paymentDashboard.service.js";
// import { ApiResponse } from "../utils/apiResponse.js";
// import { ApiError } from "../utils/apiError.js";

// // Earnings Summary
// export const getEarningsSummary = async (req, res) => {
//   try {
//     console.log("Fetching earnings summary for userId:", req.userId);
//     const data = await agentDashboardService.getEarningsSummary(req.userId);
//     console.log("Earnings summary data:", data);
//     return res
//       .status(200)
//       .json(new ApiResponse(200, data, "Agent earnings summary"));
//   } catch (error) {
//     console.error("Error in getEarningsSummary:", error);
//     return res
//       .status(error.statusCode || 500)
//       .json(
//         new ApiError(
//           error.statusCode || 500,
//           error.message || "Something went wrong",
//           error.errors || []
//         )
//       );
//   }
// };

// // Transactions
// export const getTransactions = async (req, res) => {
//   try {
//     console.log("Fetching transactions for userId:", req.userId, req.query);
//     const data = await agentDashboardService.getTransactions(
//       req.userId,
//       req.query.page,
//       req.query.limit,
//       req.query.product
//     );
//     console.log("Transactions data:", data);
//     return res
//       .status(200)
//       .json(new ApiResponse(200, data, "Transactions fetched"));
//   } catch (error) {
//     console.error("Error in getTransactions:", error);
//     return res
//       .status(error.statusCode || 500)
//       .json(
//         new ApiError(
//           error.statusCode || 500,
//           error.message || "Something went wrong",
//           error.errors || []
//         )
//       );
//   }
// };

// // Payouts
// export const getPayouts = async (req, res) => {
//   try {
//     console.log("Fetching payouts for userId:", req.userId, req.query);
//     const data = await agentDashboardService.getPayouts(
//       req.userId,
//       req.query.page,
//       req.query.limit
//     );
//     console.log("Payouts data:", data);
//     return res
//       .status(200)
//       .json(new ApiResponse(200, data, "Payouts fetched"));
//   } catch (error) {
//     console.error("Error in getPayouts:", error);
//     return res
//       .status(error.statusCode || 500)
//       .json(
//         new ApiError(
//           error.statusCode || 500,
//           error.message || "Something went wrong",
//           error.errors || []
//         )
//       );
//   }
// };





// // import agentDashboardService from "../services/paymentDashboard.service.js";
// // import { ApiResponse } from "../utils/apiResponse.js";
// // import { ApiError } from "../utils/apiError.js";

// // // Earnings Summary
// // export const getEarningsSummary = async (req, res) => {
// //   try {
// //     const data = await agentDashboardService.getEarningsSummary(req.params.agentId);
// //     return res
// //       .status(200)
// //       .json(new ApiResponse(200, data, "Agent earnings summary"));
// //   } catch (error) {
// //     return res
// //       .status(error.statusCode || 500)
// //       .json(new ApiError(error.statusCode || 500, error.message));
// //   }
// // };

// // // Transactions
// // export const getTransactions = async (req, res) => {
// //   try {
// //     const data = await agentDashboardService.getTransactions(
// //       req.params.agentId,
// //       req.query.page,
// //       req.query.limit,
// //       req.query.product
// //     );
// //     return res
// //       .status(200)
// //       .json(new ApiResponse(200, data, "Transactions fetched"));
// //   } catch (error) {
// //     return res
// //       .status(error.statusCode || 500)
// //       .json(new ApiError(error.statusCode || 500, error.message));
// //   }
// // };

// // // Payouts
// // export const getPayouts = async (req, res) => {
// //   try {
// //     const data = await agentDashboardService.getPayouts(
// //       req.params.agentId,
// //       req.query.page,
// //       req.query.limit
// //     );
// //     return res
// //       .status(200)
// //       .json(new ApiResponse(200, data, "Payouts fetched"));
// //   } catch (error) {
// //     return res
// //       .status(error.statusCode || 500)
// //       .json(new ApiError(error.statusCode || 500, error.message));
// //   }
// // };
