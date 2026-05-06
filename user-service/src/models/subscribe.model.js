// models/subscriber.js

import { DataTypes } from "sequelize";

export const createSubscriberModel = (sequelize) => {
  return sequelize.define("Subscriber", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { isEmail: true }
    }
  }, {
    tableName: "subscribers",  // <-- Your requested table name
    timestamps: true
  });
};
