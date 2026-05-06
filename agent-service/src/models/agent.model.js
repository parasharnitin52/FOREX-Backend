// src/models/agentModel.js
import { DataTypes } from "sequelize";

const AgentModel = (sequelize) => {
  return sequelize.define(
    "Agent",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      agentType: {
        type: DataTypes.ENUM("Individual", "Corporate", "Partnership Firm"),
        allowNull: true,
        //defaultValue: 'Individual'
      },
      userId: { type: DataTypes.UUID, allowNull: false, unique: true },
      office_address: DataTypes.TEXT,
      pan: DataTypes.STRING,
      gstin: DataTypes.STRING,
      pincode: { type: DataTypes.STRING, allowNull: true },
      state: { type: DataTypes.STRING, allowNull: true },


     agtid:{ type: DataTypes.STRING, allowNull: true },

      // bank_name: DataTypes.STRING,
      // account_no: DataTypes.STRING,
      // ifsc: DataTypes.STRING,
      // upi: DataTypes.STRING,
      verification_status: {
        type: DataTypes.ENUM("Pending", "Approved", "Rejected"),
        defaultValue: "Pending",
      },

      // bankName: { type: DataTypes.STRING, allowNull: true },
      // branch: { type: DataTypes.STRING, allowNull: true },
      // accountHolderName: { type: DataTypes.STRING, allowNull: true },
      // ifscCode: { type: DataTypes.STRING, allowNull: true },
      // accountNumber: { type: DataTypes.STRING, allowNull: true },
      // payoutFrequency: { type: DataTypes.ENUM("WEEKLY", "MONTHLY", "QUARTERLY"), allowNull: true },
      // chequeOrPassbook: { type: DataTypes.STRING, allowNull: true } // store uploaded file path


    },
    { timestamps: true, tableName: "Agents" }
  );
};

export default AgentModel;
