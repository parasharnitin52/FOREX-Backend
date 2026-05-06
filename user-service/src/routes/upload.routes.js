import express from 'express';
import upload from '../middlewares/uploadmiddleware.js';
import { uploadPANDocument } from '../controllers/uploadcontroller.js';
// import { authenticateUser } from '../middlewares/authMiddleware.js'; // if you have auth middleware

const router = express.Router();

router.post('/upload-pan', /*authenticateUser,*/ upload.single('panDocument'), uploadPANDocument);

export default router;
