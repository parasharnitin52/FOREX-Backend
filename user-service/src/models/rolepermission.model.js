import { DataTypes } from "sequelize";

export const createRolePermissionModel = (sequelize) => {
  return sequelize.define(
    "RolePermission",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      roleId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      moduleName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      actions: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          view: 0,
          edit: 0,
          create: 0,
          delete: 0,
          approve: 0,
        },
      },
    },
    {
      tableName: "role_permissions",
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ['roleId', 'moduleName'],
        },
      ],
    }
  );
};
