import { DataTypes } from "sequelize";

const PayoutModel = (sequelize) => {
  return sequelize.define(
    "Payout",
    { 
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      agent_id: { type: DataTypes.UUID, allowNull: false },
      amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      status: { type: DataTypes.ENUM("Pending", "Paid"), defaultValue: "Pending" },
      payment_method: { type: DataTypes.STRING },
      transaction_id: { type: DataTypes.STRING },
      payout_date: { type: DataTypes.DATE },
    },
    { timestamps: true }
  );
};

export default PayoutModel;
