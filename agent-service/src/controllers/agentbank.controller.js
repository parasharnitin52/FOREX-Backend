import AgentBankService from "../services/agentbank.service.js";
import { logAudit } from "../utils/logaudit.js";

// Helper function for validations
const validateBankAccount = (data) => {
  const { bankName,branch, accountHolderName, accountNumber, ifscCode } = data;

  if (!bankName || !bankName.trim()) return "Bank name is required";
  if (!branch || !branch.trim()) return "Bank name is required";
  if (!accountHolderName || !accountHolderName.trim()) return "Account holder name is required";
  if (!accountNumber || !/^\d{6,20}$/.test(accountNumber)) return "Account number must be 6-20 digits";
  if (!ifscCode || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) return "Invalid IFSC code";
  //if (!address || !address.trim()) return "Address is required";

  return null;
};

// Helper function to validate uploaded files
// const validateFile = (file) => {
//   const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
//   const maxSize = 5 * 1024 * 1024; // 5MB

//   if (!file) return "File is required";
//   if (!allowedTypes.includes(file.mimetype)) return "Invalid file type (allowed: jpg, png, pdf)";
//   if (file.size > maxSize) return "File size must be <= 5MB";

//   return null;
// };

const buildResponse = (res, httpCode, innerCode, data, message, apiName) => {
  return res.status(httpCode).json({
    statusCode: httpCode,
    data: {
      statusCode: innerCode,
      data,
      message,
      success: innerCode >= 200 && innerCode < 300
    },
    message: apiName,
    success: httpCode >= 200 && httpCode < 300
  });
};

// ✅ Add new bank account
export const addBankAccount = async (req, res) => {
  try {
    const agentId = req.userId;
    const userName = req.fullName;
    const userType = req.role;

    // Validate request body
    const validationError = validateBankAccount(req.body);
    if (validationError) return buildResponse(res, 400, 400, {}, validationError, "Bank API");

    const account = await AgentBankService.addBankAccount(agentId, req.body);
    await logAudit({
      userId: agentId,
      userName,
      userType,
      activity: `Added new bank account: ${account.bankName} (${account.accountNumber})`,
    });

    return buildResponse(res, 200, 201, account, "Bank account added successfully", "Bank API");
  } catch (err) {
    return buildResponse(res, 500, err.statusCode || 500, {}, err.message || "Failed to add bank account", "Bank API");
  }
};

// ✅ Update account
export const updateBankAccount = async (req, res) => {
  try {
    const agentId = req.userId;
    const { accountId } = req.params;

    // Validate request body
    const validationError = validateBankAccount(req.body);
    if (validationError) return buildResponse(res, 400, 400, {}, validationError, "Bank API");

    const account = await AgentBankService.updateBankAccount(agentId, accountId, req.body);

    const responseData = {
      bankName: account.bankName,
      accountHolderName: account.accountHolderName,
      accountNumber: account.accountNumber,
      ifscCode: account.ifscCode,
      address: account.address
    };
    await logAudit({
      userId: agentId,
      userName:req.userName,
      userType:req.userType,
      activity: `Updated bank account (${account.bankName})`,
    });

    return buildResponse(res, 200, 200, responseData, "Bank account updated successfully", "Bank API");
  } catch (err) {
    return buildResponse(res, 500, err.statusCode || 500, {}, err.message || "Failed to update account", "Bank API");
  }
};

// ✅ Get all accounts
export const getBankAccounts = async (req, res) => {
  try {
    const agentId = req.userId;
    const accounts = await AgentBankService.getAllBankAccounts(agentId);
    await logAudit({
      userId: agentId,
      userName:req.userName,
      userType:req.userType,
      activity: "Viewed all accounts",
    });

    return buildResponse(res, 200, 200, accounts, "Bank accounts fetched successfully", "Bank API");
  } catch (err) {
    return buildResponse(res, 200, err.statusCode || 500, {}, err.message || "Failed to fetch accounts", "Bank API");
  }
};

// ✅ Get one account
export const getBankAccount = async (req, res) => {
  try {
    const agentId = req.userId;
    const { accountId } = req.params;
    const account = await AgentBankService.getBankAccount(agentId, accountId);
    await logAudit({
      userId: agentId,
      userName:req.userName,
      userType:req.userType,
      activity: `Viewed bank account details (ID: ${accountId})`,
    });

    return buildResponse(res, 200, 200, account, "Bank account fetched successfully", "Bank API");
  } catch (err) {
    return buildResponse(res, 200, err.statusCode || 500, {}, err.message || "Failed to fetch account", "Bank API");
  }
};

export const deleteBankAccount = async (req, res) => {
  try {
    const agentId = req.userId;
    const { accountId } = req.params;
    const result = await AgentBankService.deleteBankAccount(agentId, accountId);
    await logAudit({
      userId: agentId,
      userName:req.userName,
      userType:req.userType,
      activity: `Deleted bank account (ID: ${accountId})`,
    });

    return buildResponse(res, 200, 200, result, "Bank account deleted successfully", "Bank API");
  } catch (err) {
    return buildResponse(res, 200, err.statusCode || 500, {}, err.message || "Failed to delete account", "Bank API");
  }
};

// ✅ Upload Cheque / Passbook
// export const uploadCheque = async (req, res) => {
//   try {
//     const agentUserId = req.userId;
//     const { accountId } = req.params;
//     const file = req.file;

//     // Validate file
//     const fileError = validateFile(file);
//     if (fileError) return buildResponse(res, 400, 400, {}, fileError, "Bank API");

//     const updatedAccount = await AgentBankService.uploadCheque(agentUserId, accountId, file);

//     return buildResponse(res, 200, 200, updatedAccount, "Cheque/Passbook uploaded successfully", "Bank API");
//   } catch (err) {
//     return buildResponse(res, 500, err.statusCode || 500, {}, err.message || "Failed to upload cheque", "Bank API");
//   }
// };



