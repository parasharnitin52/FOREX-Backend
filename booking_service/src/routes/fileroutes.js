import express from "express";
import { getUploadUrl, listDocuments,approveDocument,rejectDocument,verifyDocumentUpload ,getUploadUrll} from "../controllers/filecontroller.js";
import { verifyToken ,verifyAgentAdmin,verifyAdmin} from "../middlewares/authmiddleware.js";

import { checkAgentPermission } from "../middlewares/checkpermission.js";

const router = express.Router();

router.post("/documents/upload-url", verifyToken,checkAgentPermission("Bookings","edit"), getUploadUrl);
router.post("/documents/uploadurll/:userId",getUploadUrll);
router.get("/documents/:bookingRef",  listDocuments);

// // ✅ Admin approve a document
router.put("/:id/approve",verifyToken,verifyAdmin, approveDocument);

// // ✅ Admin reject a document
router.put("/:id/reject",verifyToken,verifyAdmin, rejectDocument);
router.post("/verify-upload",verifyToken,verifyAgentAdmin, verifyDocumentUpload);

export default router;
