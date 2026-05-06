// // src/models/setupAssociations.js

// const setupAssociations = (sequelize) => {
//   const { User, Role, UserRole, Kyc } = sequelize.models;

//   if (!User || !Role || !UserRole) {
//     throw new Error("User, Role, or UserRole model is missing.");
//   }

//   // Many-to-Many: User <-> Role via UserRole
//   User.belongsToMany(Role, {
//     through: UserRole,
//     foreignKey: "userId",
//     otherKey: "roleId",
//     as: "roles",
//   });

//   Role.belongsToMany(User, {
//     through: UserRole,
//     foreignKey: "roleId",
//     otherKey: "userId",
//     as: "users",
//   });

//   // One-to-One: User <-> Kyc
//   if (Kyc) {
//     User.hasOne(Kyc, { foreignKey: "userId", onDelete: "CASCADE" });
//     Kyc.belongsTo(User, { foreignKey: "userId" });
//   }
// };

// export { setupAssociations };


// src/models/setupAssociations.js

const setupAssociations = (sequelize) => {
  const { User, Role, UserRole, Kyc, AuditLog } = sequelize.models;

  if (!User || !Role || !UserRole) {
    throw new Error("User, Role, or UserRole model is missing.");
  }

  // Many-to-Many: User <-> Role via UserRole
  User.belongsToMany(Role, {
    through: UserRole,
    foreignKey: "userId",
    otherKey: "roleId",
    as: "roles",
  });

  Role.belongsToMany(User, {
    through: UserRole,
    foreignKey: "roleId",
    otherKey: "userId",
    as: "users",
  });

  // One-to-One: User <-> Kyc
  if (Kyc) {
    User.hasOne(Kyc, { foreignKey: "userId", onDelete: "CASCADE" });
    Kyc.belongsTo(User, { foreignKey: "userId" });
  }

  // Add AuditLog <-> User associations
  if (AuditLog) {
    User.hasMany(AuditLog, { foreignKey: "user_id" });
    AuditLog.belongsTo(User, { foreignKey: "user_id" });
  }
   if (AuditLog && User) {
  AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
  User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
}
};



export { setupAssociations };
