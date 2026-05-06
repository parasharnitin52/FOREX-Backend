// src/controllers/booking.controller.js
import { createAuditLog } from "../services/auditlog.service.js";
import { bookingService } from "../services/booking.service.js";
import { ApiResponse } from "../utils/apiresponse.js";
import asyncHandler from "express-async-handler";

export const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.create(req.user.id, req.body);

  await createAuditLog({
    userId: req.user.id,
    userName: req.user.fullName,
    userType: req.user.role,
    action: "Created new Booking",
    details: { bookingId: booking.id },
    req,
  });

  return res.json(new ApiResponse(201, booking, "Booking created successfully"));
});

export const 
getBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getAll(req.user.id);
  return res.json(new ApiResponse(200, bookings, "Bookings fetched successfully"));
});

export const updateBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.update(req.params.id, req.body);
  return res.json(new ApiResponse(200, booking, "Booking updated successfully"));
});

export const deleteBooking = asyncHandler(async (req, res) => {
  await bookingService.delete(req.params.id);
  return res.json(new ApiResponse(200, null, "Booking deleted successfully"));
});

export const approveBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.approve(req.params.id);
  return res.json(new ApiResponse(200, booking, "Booking approved successfully"));
});
