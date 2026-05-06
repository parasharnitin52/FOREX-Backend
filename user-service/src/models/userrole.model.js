import { DataTypes } from "sequelize";
import { createUserModel } from "./user.model.js";
import { createRoleModel } from "./role.model.js";


export const createUserRoleModel = (sequelize) => {
  return sequelize.define("UserRole", {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    roleId: { type: DataTypes.UUID, allowNull: false }
  }, {
    tableName: "user_roles",
    timestamps: false

  });
};
