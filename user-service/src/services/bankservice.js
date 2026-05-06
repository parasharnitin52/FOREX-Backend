import { UserBankAccount } from "../db/index.js";
import{ ApiError} from "../utils/apierror.js";

export const bankService = {
  // Add bank account
  async addBankAccount(userId, data) {
    return await UserBankAccount.create({
      userId,
      bankName: data.bankName,
      accountHolderName: data.accountHolderName,
      accountNumber: data.accountNumber,
      ifscCode: data.ifscCode,
      bankAddress: data.bankAddress || null
    });
  },


  async getBankAccountById(accountId, userId) {
  const account = await UserBankAccount.findOne({
    where: { id: accountId, userId },
    attributes: ["id", "bankName", "accountHolderName", "accountNumber", "ifscCode", "bankAddress"]
  });

  if (!account) throw new ApiError(404, "Bank account not found");
  return account;
},


  // Edit bank account
  async editBankAccount(accountId, userId, data) {
    const account = await UserBankAccount.findOne({ where: { id: accountId, userId } });
    if (!account) throw new ApiError(404, "Bank account not found");

    return await account.update({
      bankName: data.bankName,
      accountHolderName: data.accountHolderName,
      accountNumber: data.accountNumber,
      ifscCode: data.ifscCode,
      bankAddress: data.bankAddress
    });
  },

  // Get all bank accounts for user
  async getBankAccounts(userId) {
    return await UserBankAccount.findAll({
      where: { userId },
      attributes: ["id", "bankName", "accountHolderName", "accountNumber", "ifscCode", "bankAddress"]
    });
  },

  // Delete bank account
  async deleteBankAccount(accountId, userId) {
    const account = await UserBankAccount.findOne({ where: { id: accountId, userId } });
    if (!account) throw new ApiError(404, "Bank account not found");

    await account.destroy();
    return { message: "Bank account deleted successfully" };
  }
};
