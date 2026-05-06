import { Sequelize, DataTypes } from "sequelize";
import dotenv from "dotenv";

import exchangeRateModel from "../models/exchangerate.model.js";
import rateUpdateSchedulerModel from "../models/rateupdatescheduler.model.js";

dotenv.config({ path: "../.env.forex" }); // adjust path if needed

// ----------------- Initialize Sequelize -----------------
const sequelize = new Sequelize(
  process.env.DB_NAME || "forex_service_db",
  process.env.DB_USER || "postgres",
  process.env.DB_PASSWORD?.toString() || "",
  {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 5432,
    dialect: "postgres",
    logging: false,
  }
);

// Test connection
await sequelize.authenticate();
console.log("✅ Connected to Postgres successfully!");

// ----------------- Initialize models -----------------
const ExchangeRate = exchangeRateModel(sequelize, DataTypes);
const RateUpdateScheduler = rateUpdateSchedulerModel(sequelize, DataTypes);

// ----------------- Define associations -----------------
ExchangeRate.hasMany(RateUpdateScheduler, {
  foreignKey: "exchangeRateId",
  as: "schedules",
});
RateUpdateScheduler.belongsTo(ExchangeRate, {
  foreignKey: "exchangeRateId",
  as: "exchangeRate",
});

// ----------------- Sync models -----------------
await sequelize.sync({ alter: true });
console.log("All models synchronized successfully.");

// ----------------- Export -----------------
export { sequelize, ExchangeRate, RateUpdateScheduler };
export default sequelize;


// import { Sequelize } from "sequelize";
// import dotenv from "dotenv";

// dotenv.config();

// const sequelize = new Sequelize(
//   process.env.DB_NAME,
//   process.env.DB_USER,
//   process.env.DB_PASSWORD,
//   {
//     host: process.env.DB_HOST,
//     port: process.env.DB_PORT,
//     dialect: "postgres",
//     logging: false, // set to true if you want SQL logs
//   }
// );

// try {
//   await sequelize.authenticate();
//   console.log("Database connected successfully!");
// } catch (err) {
//   console.error("Unable to connect to the database:", err);
// }

// export default sequelize;


// // import dotenv from "dotenv";
// // dotenv.config();

// // export default {
// //   development: {
// //     username: process.env.DB_USER || "postgres",
// //     password: process.env.DB_PASS || "",
// //     database: process.env.DB_NAME || "ggsforex",
// //     host: process.env.DB_HOST || "127.0.0.1",
// //     port: process.env.DB_PORT || 5432,
// //     dialect: "postgres",
// //   },
// //   test: {
// //     username: process.env.DB_USER || "postgres",
// //     password: process.env.DB_PASS || "",
// //     database: process.env.DB_NAME || "ggsforex_test",
// //     host: process.env.DB_HOST || "127.0.0.1",
// //     port: process.env.DB_PORT || 5432,
// //     dialect: "postgres",
// //   },
// //   production: {
// //     username: process.env.DB_USER,
// //     password: process.env.DB_PASS,
// //     database: process.env.DB_NAME,
// //     host: process.env.DB_HOST,
// //     port: process.env.DB_PORT,
// //     dialect: "postgres",
// //   },
// // };
