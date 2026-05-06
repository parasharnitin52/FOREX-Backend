import { DataTypes } from "sequelize";

export const createUserBankAccountModel = (sequelize) => {
  const UserBankAccount = sequelize.define("UserBankAccount", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    bankName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    accountHolderName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    accountNumber: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    ifscCode: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    bankAddress: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });

  return UserBankAccount;
};
