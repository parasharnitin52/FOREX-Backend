// import sequelize from "../config/db.js";
// import { createUserModel } from "./user.model.js";
// import { createAuditLogModel } from "./auditLog.model.js";

// import { createRoleModel } from "./role.model.js";
// import { createPermissionModel } from "./permission.model.js";
// import { createRolePermissionModel } from "./rolePermission.model.js";
// import { createUserRoleModel } from "./userRole.model.js";



// const Role = createRoleModel(sequelize);
// const Permission = createPermissionModel(sequelize);
// const RolePermission = createRolePermissionModel(sequelize);
// const UserRole = createUserRoleModel(sequelize);


// // Initialize models
// const User = createUserModel(sequelize);
// const AuditLog = createAuditLogModel(sequelize);

// // Optional: Define associations if needed
// // e.g., AuditLog.belongsTo(User, { foreignKey: "userId" });

// // Audit Logs ↔ Users (already present)
// AuditLog.belongsTo(User, { foreignKey: "userId" });
// User.hasMany(AuditLog, { foreignKey: "userId" });

// // Users ↔ Roles
// User.belongsToMany(Role, { through: UserRole, foreignKey: "userId" });
// Role.belongsToMany(User, { through: UserRole, foreignKey: "roleId" });

// // Roles ↔ Permissions
// Role.belongsToMany(Permission, { through: RolePermission, foreignKey: "roleId" });
// Permission.belongsToMany(Role, { through: RolePermission, foreignKey: "permissionId" });


// AuditLog.belongsTo(User, { foreignKey: "userId" });
// User.hasMany(AuditLog, { foreignKey: "userId" });

// await sequelize.sync({ alter: true });
// console.log("Database synced with force: true");



// // Assuming User and AuditLog are already imported and initialized:


// export { sequelize, User, AuditLog, Role, Permission, RolePermission, UserRole };


// //export { sequelize, User, AuditLog };


import sequelize from "../config/db.js";

// Import model creators
import { createUserModel } from "./user.model.js";
import { createAuditLogModel } from "./auditlog.model.js";
import { createRoleModel } from "./role.model.js";
import { createPermissionModel } from "./permission.model.js";
import { createRolePermissionModel } from "./rolepermission.model.js";
import { createUserRoleModel } from "./userrole.model.js";

// Initialize models
const User = createUserModel(sequelize);
const AuditLog = createAuditLogModel(sequelize);
const Role = createRoleModel(sequelize);
const Permission = createPermissionModel(sequelize);
const RolePermission = createRolePermissionModel(sequelize);
const UserRole = createUserRoleModel(sequelize);

// ==============================
// 🔗 Define Associations
// ==============================

// AuditLog ↔ User
AuditLog.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user', // 👈 match this with how you access it
});

User.hasMany(AuditLog, {
  foreignKey: 'userId',
  as: 'auditLogs',
});

// User ↔ Role (Many-to-Many)
User.belongsToMany(Role, {
  through: UserRole,
  foreignKey: "userId",
});
Role.belongsToMany(User, {
  through: UserRole,
  foreignKey: "roleId",
});

// Role ↔ Permission (Many-to-Many)
Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: "roleId",
});
Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: "permissionId",
});

// ==============================
// ✅ Export initialized models
// ==============================

export {
  sequelize,
  User,
  AuditLog,
  Role,
  Permission,
  RolePermission,
  UserRole,
};
