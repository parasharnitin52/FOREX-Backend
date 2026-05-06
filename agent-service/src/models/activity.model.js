import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const ActivityModel = (sequelize) => {
  return sequelize.define("Activity", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    agent_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    message: {
      type: DataTypes.STRING,
      allowNull: false
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: "activities",
    timestamps: false
  });
};

export default ActivityModel;
