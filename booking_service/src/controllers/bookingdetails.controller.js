

import BookingDetailsService from "../services/bookingdetails.service.js";
import { successResponse, errorResponse } from "../utils/apiresponse.js";

export async function getBookingDetailsController(req, res, next) {
  try {
    const { bookingRef } = req.params; // booking ID from URL
    if (!bookingRef) return errorResponse(res, "Booking ID is required", 400);

    // Extract token from Authorization header
    const token = req.headers.authorization?.split(" ")[1];
    //const token = req.headers.authorization;
    if (!token) return errorResponse(res, "Authorization token is required", 401);
    console.log("Decoded user:", req.user);

    // Pass user info + token to the service
    const bookingDetails = await BookingDetailsService.getBookingDetails(bookingRef, {
      ...req.user,
      token,
    });

    return successResponse(res, "Booking details fetched successfully", bookingDetails, 200);
  } catch (error) {
    const message = error.message || "Something went wrong";
    const statusCode = error.statusCode || 500;
    return errorResponse(res, message, statusCode);
  }
}
