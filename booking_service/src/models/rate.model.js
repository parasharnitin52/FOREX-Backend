import { DataTypes } from "sequelize";

export const createRateModel = (sequelize) => {
  const Rate = sequelize.define("Rate", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

    currencyFrom: { type: DataTypes.STRING, allowNull: false },
    currencyTo: { type: DataTypes.STRING, allowNull: false },

    adminRate: { type: DataTypes.DECIMAL(10, 4), allowNull: false },
    buyMargin: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    buyRate: { type: DataTypes.DECIMAL(10, 4), allowNull: false },
    sellMargin: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    sellRate: { type: DataTypes.DECIMAL(10, 4), allowNull: false },

    lastUpdated: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  });

  return Rate;
};
