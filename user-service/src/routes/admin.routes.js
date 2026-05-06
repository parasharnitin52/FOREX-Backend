import { Router } from "express";

import { verifyToken, verifyAdmin, verifyJWT, authMiddleware } from "../middlewares/auth.middleware.js";
import { getAuditLogs } from "../controllers/admin.contoller.js";  // ✅ fixed typo

import { 
  getBookingDocumentsController,
  approveDocumentController,
  rejectDocumentController,
  getAllBookingsController,
  addUserInterestQuestionController,
  changeQuestionStatusContoller,
  fetchAllActiveQuestionsController,
  getUserStats,
  getAllUsers,
  getUserById,
  suspendUser,
  fetchUsersInBatches,
  getUserDashboardCountsController,
  getUsersDetails,
  getAllRatings,
  updateRatingStatus,
  getSpecificBookingController,
  
  getAgentAllBookings,
  getUserAllBookings,
  exportAgentBookingsToCsvController,
  markDeliveredController

} from "../controllers/admin.contoller.js"; // ✅ fixed typo
import { updateRolePermissionController ,getRolePermissionsByRoleNameController} from "../controllers/permission.controller.js";

//import { exportAgentBookingsToCsvController } from "../services/admin.service.js";

import { 
  createTable,
  alterTable,
  getTableSchema,
  listTables,
  getTableColumns,
  executeSQL,
  exportFullDatabase
} from "../controllers/dbmanagement.controller.js";
//import { verify } from "jsonwebtoken";

const router = Router();

// User Interest Question Routes
router.post("/add-user-interest-question", addUserInterestQuestionController);
router.get("/get-user-interest-questions", fetchAllActiveQuestionsController);
router.post("/change-question-status/:id", changeQuestionStatusContoller);

// Ratings Routes
router.get("/ratings", getAllRatings);
router.patch("/rating/:ratingId/status", updateRatingStatus);

// User Routes
router.get("/users", verifyAdmin, getAllUsers);
router.get("/user-dashboard-counts", getUserDashboardCountsController);
router.get("/user-stats", verifyAdmin, getUserStats);
router.get("/user/:id", verifyAdmin, getUserById);
router.get("/users/:id",  getUserById);
router.patch("/suspend/:userId", verifyAdmin, suspendUser);
router.post("/get-users/batch", fetchUsersInBatches);


// DB Management Routes
router.post("/db/tables/create", createTable);
router.post("/db/tables/alter", alterTable);
router.get("/db/tables/:name", getTableSchema);
router.get("/db/tables", listTables);
router.get("/db/columns/:table", getTableColumns);
router.post("/db/execute", executeSQL);

// DB Export Route
router.get("/db/export", exportFullDatabase);

// Audit Logs Route
router.get("/audit-logs", verifyAdmin, getAuditLogs);

router.get("/bookings/:bookingId/documents",verifyAdmin, getBookingDocumentsController);
router.patch("/documents/:docId/approve",verifyAdmin, approveDocumentController);
router.patch("/documents/:docId/reject",verifyAdmin, rejectDocumentController);
router.get("/bookings", verifyAdmin, getAllBookingsController);
router.get("/bookings/:bookingId/details", getSpecificBookingController);
router.get("/bookings/users", verifyAdmin,getUserAllBookings);
router.get("/bookings/agents",verifyAdmin, getAgentAllBookings);
router.get("/export/agent-bookings", verifyAdmin,exportAgentBookingsToCsvController);
router.put("/bookings/:bookingId/deliver", verifyAdmin, markDeliveredController);



// Update a module’s permissions for a role
router.put("/update-permission",verifyAdmin, updateRolePermissionController);
router.get("/get-role-permissions/:roleName", verifyAdmin, getRolePermissionsByRoleNameController);
router.get("/agent-role-permissions/:roleName", verifyJWT,getRolePermissionsByRoleNameController);



export default router;

// route for the verification_status

//router.put("/agents/:agentId/:status",verifyAdmin, updateAgentStatus);

