// src/models/verificationToken.model.js
import { DataTypes } from "sequelize";

export const createVerificationTokenModel = (sequelize) => {
  const VerificationToken = sequelize.define(
    "VerificationToken",
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      token: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      type: {
        type: DataTypes.ENUM(
          "EMAIL_VERIFICATION",
          "PHONE_VERIFICATION",
          "PASSWORD_RESET"
        ),
        allowNull: false,
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      consumedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "verification_tokens",
      timestamps: true,
      createdAt: "createdAt",
      updatedAt: false,
    }
  );

  return VerificationToken;
};
