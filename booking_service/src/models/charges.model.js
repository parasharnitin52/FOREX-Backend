import { DataTypes } from "sequelize";

export const createChargesModel = (sequelize) => {
  const Charges = sequelize.define(
    "Charges",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },

      serviceCharge: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },

      deliveryCharge: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
    },
    {
      tableName: "Charges",
      timestamps: true,
    }
  );

  return Charges;
};
