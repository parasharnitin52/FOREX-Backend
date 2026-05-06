// models/contact.model.js
import { DataTypes } from "sequelize";

export const createContactModel = (sequelize) => {
  return sequelize.define("Contact", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { isEmail: true }, // basic DB-level email format check
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
          EnquiryType: {
            type:DataTypes.STRING,
        allowNull: true,
      },
    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      // keep regex if you want DB-level enforcement
      validate: {
        is: /^\+?\d{8,15}$/, 
      },
    },
  });
};
