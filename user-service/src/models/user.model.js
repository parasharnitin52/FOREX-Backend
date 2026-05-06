// src/models/user.model.js

import { DataTypes } from "sequelize";

export const createUserModel = (sequelize) => {
  const User = sequelize.define("User", {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    fullName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      set(v) {
        this.setDataValue("email", v.trim().toLowerCase());
      },
      validate: {
        isEmail: { msg: "Must be valid email" }
      }
    },
    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      validate: {
        is: {
          args: /^\+?\d{8,15}$/,
          msg: "phoneNumber must be 8 to 15 digits and can start with '+'"
        }
      }
    },
  
role: {
      type: DataTypes.ENUM("User", "Agent", "Admin"),
      allowNull: false,
      defaultValue: "User"
    },
    country: {
      type: DataTypes.STRING,
      allowNull: true
    },
    bookingCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    lastActivity: {
      type: DataTypes.DATE,
      allowNull: true
    },

    // NEW FIELDS for "User Detail" screen
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    gender: {
      type: DataTypes.STRING,
      allowNull: true
    },
    nationality: {
      type: DataTypes.STRING,
      allowNull: true
    },
    panNumber: {
      type: DataTypes.STRING,
      allowNull: true
    },
    passportNumber: {
      type: DataTypes.STRING,
      allowNull: true
    },
    address: {
      type: DataTypes.STRING,
      allowNull: true
    },
    city: {
      type: DataTypes.STRING,
      allowNull: true
    },
    state: {
      type: DataTypes.STRING,
      allowNull: true
    },
    pincode: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isPincodeServiceable: {
      type: DataTypes.BOOLEAN,
      allowNull: true
    },
    kycPanDocument: {
      type: DataTypes.STRING, // S3 URL
      allowNull: true
    },
    kycPassportDocument: {
      type: DataTypes.STRING,
      allowNull: true
    },
    kycVisaDocument: {
      type: DataTypes.STRING,
      allowNull: true
    },

    // Password and authentication-related fields
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    provider: {
      type: DataTypes.STRING,
      allowNull: true
    },
    profileImage: {
      type: DataTypes.STRING,
      allowNull: true
    },
    statusFlag: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "00000000000000000000000000000000",
       field: "status_flag"  
    },
    otp: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    tableName: "users",
     timestamps: true
  },
  
);

  return User;
};
