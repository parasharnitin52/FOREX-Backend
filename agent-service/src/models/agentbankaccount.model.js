// src/models/agentBankAccount.js
import { DataTypes } from "sequelize";

const AgentBankAccountModel = (sequelize) => {
  return sequelize.define(
    "AgentBankAccount",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      agent_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Agents", // table name must match your Agent model
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      bankName: { type: DataTypes.STRING, allowNull: false },
      branch: { type: DataTypes.STRING },
      accountHolderName: { type: DataTypes.STRING, allowNull: false },
      accountNumber: { type: DataTypes.STRING, allowNull: false },
      ifscCode: { type: DataTypes.STRING, allowNull: false },
      payoutFrequency: { type: DataTypes.STRING },
      chequeOrPassbook: { type: DataTypes.STRING, allowNull: true }, // file path
      isDefault: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      address: { type: DataTypes.STRING, allowNull: true },
    },
    { timestamps: true, tableName: "AgentBankAccounts" }
  );
};

export default AgentBankAccountModel;
