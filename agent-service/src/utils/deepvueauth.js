// let tokenExpiry = null;

// export const getDeepvueToken = async () => {
//   const now = Date.now();
//   if (cachedToken && tokenExpiry && now < tokenExpiry) return cachedToken;
//   return await refreshDeepvueToken();
// };

// export const refreshDeepvueToken = async () => {
//   try {
//     const response = await axios.post(
//       "https://production.deepvue.tech/v1/authorize",
//       new URLSearchParams({
//         client_id: process.env.DEEPVUE_CLIENT_ID,
//         client_secret: process.env.DEEPVUE_CLIENT_SECRET,
//       }),
//       { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
//     );

//     cachedToken = response.data.access_token;
//     tokenExpiry = Date.now() + 23 * 60 * 60 * 1000; // 23 hours
//     return cachedToken;
//   } catch (err) {
//     console.error("DeepVue token refresh error:", err.response?.data || err.message);
//     throw new Error("Could not refresh DeepVue token");
//   }
// };



// src/utils/deepvueAuth.js
import axios from "axios";

let cachedToken = null;
let tokenExpiry = null;

const DEEPVUE_BASE_URL = process.env.DEEPVUE_BASE_URL;

export const getDeepvueToken = async () => {
  const now = Date.now();

  if (cachedToken && tokenExpiry && now < tokenExpiry) {
    return cachedToken; // reuse valid token
  }

  return await refreshDeepvueToken();
};

export const refreshDeepvueToken = async () => {
  try {

    const DEEPVUE_BASE_URL =  (process.env.DEEPVUE_BASE_URL || 'https://production.deepvue.tech').replace(/\/$/, '');
    const DEEPVUE_CLIENT_ID = process.env.DEEPVUE_CLIENT_ID || '94e3752e4b';
    const DEEPVUE_CLIENT_SECRET = process.env.DEEPVUE_CLIENT_SECRET || 'DEEPVUE_CLIENT_SECRET';

    const response = await axios.post(
      `${DEEPVUE_BASE_URL}/v1/authorize`,
      new URLSearchParams({
        client_id: DEEPVUE_CLIENT_ID,
        client_secret: DEEPVUE_CLIENT_SECRET,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    const { access_token } = response.data;

    cachedToken = access_token;
    tokenExpiry = Date.now() + 23 * 60 * 60 * 1000; // 23 hrs safety margin

    console.log("✅ Deepvue token refreshed at:", new Date().toISOString());

    return cachedToken;
  } catch (error) {
    console.error("❌ Error refreshing Deepvue token:", error.response?.data || error.message);
    throw new Error("Could not refresh Deepvue token");
  }
};
