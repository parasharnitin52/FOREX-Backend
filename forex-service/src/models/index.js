// import { Sequelize } from "sequelize";
// import dotenv from "dotenv";
// import exchangeRateModel from "./exchangeRate.model.js";
// import rateUpdateSchedulerModel from "./rateUpdateScheduler.model.js"; // ⬅️ Add this

// dotenv.config();

// // Initialize Sequelize with .env variables
// const sequelize = new Sequelize(
//   process.env.DB_NAME || "ggsforex",
//   process.env.DB_USER || "postgres",
//   process.env.DB_PASS || "",
//   {
//     host: process.env.DB_HOST || "localhost",
//     port: process.env.DB_PORT || 5432,
//     dialect: "postgres",
//     logging: false,
//   }
// );

// // Initialize models
// const ExchangeRate = exchangeRateModel(sequelize, Sequelize.DataTypes);
// const RateUpdateScheduler = rateUpdateSchedulerModel(sequelize, Sequelize.DataTypes); // ⬅️ Register scheduler

// const db = {
//   Sequelize,
//   sequelize,
//   ExchangeRate,
//   RateUpdateScheduler, // ⬅️ Export scheduler
// };

// export default db;
// export { sequelize, ExchangeRate, RateUpdateScheduler };
