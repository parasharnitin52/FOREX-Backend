// index.js
import dotenv from "dotenv";
import app from "./app.js";
import sequelize from "./db/models.js";

dotenv.config({ path: "../.env.bookings" });

const PORT = process.env.PORT || 8082;

(async () => {
  try {
    // Sequelize connection is already authenticated and synced in db.js
    app.listen(PORT, () => {
      console.log(`✅ Booking Service running on port ${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start Booking Service:", error);
    process.exit(1);
  }
})();


// import dotenv from "dotenv";
// dotenv.config({ path: "../.env.bookings" });

// import app from "./app.js";
// import sequelize from "./db/models.js";
// import earningsRoutes from "./routes/earnings.routes.js";

// // Register Earnings routes
// app.use("/earnings", earningsRoutes);

// const PORT = process.env.PORT || 8082;

// (async () => {
//   try {
//     await sequelize.authenticate();
//     console.log("✅ Connected to Postgres successfully");

//     app.listen(PORT, () => {
//       console.log(`✅ Booking Service running on port ${PORT}`);
//     });
//   } catch (error) {
//     console.error("❌ Failed to start Booking Service:", error);
//     process.exit(1);
//   }
// })();
