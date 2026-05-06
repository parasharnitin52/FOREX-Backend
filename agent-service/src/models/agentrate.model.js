import { DataTypes } from "sequelize";

export const createAgentRateModel = (sequelize) => {
  const AgentRate = sequelize.define("AgentRate", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    agentId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    fromCurrency: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    toCurrency: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    agentBuyMargin: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    agentSellMargin: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    agentBuyRate: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    agentSellRate: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      defaultValue: "active",
    },
    lastSynced: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  });

  return AgentRate;
};
