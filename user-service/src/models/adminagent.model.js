
// src/models/adminAgentModel.js
import { DataTypes } from "sequelize";

const AdminAgentModel = (sequelize) => {
  return sequelize.define(
    "AdminAgent",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      agentId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      fullName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      phoneNumber: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      agentType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      approvedDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      totalBookings: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      totalCommission: {
        type: DataTypes.FLOAT,
        defaultValue: 0.0,
      },
    },
    {
      timestamps: true,
      tableName: "AdminAgents",
    }
  );
};

export default AdminAgentModel;
