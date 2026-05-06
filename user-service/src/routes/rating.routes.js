import { Router } from "express";
import { verifyAdmin,verifyVendorJWT,verifyJWT,checkSuspendedUser } from "../middlewares/auth.middleware.js";
import { postListingRating, postVendorRating, getVendorRatings, getListingRatings, getVendorAverageRating,getAllUserRatingsForVendor } from "../controllers/rating.controller.js";
const router = Router();

// router.get('/', verifyJWT, getRatings);verifyJWT
router.get('/listing/:listing_id',verifyJWT, getListingRatings);
router.post('/listing', verifyJWT, postListingRating);
router.get('/vendor/:vendor_id',verifyJWT, getVendorRatings);
router.get('/vendor-ratings', verifyVendorJWT, getAllUserRatingsForVendor);

router.post('/vendor', verifyJWT, postVendorRating);

router.get('/get-vendor-average-rating/:id', getVendorAverageRating);


export default router;