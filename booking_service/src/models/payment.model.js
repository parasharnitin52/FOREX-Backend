
import { DataTypes } from "sequelize";

export const createPaymentModel = (sequelize) => {
  const Payment = sequelize.define("Payment", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

    bookingRef: { 
      type: DataTypes.STRING, 
      allowNull: false, 
    },

    paymentStatus: {
      type: DataTypes.ENUM("SUCCESS", "FAILED","USER_DROPPED","REFUND", "PAID","UNPAID"),
      defaultValue: "UNPAID",
    },
    product: {
      type: DataTypes.ENUM("FOREX_CARD", "CURRENCY_NOTE"),
      allowNull: true,
      defaultValue: "FOREX_CARD",
    },


    amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    method: {
      type: DataTypes.ENUM("UPI", "CREDIT_CARD", "DEBIT_CARD", "NET_BANKING","PAY_LATER","EMI","CASH_ON_DELIVERY"),
      allowNull: true,
    },
    transactionId: { type: DataTypes.STRING },

    gst: { type: DataTypes.DECIMAL(10, 2) },
    tcs: { type: DataTypes.DECIMAL(10, 2) },
    serviceCharge: { type: DataTypes.DECIMAL(10, 2) },
    deliveryCharge: { type: DataTypes.DECIMAL(10, 2) },

    grand_Total: { type: DataTypes.DECIMAL(15, 2) },
    paymentMode:{type:DataTypes.STRING(50)}
  });

  return Payment;
};
