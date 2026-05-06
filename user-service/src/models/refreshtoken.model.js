// src/models/refreshToken.model.js
import { DataTypes } from "sequelize";

export const createRefreshTokenModel = (sequelize) => {
  const RefreshToken = sequelize.define("RefreshToken", {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    tokenHash: {
      type: DataTypes.STRING,
      allowNull: false,   // SHA256 or bcrypt of the token
    },
    userAgent: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  }, {
    tableName: "refresh_tokens",
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: false,
  });

  return RefreshToken;
};
