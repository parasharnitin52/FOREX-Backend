import { DataTypes } from "sequelize";

export const createBookingModel = (sequelize) => {
  const Booking = sequelize.define("Booking", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    bookingRef: { type: DataTypes.STRING, unique: true },

    agentId: { type: DataTypes.UUID, allowNull: true },
    userId: { type: DataTypes.UUID, allowNull: true },

    orderType: { type: DataTypes.ENUM("BUY", "SELL"), allowNull: true },
    serviceType: {
      type: DataTypes.ENUM(
        "EXCHANGE_CURRENCY",
        "TRANSFER_MONEY_ABROAD",
        "INTERNATIONAL_SIM_CARD",
        "TRAVEL_INSURANCE"
      ),
      allowNull: false
    },

    product: { type: DataTypes.ENUM("CURRENCY_NOTE", "FOREX_CARD"), allowNull: true },

    // Currency/Transfer
    cityYouHave: { type: DataTypes.STRING, allowNull: true },
    transferFromCountry: { type: DataTypes.STRING, allowNull: true },
    transferToCountry: { type: DataTypes.STRING, allowNull: true },
    currencyFrom: { type: DataTypes.STRING, defaultValue: "INR" },
    currencyTo: { type: DataTypes.STRING, allowNull: true },
    amountInINR: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    forexAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    receivingAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    rate: { type: DataTypes.DECIMAL(10, 4), allowNull: true },
    serviceCharge: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    deliveryCharge: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    gst: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    tcs: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    grandTotal: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
    youGet: { type: DataTypes.DECIMAL(15, 2), allowNull: true },

      // 🆕 Agent-specific fields
    agentRate: { type: DataTypes.DECIMAL(10, 4), allowNull: true },
    agentCommission: { type: DataTypes.DECIMAL(10, 2), allowNull: true },

    // Step Status
    status: {
      type: DataTypes.ENUM(
        "INITIATED",
        "EXCHANGE_CURRENCY_FILLED",
        "TRANSFER_MONEY_ABROAD_FILLED",
        "ORDER_DETAILS_ADDED",
        "TRAVEL_DETAILS_ADDED",
        "TRAVELLER_DETAILS_ADDED",
        "REVIEWED",
        "PAYMENT_COMPLETED",
        "DOCUMENTS_UPLOADED",
        "CONFIRMED",
        "PENDING",
        "REJECTED",
        "DELIVERED",
        "APPROVED"
      ),
      defaultValue: "INITIATED"
    },

    deliveryStatus: {
      type: DataTypes.ENUM('delivered', 'undelivered'),
      allowNull: false,
      defaultValue: 'undelivered',
    },


    // Delivery
    deliveryMode: { type: DataTypes.ENUM("DOOR_DELIVERY", "BRANCH_PICKUP"), allowNull: true },
    deliveryAddress: { type: DataTypes.STRING, allowNull: true },
    deliveryPincode: { type: DataTypes.STRING, allowNull: true },

    // Travel
    purposeOfTravel: { type: DataTypes.STRING, allowNull: true },
    travelDate: { type: DataTypes.DATE, allowNull: true },
    destination: { type: DataTypes.STRING, allowNull: true },

    // Traveller
    travellerName: { type: DataTypes.STRING, allowNull: true },
    passportNumber: { type: DataTypes.STRING, allowNull: true },
    travellingCountry: { type: DataTypes.STRING, allowNull: true },
    remitterName: { type: DataTypes.STRING, allowNull: true },
    remitterPAN: { type: DataTypes.STRING, allowNull: true },
    relationship: { type: DataTypes.ENUM("SELF", "SPOUSE", "CHILD", "PARENT", "OTHER"), allowNull: true },
    declarations: { type: DataTypes.JSON, allowNull: true },

    // Admin
    adminRemark: { type: DataTypes.STRING, allowNull: true },
    deliveredAt: { type: DataTypes.DATE, allowNull: true },
    rejectedAt: { type: DataTypes.DATE, allowNull: true },
    confirmedAt: { type: DataTypes.DATE, allowNull: true },

    // 👤 Customer details
customerName: { type: DataTypes.STRING, allowNull: true },
customerEmail: { type: DataTypes.STRING, allowNull: true },
customerPhoneNumber: { type: DataTypes.STRING, allowNull: true },

deliverySaleDetails: {
  type: DataTypes.JSONB,   // use JSON if DB is not Postgres
  allowNull: true,
},


receivingMethod: { type: DataTypes.STRING, allowNull: true },

    commissionEarned: { type: DataTypes.DECIMAL(10, 2), allowNull: true }
  }, {
    tableName: "Bookings",
    timestamps: true
  });

  return Booking;
};





// import { DataTypes } from "sequelize";

// export const createBookingModel = (sequelize) => {
//   const Booking = sequelize.define("Booking", {
//     id: {
//       type: DataTypes.INTEGER,
//       autoIncrement: true,
//       primaryKey: true
//     },

//     bookingRef: {
//       type: DataTypes.STRING,
//       unique: true
//     },

//     // ------------------ Agent info ------------------
//     agentId: {
//       type: DataTypes.UUID,
//       allowNull: true
//     },
//     // agentRef: {
//     //   type: DataTypes.STRING,
//     //   allowNull: true
//     // },
//     // ------------------ End Agent info ------------------

//     // ------------------ User info ------------------
//     userId: {
//       type: DataTypes.UUID,
//       allowNull: true
//     },
//     // ------------------ End User info ------------------

//     orderType: {
//       type: DataTypes.ENUM("BUY", "SELL"),
//       allowNull: true,
//     },

//     serviceType: {
//       type: DataTypes.ENUM(
//         "EXCHANGE_CURRENCY",
//         "TRANSFER_MONEY_ABROAD",
//         "INTERNATIONAL_SIM_CARD",
//         "TRAVEL_INSURANCE"
//       ),
//       allowNull: false,
//     },

//     product: {
//       type: DataTypes.ENUM("CURRENCY_NOTE", "FOREX_CARD"),
//       allowNull: true,
//     },

//     cityYouHave: { type: DataTypes.STRING, allowNull: true },
//     transferFrom: { type: DataTypes.STRING, allowNull: true }, // NEW
//     transferToCountry: { type: DataTypes.STRING, allowNull: true },
//     currencyFrom: { type: DataTypes.STRING, defaultValue: "INR" },
//     currencyTo: { type: DataTypes.STRING, allowNull: true },

//     amountInINR: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
//     forexAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
//     receivingAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
//     rate: { type: DataTypes.DECIMAL(10, 4), allowNull: true },

//     status: {
//       type: DataTypes.ENUM(
//         "INITIATED",
//         "EXCHANGE_CURRENCY_FILLED",
//         "TRANSFER_MONEY_ABROAD_FILLED",
//         "ORDER_DETAILS_ADDED",
//         "TRAVEL_DETAILS_ADDED",
//         "TRAVELLER_DETAILS_ADDED",
//         "REVIEWED",
//         "PAYMENT_COMPLETED",
//         "DOCUMENTS_UPLOADED",
//         "CONFIRMED",
//         "PENDING",
//         "REJECTED",
//         "DELIVERED"  // ✅ Added Delivered status
//       ),
//       defaultValue: "INITIATED",
//     },

//     deliveryMode: {
//       type: DataTypes.ENUM("DOOR_DELIVERY", "BRANCH_PICKUP"),
//       allowNull: true,
//     },
//     deliveryAddress: { type: DataTypes.STRING },
//     deliveryPincode: { type: DataTypes.STRING },

//     purposeOfTravel: { type: DataTypes.STRING },
//     travelDate: { type: DataTypes.DATE },

//     // grandTotal: { type: DataTypes.DECIMAL(15, 2) },
//     // gst: { type: DataTypes.DECIMAL(10, 2) },
//     // tcs: { type: DataTypes.DECIMAL(10, 2) },
//     // serviceCharge: { type: DataTypes.DECIMAL(10, 2) },
//     // deliveryCharge: { type: DataTypes.DECIMAL(10, 2) },

//     // paymentStatus: {
//     //   type: DataTypes.ENUM("PAID", "UNPAID"),
//     //   defaultValue: "UNPAID",
//     // },
//     receivingAmount: {
//       type: DataTypes.DECIMAL(15, 2),
//       allowNull: true
//     },

//     commissionEarned: { type: DataTypes.DECIMAL(10, 2) }, // Agent commission
//     destination: { type: DataTypes.STRING, allowNull: true },

//     // ------------------ Admin actions ------------------
//     adminRemark: {
//       type: DataTypes.STRING,
//       allowNull: true
//     }, // For rejection/delivery notes
//     deliveredAt: {
//       type: DataTypes.DATE,
//       allowNull: true
//     }, // When marked delivered
//     rejectedAt: {
//       type: DataTypes.DATE,
//       allowNull: true
//     }, // When rejected
//     confirmedAt: {
//       type: DataTypes.DATE,
//       allowNull: true
//     }, // When confirmed
//     // ------------------ End Admin actions ------------------
//   }, {
//     tableName: "Bookings",
//     timestamps: true, // createdAt, updatedAt
//   });

//   return Booking;
// };



