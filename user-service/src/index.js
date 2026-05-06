// server.js
import cron from "node-cron";//new cron
import { refreshDeepvueToken } from "./utils/deepvueauth.js";//new cron
import dotenv from "dotenv";
import { connectDB, sequelize } from "./db/index.js";  // Import sequelize instance here
import { connectRedis } from "./redis/redisclient.js";
import { app } from "./app.js";


dotenv.config({ path: "../.env.user" });


// Refresh token once at startup
refreshDeepvueToken();//new cron


connectDB()
  .then(async () => {
    // Sync DB with force: true to drop & recreate tables (only once)
   // await sequelize.sync({ force: true });
   await sequelize.sync({alter:true});
    console.log("Database synced with force: true");

    await connectRedis();

    const port = process.env.PORT || 5000;
    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  })
  .catch((error) => {
    console.log("connection error from db", error);
  });

  cron.schedule("0 0 */23 * * *", async () => {  //new crone
  console.log("🔄 Running scheduled Deepvue token refresh...");
  await refreshDeepvueToken();
});// if i comment it then it will stop

// cron.schedule("* * * * *", async () => {
//   console.log("🔄 Running scheduled Deepvue token refresh...");
//   await refreshDeepvueToken();
// });
