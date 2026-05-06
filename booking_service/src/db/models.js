// src/config/db.js
import { Sequelize } from "sequelize";
import dotenv from "dotenv";

import { createBookingModel } from "../models/booking.model.js";
//import { createTravellerModel } from "../models/traveller.model.js";
//import { createDocumentModel } from "../models/document.model.js";
import { createPaymentModel } from "../models/payment.model.js";
import { createRateModel } from "../models/rate.model.js";
import { createDocumentModel } from "../models/file.model.js";
import { createChargesModel } from "../models/charges.model.js";


dotenv.config({ path: "../.env.bookings" });

// Initialize Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD?.toString(),
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    dialect: "postgres",
    logging: false,
  }
);

// Test connection
await sequelize.authenticate();
console.log("✅ Connected to Postgres successfully!");

// Initialize models
const Booking = createBookingModel(sequelize);
//const Traveller = createTravellerModel(sequelize);
const Doc = createDocumentModel(sequelize);
const Payment = createPaymentModel(sequelize);
const Rate = createRateModel(sequelize);
const Charges = createChargesModel(sequelize);



// Define associations
// Booking.hasOne(Traveller, { foreignKey: "bookingId", onDelete: "CASCADE" });
// Traveller.belongsTo(Booking, { foreignKey: "bookingId" });
// Booking.hasOne(Traveller, { foreignKey: "bookingId", as: "traveller", onDelete: "CASCADE" });
// Traveller.belongsTo(Booking, { foreignKey: "bookingId", as: "booking" });

// Booking.hasMany(Doc, { foreignKey: "bookingId",as:"documents", onDelete: "CASCADE" });
// Doc.belongsTo(Booking, { foreignKey: "bookingId",as:"booking" });
Booking.hasOne(Doc, { 
  foreignKey: "bookingRef",   // column in Payment
  sourceKey: "bookingRef",    // column in Booking
  as: "documents",
  onDelete: "CASCADE"
});

Doc.belongsTo(Doc, { 
  foreignKey: "bookingRef",   // column in Payment
  targetKey: "bookingRef",    // column in Booking
  as: "booking"
});

// Booking.hasOne(Payment, { foreignKey: "bookingRef", as:"payment",onDelete: "CASCADE" });
// Payment.belongsTo(Booking, { foreignKey: "bookingRef",as:"booking" });

Booking.hasOne(Payment, { 
  foreignKey: "bookingRef",   // column in Payment
  sourceKey: "bookingRef",    // column in Booking
  as: "payment",
  onDelete: "CASCADE"
});

Payment.belongsTo(Booking, { 
  foreignKey: "bookingRef",   // column in Payment
  targetKey: "bookingRef",    // column in Booking
  as: "booking"
});


// Sync models
await sequelize.sync({alter : "true"});

export { sequelize, Booking, Doc, Payment, Rate, Charges };
export default sequelize;
