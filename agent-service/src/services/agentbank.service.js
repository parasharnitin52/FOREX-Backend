import { Agent, AgentBankAccount, AgentDocument } from "../config/db.js";
import { ApiError } from "../utils/apierror.js";
import { Op } from "sequelize";


const ALLOWED_BANKS = ["State Bank Of India", "HDFC", "ICICI", "Axis Bank", "PNB", "Canara Bank"];

class AgentBankService {
  // Add new bank account
  async addBankAccount(agentUserId, data) {
    const agent = await Agent.findOne({ where: { userId: agentUserId } });
    if (!agent) throw new ApiError(404, "Agent not found");

    // // ✅ Check if cheque/passbook document exists
    // const chequeOrPassbookDoc = await AgentDocument.findOne({
    //   where: {
    //     agent_id: agent.id,
    //     documentType: ["cancelled_cheque", "passbook"],
    //   },
    // });
    // if (!chequeOrPassbookDoc) {
    //   throw new ApiError(400, "Please upload cheque or passbook document first");
    // }

      // ✅ OPTIONAL: Check if cheque/passbook document exists (not mandatory now)
  const chequeOrPassbookDoc = await AgentDocument.findOne({
    where: {
      agent_id: agent.id,
      documentType: {
        [Op.in]: ["cancelled_cheque", "passbook"], // Proper ENUM check
      },
    },
  });

    if (data.isDefault) {
      await AgentBankAccount.update(
        { isDefault: false },
        { where: { agent_id: agent.id } }
      );
    }

    const account = await AgentBankAccount.create({ agent_id: agent.id, ...data });

    return { 
      id: account.id, 
      ...data, 
      documentUploaded: !!chequeOrPassbookDoc 
    };
  }

  async getBankAccount(agentUserId, accountId) {
    const agent = await Agent.findOne({ where: { userId: agentUserId } });
    if (!agent) throw new ApiError(404, "Agent not found");

    const account = await AgentBankAccount.findOne({
      where: { id: accountId, agent_id: agent.id },
    });
    if (!account) throw new ApiError(404, "Bank account not found");

    const doc = await AgentDocument.findOne({
      where: { agent_id: agent.id, documentType: ["cancelled_cheque", "passbook"] },
    });

    return { ...account.dataValues, documentUploaded: !!doc };
  }

  async getAllBankAccounts(agentUserId) {
    const agent = await Agent.findOne({ where: { userId: agentUserId } });
    if (!agent) throw new ApiError(404, "Agent not found");

    const accounts = await AgentBankAccount.findAll({ where: { agent_id: agent.id } });

    const doc = await AgentDocument.findOne({
      where: { agent_id: agent.id, documentType: ["cancelled_cheque", "passbook"] },
    });

    return accounts.map(acc => ({ ...acc.dataValues, documentUploaded: !!doc }));
  }

  async updateBankAccount(agentUserId, accountId, data) {
    const agent = await Agent.findOne({ where: { userId: agentUserId } });
    if (!agent) throw new ApiError(404, "Agent not found");

    if (data.bankName && !ALLOWED_BANKS.includes(data.bankName)) {
      throw new ApiError(400, `Invalid bank name. Allowed banks: ${ALLOWED_BANKS.join(", ")}`);
    }

    const account = await AgentBankAccount.findOne({
      where: { id: accountId, agent_id: agent.id },
    });
    if (!account) throw new ApiError(404, "Bank account not found");

    await account.update(data);

    const doc = await AgentDocument.findOne({
      where: { agent_id: agent.id, documentType: ["cancelled_cheque", "passbook"] },
    });

    return { ...account.dataValues, documentUploaded: !!doc };
  }

  async deleteBankAccount(agentUserId, accountId) {
    const agent = await Agent.findOne({ where: { userId: agentUserId } });
    if (!agent) throw new ApiError(404, "Agent not found");

    const account = await AgentBankAccount.findOne({
      where: { id: accountId, agent_id: agent.id },
    });
    if (!account) throw new ApiError(404, "Bank account not found");

    await account.destroy();
    return { message: "Bank account deleted successfully" };
  }
}

export default new AgentBankService();


// import { Agent, AgentBankAccount } from "../config/db.js";
// import { ApiError } from "../utils/apierror.js";
// const ALLOWED_BANKS = ["State Bank Of India", "HDFC", "ICICI", "Axis Bank", "PNB", "Canara Bank"];


// class AgentBankService {
//   // ✅ Add new bank account
//  async addBankAccount(agentUserId, data) {
//     const agent = await Agent.findOne({ where: { userId: agentUserId } });
//     if (!agent) throw new ApiError(404, "Agent not found");

//     if (data.isDefault) {
//       await AgentBankAccount.update(
//         { isDefault: false },
//         { where: { agent_id: agent.id } }
//       );
//     }

//     //return await AgentBankAccount.create({ agent_id: agent.id, ...data });

//     const account = await AgentBankAccount.create({ agent_id: agent.id, ...data });

//     const response = { id: account.id, ...data };

//     return response;
//   }



//   // ✅ Get one bank account
//   async getBankAccount(agentUserId, accountId) {
//     const agent = await Agent.findOne({ where: { userId: agentUserId } });
//     if (!agent) throw new ApiError(404, "Agent not found");

//     const account = await AgentBankAccount.findOne({
//       where: { id: accountId, agent_id: agent.id },
//     });
//     if (!account) throw new ApiError(404, "Bank account not found");

//     return account;
//   }

//   async getAllBankAccounts(agentUserId) {
//     const agent = await Agent.findOne({ where: { userId: agentUserId } });
//     if (!agent) throw new ApiError(404, "Agent not found");

//     return await AgentBankAccount.findAll({
//       where: { agent_id: agent.id },
//     });
//   }

//   // ✅ Update bank account
//   async updateBankAccount(agentUserId, accountId, data) {
//     const agent = await Agent.findOne({ where: { userId: agentUserId } });
//     if (!agent) throw new ApiError(404, "Agent not found");
//     if (data.bankName && !ALLOWED_BANKS.includes(data.bankName)) {
//       throw new ApiError(
//         400,
//         `Invalid bank name. Allowed banks: ${ALLOWED_BANKS.join(", ")}`
//       );
//     }

//     const account = await AgentBankAccount.findOne({
//       where: { id: accountId, agent_id: agent.id },
//     });
//     if (!account) throw new ApiError(404, "Bank account not found");

//     // if (data.isDefault) {
//     //   await AgentBankAccount.update(
//     //     { isDefault: false },
//     //     { where: { agent_id: agent.id } }
//     //   );
//     // }

//     await account.update(data);
//     return {
//       bankName: account.bankName,
//       accountHolderName: account.accountHolderName,
//       accountNumber: account.accountNumber,
//       ifscCode: account.ifscCode,
//       address: account.address
//     };
//     //return account;
//   }

//   // ✅ Delete bank account
//   async deleteBankAccount(agentUserId, accountId) {
//     const agent = await Agent.findOne({ where: { userId: agentUserId } });
//     if (!agent) throw new ApiError(404, "Agent not found");

//     const account = await AgentBankAccount.findOne({
//       where: { id: accountId, agent_id: agent.id },
//     });
//     if (!account) throw new ApiError(404, "Bank account not found");

//     await account.destroy();
//     return { message: "Bank account deleted successfully" };
//   }

//   // ✅ Upload cheque/passbook for a bank account
//   async uploadCheque(agentUserId, accountId, file) {
//     const agent = await Agent.findOne({ where: { userId: agentUserId } });
//     if (!agent) throw new ApiError(404, "Agent not found");

//     const account = await AgentBankAccount.findOne({
//       where: { id: accountId, agent_id: agent.id },
//     });
//     if (!account) throw new ApiError(404, "Bank account not found");

//     await account.update({ chequeOrPassbook: file.path });
//     return account;
//   }
// }
// export default new AgentBankService();
