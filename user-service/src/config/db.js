
import { Sequelize, DataTypes } from "sequelize";
import config from "./config.cjs";

import { createPermissionModel } from "../models/permission.model.js";
import { createRolePermissionModel } from "../models/rolepermission.model.js";
import { createContactModel } from "../models/contact.model.js";
import { createSubscriberModel } from "../models/subscribe.model.js";

const env = process.env.NODE_ENV || "development";
const dbConfig = config[env];

// 1️⃣ Create sequelize instance
const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    dialect: dbConfig.dialect,
    logging: false,
  }
);

// 2️⃣ Initialize models
const Permission = createPermissionModel(sequelize, DataTypes);
const RolePermission = createRolePermissionModel(sequelize, DataTypes);
const Contact = createContactModel(sequelize, DataTypes);
const Subscriber = createSubscriberModel(sequelize, DataTypes);

// 3️⃣ Export
export { sequelize, Permission, RolePermission, Contact , Subscriber };
export default sequelize;
