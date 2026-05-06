import dotenv from "dotenv";
dotenv.config({ path: "../.env.agent" });

import sequelize from "./config/db.js";
import app from "./app.js";
import cron from "node-cron";
import { refreshDeepvueToken } from "./utils/deepvueauth.js";

const PORT = process.env.PORT || 8080;

const startServer = async () => {
  try {
    // 1️⃣ Refresh token once at startup
    await refreshDeepvueToken();

    // 2️⃣ Sync DB
    await sequelize.sync({ alter: true });
    console.log("✅ Database synced");

    // 3️⃣ Start Express server
    app.listen(PORT, () => {
      console.log(`Agent Service running on port ${PORT}`);
    });

    // 4️⃣ Schedule periodic Deepvue token refresh (every 23 hours)
    cron.schedule("0 0 */23 * * *", async () => {
      console.log("🔄 Running scheduled Deepvue token refresh...");
      await refreshDeepvueToken();
    });

  } catch (err) {
    console.error("❌ Failed to start Agent Service:", err);
  }
};

startServer();
