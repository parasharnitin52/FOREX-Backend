import { getRedisClient } from "../redis/redisclient.js";
import crypto from "crypto";
import twilio from "twilio";
import dotenv from "dotenv";

dotenv.config();

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// ------------------------
// Helper: Normalize Phone Number
// ------------------------
function normalizePhoneNumber(phoneNumber) {
  if (!phoneNumber) return '';

  // Remove all non-digit characters (+, spaces, dashes)
  let cleaned = phoneNumber.replace(/\D/g, '');

  // If number starts with '91' and length is 12, remove country code
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    cleaned = cleaned.slice(2);
  }

  return cleaned;
}

// ------------------------
// Generate OTP
// ------------------------
function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

// ------------------------
// Send OTP
// ------------------------
export async function sendOTP(phoneNumber) {
  try {
    const redis = await getRedisClient();
    if (!redis) throw new Error("Redis not connected");

    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const otp = generateOTP();

    // Store OTP in Redis for 30 minutes
    await redis.setEx(`otp:${normalizedPhone}`, 1800, otp);

    // Send SMS via Twilio
    await client.messages.create({
      body: `Your OTP code is: ${otp}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber,
    });

    return { success: true, otp }; // Return OTP in dev if needed
  } catch (err) {
    // Handle Twilio-specific errors
    if (err.message?.includes("unverified")) {
      // Return a simpler, clean message instead of full Twilio error
      return { success: false, message: "Phone number is not verified. Cannot send OTP." };
    }
    throw err; // For any other errors, let the controller handle
  }
}

// ------------------------
// Verify OTP
// ------------------------
export async function verifyOTP(phoneNumber, otp) {
  try {
    const redis =await getRedisClient();
    if (!redis) throw new Error("Redis not connected");

    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const storedOtp = await redis.get(`otp:${normalizedPhone}`);

    if (!storedOtp) return false;

    if (storedOtp === otp) {
      // Mark as verified in Redis for 5 minutes (adjust TTL as needed)
      await redis.setEx(`otp_verified:${normalizedPhone}`, 1800, "true");
      await redis.del(`otp:${normalizedPhone}`);
      return true;
    }

    return false;
  } catch (err) {
    throw new Error("Failed to verify OTP: " + err.message);
  }
}
//hgfdfgh
//checked and pushing for comment 
// ------------------------
// Check if Phone is Verified
// ------------------------
export async function isPhoneVerified(phoneNumber) {
  try {
    const redis = await getRedisClient();
    if (!redis) throw new Error("Redis not connected");

    const normalizedPhone = normalizePhoneNumber(phoneNumber);
    const verified = await redis.get(`otp_verified:${normalizedPhone}`);

    return verified === "true";
  } catch (err) {
    throw new Error("Failed to check phone verification: " + err.message);
  }
}
