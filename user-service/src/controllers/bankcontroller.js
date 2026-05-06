import { bankService } from "../services/bankservice.js";
import { ApiResponse } from "../utils/apiresponse.js";

import { logAudit } from "../utils/auditlogger.js";

// ✅ Add a new bank account
export const addBankAccountController = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));

   // const data = req.body;
   const { bankName, accountHolderName, accountNumber, ifscCode, bankAddress } = req.body;

    // Validate required fields
    if (!bankName) return res.status(400).json(new ApiResponse(400, null, "Bank name is required"));
    if (!accountHolderName) return res.status(400).json(new ApiResponse(400, null, "Account holder name is required"));
    if (!accountNumber) return res.status(400).json(new ApiResponse(400, null, "Account number is required"));
    if (!ifscCode) return res.status(400).json(new ApiResponse(400, null, "IFSC code is required"));
    if (!bankAddress) return res.status(400).json(new ApiResponse(400, null, "Bank address is required"));
    const account = await bankService.addBankAccount(userId, req.body);

     await logAudit({
      userId,
      userName: req.userName,       // or req.user.fullName; adapt as needed
      userType: req.user?.role,
      activity: `Bank account added - ${account.bankName || ""}`
    });

    return res.status(201).json(new ApiResponse(201, { bank: account }, "Bank account added successfully"));
  } catch (err) {
    return res.status(400).json(new ApiResponse(400, null, err.message));
  }
};

// ✅ Edit existing bank account
export const editBankAccountController = async (req, res) => {
  try {
    const userId = req.userId;
    const accountId = req.params.id;
   // const data = req.body;

    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));
    const { bankName, accountHolderName, accountNumber, ifscCode, bankAddress } = req.body;

    // Validate required fields
    if (!bankName) return res.status(400).json(new ApiResponse(400, null, "Bank name is required"));
    if (!accountHolderName) return res.status(400).json(new ApiResponse(400, null, "Account holder name is required"));
    if (!accountNumber) return res.status(400).json(new ApiResponse(400, null, "Account number is required"));
    if (!ifscCode) return res.status(400).json(new ApiResponse(400, null, "IFSC code is required"));
    if (!bankAddress) return res.status(400).json(new ApiResponse(400, null, "Bank address is required"));


    const account = await bankService.editBankAccount(accountId, userId, req.body);
     
     // Audit log (after edit)
    await logAudit({
      userId,
      userName: req.userName,
      userType: req.user?.role,
      activity: `Bank account updated - ${account.bankName || ""}`
    });



    return res.status(200).json(new ApiResponse(200, { bank: account }, "Bank account updated successfully"));
  } catch (err) {
    return res.status(400).json(new ApiResponse(400, null, err.message));
  }
};

// ✅ Get all bank accounts of logged-in user
export const getBankAccountsController = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));

    const accounts = await bankService.getBankAccounts(userId);

   // Audit log (after successful fetch)
    await logAudit({
      userId,
      userName: req.userName,     // or req.user.fullName
      userType: req.user?.role,
      activity: "Fetched all bank accounts"
    });

    return res.status(200).json(new ApiResponse(200, { banks: accounts }, "Bank accounts fetched successfully"));
  } catch (err) {
    return res.status(400).json(new ApiResponse(400, null, err.message));
  }
};

export const getBankAccountController = async (req, res) => {
  try {
    const userId = req.userId;
    const accountId = req.params.id;

    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));

    const account = await bankService.getBankAccountById(accountId, userId);
    return res.status(200).json(new ApiResponse(200, { bank: account }, "Bank account fetched successfully"));
  } catch (err) {
    return res.status(err.statusCode || 400).json(new ApiResponse(err.statusCode || 400, null, err.message));
  }
};


// ✅ Delete a bank account
export const deleteBankAccountController = async (req, res) => {
  try {
    const userId = req.userId;
    const accountId = req.params.id;

    if (!userId)
      return res.status(401).json(new ApiResponse(401, null, "User not authenticated"));

    await bankService.deleteBankAccount(accountId, userId);
    
    // Audit log (after delete)
    await logAudit({
      userId,
      userName: req.userName,
      userType: req.user?.role,
      activity: `Bank account deleted - ${accountId}`
    });

    return res.status(200).json(new ApiResponse(200, null, "Bank account deleted successfully"));
  } catch (err) {
    return res.status(400).json(new ApiResponse(400, null, err.message));
  }
};
