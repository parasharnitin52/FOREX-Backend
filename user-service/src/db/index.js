

// src/db/index.js
import { Sequelize } from "sequelize";
import dotenv from "dotenv";
import path from "path";

// Load env file
dotenv.config({ path: path.resolve("../.env.user") });

// Models
import { createUserModel } from "../models/user.model.js";
import { createRoleModel } from "../models/role.model.js";
import { createUserRoleModel } from "../models/userrole.model.js";
import { createPermissionModel } from "../models/permission.model.js";
import { createRolePermissionModel } from "../models/rolepermission.model.js";
import { createRefreshTokenModel } from "../models/refreshtoken.model.js";
import { createVerificationTokenModel } from "../models/verificationtoken.model.js";
import { createAuditLogModel } from "../models/auditlog.model.js";
import { createRatingModel } from "../models/ratings.model.js";
import { createContactModel } from "../models/contact.model.js";   // ✅ new
import { setupAssociations } from "../models/setupassociations.js";
import AdminAgentModel from "../models/adminagent.model.js";
import { createUserAddressModel } from "../models/useraddress.model.js";
import { createUserBankAccountModel } from "../models/userbank.js";
import { createSubscriberModel } from "../models/subscribe.model.js";


// Sequelize instance
let sequelize = null;

// Models export placeholders
export let User, Role, UserRole, Permission, RolePermission;
export let RefreshToken, VerificationToken, AuditLog, RatingModel;
export let AdminAgent,UserAddress,Contact, Subscriber;
export let UserBankAccount;


export const connectDB = async () => {
  try {
    sequelize = new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      String(process.env.DB_PASSWORD),
      {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT || 5432,
        dialect: "postgres",
        logging: false,
      }
    );

    await sequelize.authenticate();
    console.log("✅ Connected to Postgres successfully!");

    // 1️⃣ Initialize models
    User = createUserModel(sequelize);
    Role = createRoleModel(sequelize);
    UserRole = createUserRoleModel(sequelize);
    Permission = createPermissionModel(sequelize);
    RolePermission = createRolePermissionModel(sequelize);
    RefreshToken = createRefreshTokenModel(sequelize);
    VerificationToken = createVerificationTokenModel(sequelize);
    AuditLog = createAuditLogModel(sequelize);
    RatingModel = createRatingModel(sequelize);
    AdminAgent = AdminAgentModel(sequelize);
    UserAddress = createUserAddressModel(sequelize);
    Contact=createContactModel(sequelize);
    UserBankAccount = createUserBankAccountModel(sequelize);
    Subscriber = createSubscriberModel(sequelize);


    // 2️⃣ Setup associations
    setupAssociations(sequelize);

    // 3️⃣ Sync DB
    await sequelize.sync({alter:true});
    console.log("✅ Sequelize models synced successfully!");
  } catch (error) {
    console.error("❌ Postgres connection error:", error);
    process.exit(1);
  }
};

export { sequelize };
export default sequelize;
