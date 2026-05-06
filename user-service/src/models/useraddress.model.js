import { DataTypes } from "sequelize";

export const createUserAddressModel = (sequelize) => {
  const UserAddress = sequelize.define("UserAddress", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    streetAddress: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    landmark: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    pincode: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    state: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING,
      allowNull: false,
    },

      // ✅ Add the country column
    country: {
      type: DataTypes.STRING,
      allowNull: true, // Set to false if required
      defaultValue: "India" // optional default
    },
  });

  return UserAddress;
};
