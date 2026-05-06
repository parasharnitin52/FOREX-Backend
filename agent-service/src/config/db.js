// src/config/db.js1
import { Sequelize } from "sequelize";
import dotenv from "dotenv";
import AgentModel from "../models/agent.model.js";
import AgentDocumentModel from "../models/agentdocument.model.js";
import PayoutModel from "../models/payout.model.js";
import ActivityModel from "../models/activity.model.js";
import rateModel from "../models/rate.model.js";
import AgentBankAccountModel from "../models/agentbankaccount.model.js";
import { createAgentRateModel } from "../models/agentrate.model.js";

dotenv.config({ path: "../.env.agent" });

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD?.toString(),
  {
    host: process.env.DB_HOST,
    dialect: "postgres",
    logging: false,
  }
);

await sequelize.authenticate();
console.log("✅ Connected to Postgres successfully!");

// Initialize models
const Agent = AgentModel(sequelize);
const AgentDocument = AgentDocumentModel(sequelize);
const Payout=PayoutModel(sequelize);
const Activity = ActivityModel(sequelize);
const Rate=rateModel(sequelize);
const AgentBankAccount = AgentBankAccountModel(sequelize);
const AgentRate = createAgentRateModel(sequelize);

// Define relationships
Agent.hasMany(AgentDocument, { foreignKey: "agent_id" });
AgentDocument.belongsTo(Agent, { foreignKey: "agent_id" });
Agent.hasMany(Activity, { foreignKey: "agent_id" });
Activity.belongsTo(Agent, { foreignKey: "agent_id" });
Agent.hasMany(AgentBankAccount, {
  foreignKey: "agent_id",
  as: "bankAccounts",
});
AgentBankAccount.belongsTo(Agent, {
  foreignKey: "agent_id",
  as: "agent",
});


// Sync models
await sequelize.sync({ alter:true});

export { sequelize, Agent,AgentRate, AgentDocument,Payout,Activity,Rate,AgentBankAccount };
export default sequelize;
