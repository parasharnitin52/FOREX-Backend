import { DataTypes } from "sequelize";

export const createAuditLogModel = (sequelize) => {
  return sequelize.define('AuditLog', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    userId: {
  type: DataTypes.UUID,
  field: 'user_id', 
  allowNull: false,
},
 beforeChanges: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
  afterChanges: {
    type: DataTypes.JSONB,
    allowNull: true,
  },

    activity: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    logged_at: {
      type: DataTypes.DATE,  // This MUST be DataTypes.DATE
      allowNull: false,
    },
  }, {
    tableName: 'audit_logs',
    timestamps: false,
  });
};
