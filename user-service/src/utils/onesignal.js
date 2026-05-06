import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config({ path: "./.env.user"});


export const sendPushNotification = async ({ heading, message, data = {}, userPlayerIds }) => {
    try {
      // Send notification to all users
      const payload = {
        app_id: process.env.ONESIGNAL_APP_ID,
        include_player_ids: userPlayerIds,
        headings: { en: heading },
        contents: { en: message },
        data, // Additional data for the app (can be useful for tracking)
      };
  
      const response = await axios.post( `${process.env.ONESIGNAL_BASE_URL}/api/v1/notifications`, payload, {
        headers: {
          Authorization: `Basic ${process.env.ONESIGNAL_API_KEY}`,
          "Content-Type": "application/json",
        },
      });
      console.log("Notification sent successfully:", response.data);
    } catch (err) {
      console.error("Error sending notification:", err?.response?.data || err.message);
    }
  };
