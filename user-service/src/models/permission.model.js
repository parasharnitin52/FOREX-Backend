import { DataTypes } from "sequelize";

export const createPermissionModel = (sequelize) => {
  return sequelize.define("Permission", {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    module: { type: DataTypes.STRING, allowNull: false },
    action: {
      type: DataTypes.ENUM("View", "Create", "Edit", "Delete", "Approve"),
      allowNull: false
    }
  }, {
    tableName: "permissions",
    timestamps: true
  });
};
