import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import { ApiError } from "../utils/apierror.js";
import emailValidator from "email-validator";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import crypto from 'crypto';
import { getRedisClient } from "../redis/redisclient.js";
import axios from 'axios';
import { User, Role,RolePermission, UserRole, RefreshToken , sequelize} from "../db/index.js";
import { sendWelcomeEmail } from "../utils/emailtemplates.js";
import AccessToken from "twilio/lib/jwt/AccessToken.js";
import nodemailer from 'nodemailer';

const VENDOR_SERVICE_URL = process.env.VENDOR_SERVICE_URL;
const SERVICE_TOKEN       = process.env.SERVICE_TOKEN; // machine-to-machine auth



const ELASTIC_EMAIL_USER = process.env.ELASTIC_EMAIL_USER || 'noreply@ggsforex.com';
const ELASTIC_EMAIL_API_KEY = process.env.ELASTIC_EMAIL_API_KEY || 'CD5C3650765608F314BD00D0EF328FC56083';
const ELASTIC_SMTP_PORT = process.env.ELASTIC_SMTP_PORT || 2525;
const ELASTIC_SMTP_HOST = process.env.ELASTIC_SMTP_HOST || 'smtp.elasticemail.com';

const transporter = nodemailer.createTransport({
    host: ELASTIC_SMTP_HOST,
    port: ELASTIC_SMTP_PORT,             // Or 587 / 465 depending on your setup
    secure: false,          // true for port 465, false for others
    auth: {
        user: ELASTIC_EMAIL_USER, // your Elastic Email account email
        pass: ELASTIC_EMAIL_API_KEY // your SMTP/API key
    }
});



async function generateTokens(userData, remember_for_30_days) {
  //console.log("DEBUG generateTokens input:", userData);

  const accessTokenExpiry =
    remember_for_30_days ? "30d" : process.env.ACCESS_TOKEN_EXPIRY || "1d";
  const refreshTokenExpiry = process.env.REFRESH_TOKEN_EXPIRY || "30d";

  const normalizedRole = userData.role ? userData.role.toUpperCase() : "USER";

const accessToken = jwt.sign(
  { sub: userData.id, role: normalizedRole,fullName: userData.fullName },
  process.env.ACCESS_TOKEN_SECRET,
  { algorithm: "HS256", expiresIn: accessTokenExpiry }
);

const refreshToken = jwt.sign(
  { sub: userData.id, role: normalizedRole },
  process.env.REFRESH_TOKEN_SECRET,
  { expiresIn: refreshTokenExpiry }
);


  const hash = await bcrypt.hash(refreshToken, 10);
  await RefreshToken.create({
    userId: userData.id,
    tokenHash: hash,
    userAgent: "",
    ipAddress: "",
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken };
}




export async function registerUser({ fullName, email, phoneNumber, password, role = "User" }, transaction) {
  // Check for duplicate email
  if (await User.findOne({ where: { email } })) {
    throw new ApiError(409, "Email already in use");
  }

  // Check for duplicate phone number
  if (await User.findOne({ where: { phoneNumber } })) {
    throw new ApiError(409, "Phone number already in use");
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create user with correct role
  const user = await User.create(
    { fullName, email, phoneNumber, passwordHash, role },
    { transaction }
  );

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}


export async function createWallet(userId, referralCode, transaction){
  try {
    // Make the API call to the payment service
    const response = await axios.post(`${process.env.PAYMENT_SERVICE_URL}/payment/wallet/create`, {
      userId,
    });

    if (response.data.success) {
      return { success: true };
    } else {
      return { success: false, message: response.data.message || "Unknown error from payment service" };
    }
    
  } catch (error) {
    console.error('Error creating wallet:', error);
    return { success: false, message: "Error contacting the payment service" };
  }
}

export async function addReferralAmount(referralCode, refereeId ){
  try {
    const user =  await User.findOne({ where: { referralCode }});
    if(!user){
       throw new ApiError(401, "Invalid referral code");
    }  
    const referrerId = user.id;
    console.log("referrerId", refereeId);
    const updateWalletBalance = await axios.post(`${process.env.PAYMENT_SERVICE_URL}/payment/wallet/add-referral-bonus`, {
      referrerId,
      refereeId
    });
 
    if (updateWalletBalance.data.success) {
      return { success: true };
    } else {
      return { success: false, message: updateWalletBalance.data.message || "Unknown error from payment service" };
    }
  
  } catch (error) {
    console.error('Error updating wallet balance:', error);
    return { success: false, message: "Error contacting the payment service" };
  }
  
}

export async function loginUser({ email, password, remember_for_30_days, loginWithOtp = false }) {
  const foundUser = await User.findOne({ where: { email } });
  


  if (!foundUser) throw new ApiError(401, "Invalid credentials");


    // 🚫 Suspension check (first bit of statusFlag = "1")
  if (foundUser.statusFlag && foundUser.statusFlag[0] === "1") {
    throw new ApiError(403, "Account suspended. Please contact support.");
  }

  // ✅ If login is with OTP, skip password check
  if (!loginWithOtp) {
    if (!foundUser.passwordHash) {
      throw new ApiError(401, "Invalid email or password");
    }

    const passwordMatch = await bcrypt.compare(password, foundUser.passwordHash);
    if (!passwordMatch) {
      throw new ApiError(401, "Invalid credentials");
    }
  }

   // Pick only required fields
  const userData = {
    id: foundUser.id,
    fullName: foundUser.fullName,
    email: foundUser.email,
    phoneNumber: foundUser.phoneNumber,
    role: foundUser.role,
    createdAt: foundUser.createdAt,
    updatedAt: foundUser.updatedAt
  };

  if (!userData.role) {
    throw new ApiError(400, "User role not assigned. Please contact admin.");
  }

  return {
    user: userData,
    ...(await generateTokens(userData, remember_for_30_days)),
    requireEmailVerification: false,
  };
}




export async function refreshAccessToken(incoming) {
  let payload;
  try {
    payload = jwt.verify(incoming, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new ApiError(401, "Invalid refresh token");
  }

  // Fetch all refresh tokens for the user
  const refreshTokens = await RefreshToken.findAll({ where: { userId: payload.sub } });

  // Find the matching token by comparing hashed token with incoming token
  const tokenRow = refreshTokens.find(token =>
    bcrypt.compareSync(incoming, token.tokenHash)
  );

  if (!tokenRow) throw new ApiError(401, "Refresh token revoked");

  // Revoke the used refresh token by deleting it
  await tokenRow.destroy();

  // Fetch user details to generate new tokens
  const user = await User.findByPk(payload.sub);

  // Assuming you have access to req or can modify generateTokens to not require it
  return generateTokens(user);
}

/*
export async function logoutUser(userId) {
  await RefreshToken.destroy({ where: { userId } });
 // await AccessToken.destroy({ where: { userId } });
 
}*/
 export async function logoutUser(userId, accessToken) {
  // 1) Remove refresh token(s) from DB
  await RefreshToken.destroy({ where: { userId } });

  // 2) Blacklist access token in Redis
  const redisClient = await getRedisClient();
  if (redisClient && accessToken) {
    const decoded = jwt.decode(accessToken);
    if (decoded?.exp) {
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await redisClient.setEx(`bl_${accessToken}`, ttl, "revoked");
      }
    }
  }
}

export async function sendOtp(phoneNumber) {
  const user = await User.findOne({ where: { phoneNumber} });
  if (!user) throw new ApiError(404, "Phone not registered");
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.otp = otp; 
  await user.save({ validate: false });
  return otp;
}

async function sendEmail(to, subject, html, otp){


// sned email by elastic email 
        const msg = {
        to: to,
        from: ELASTIC_EMAIL_USER,
        subject: subject,
        text: `Your account verification code is ${otp}`,
        html: html,
    };

    try {
        const info = await transporter.sendMail(msg);
        console.log("Email sent:", info.messageId);
    } catch (error) {
        console.error('Error sending email:', error);
        if (error.response) {
            console.error(error.response.body);
        }
    }
// end email by elastic email




  // const sesClient = new SESClient({
  //   region: process.env.AWS_REGION,
  //   credentials: {
  //     accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  //     secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  //   },
  // });

  // const params = {
  //   Destination: {
  //     ToAddresses: [to],
  //   },
  //   Message: {
  //     Body: {
  //       Html: {
  //         Charset: 'UTF-8',
  //         Data: html,
  //       },
  //     },
  //     Subject: {
  //       Charset: 'UTF-8',
  //       Data: subject,
  //     },
  //   },
  //   Source: process.env.AWS_SES_SENDER_EMAIL,

  // };

  // await sesClient.send(new SendEmailCommand(params));
  

  // Generate OTP
  const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
  const key = `otp:${to}`;
 
  // Store OTP in Redis with a TTL
  const expirationTime = 300; // OTP expires in 5 minutes (300 seconds)
 
  const redisClient = await getRedisClient();
  // Store OTP with additional metadata using Redis hash
  await redisClient.hSet(key, {
      otp: hashedOtp,
      createdAt: Date.now().toString(), // stored as string; convert as needed
      attempts: "0"
  });
   
  // Set expiration using the key (TTL)
  await redisClient.expire(key, expirationTime);
};

export async function sendVerificationCodeOnEmail(email){
  var validEmail = emailValidator.validate(email);
  if(!validEmail){
      throw new ApiError(400, "Please provide valid email")
  }
  // Check if a user exists with the given email
  const userexists = await User.findOne({ where: { email } });

  if(!userexists){
    throw new ApiError(400, 'Invalid Email');
  }
  const name = userexists.dataValues.fullName;

  // Generate OTP
  const otp =  Math.floor(100000 + Math.random() * 900000).toString(); 
  const year = new Date().getFullYear();

  // Send the OTP via email
  const subject = 'Reset Password OTP';
  const html = `
  <body style="font-family: Arial, sans-serif; background-color: #f7f7f7; padding: 20px;">
    <div style="background-color: #ffffff; max-width: 480px; margin: auto; padding: 30px; border-radius: 8px; box-shadow: 0px 2px 10px rgba(0, 0, 0, 0.05);">
      <h2 style="color: #333333;">Hello ${name},</h2>
      <p style="font-size: 16px; color: #333333;">You requested to reset your password. Please use the OTP below to complete the process:</p>

      <div style="font-size: 24px; font-weight: bold; color: #2c3e50; margin: 20px 0;">
         ${otp}
      </div>

      <p style="font-size: 16px; color: #333333;">This OTP is valid for the next 5 minutes. If you did not request a password reset, please ignore this email.</p>

      <p style="font-size: 16px; color: #333333;">Regards,<br><strong>Hobeeme.</strong></p>

      <div style="font-size: 12px; color: #7f8c8d; text-align: center; margin-top: 30px;">
        &copy; ${year} Hobeeme. All rights reserved.
      </div>
    </div>
  </body>
  `;
  await sendEmail(email, subject, html, otp);
  return true;
}

export async function verifyVerificationCodeOfEmail(email, otp){

  const redisClient = await getRedisClient();

  // Retrieve OTP from Redis
  const key = `otp:${email}`;  

  // Retrieve all stored fields from Redis
  const storedData = await redisClient.hGetAll(key);
  if (!storedData || !storedData.otp) {
    throw new ApiError(400, "OTP has expired or does not exist");
  }
  // Compare the hashed OTP values
  const providedEmailOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
  if (storedData.otp !== providedEmailOtpHash) {
    await redisClient.hIncrBy(key, 'attempts', 1);// Optionally, increment an attempt counter if I want to limit retries
    throw new ApiError(400, "Invalid OTP");
  }
  await redisClient.del(key);

  // Set a flag in Redis to indicate OTP was verified for this email (valid for 10 minutes)
  const verifiedKey = `email:otp_verified_user:${email}`;
  await redisClient.set(verifiedKey, 'true', { EX: 600 }); // 600 seconds = 10 minutes
}

export async function updateNewPassword(email,newPassword){

  const user = await User.findOne({ where: { email } });
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  const userData = user.toJSON();
  delete userData.passwordHash;

  // Delete the verification key
//  await redisClient.del(verifiedKey);
  return { user: userData };
}

export async function fetchUserDetails(userId){
  const user = await User.findOne({ where: { id: userId } });
  if (!user) throw new ApiError(401, "Invalid credentials");

  const userData = user.toJSON();
  delete userData.passwordHash;

  // Structure the response to match Figma expectations
  const formattedUser = {
    fullName: userData.fullName,
    email: userData.email,
    phoneNumber: userData.phoneNumber,
    
    // Personal Info
    dateOfBirth: userData.dateOfBirth,
    gender: userData.gender,
    nationality: userData.nationality,

    // Documents
    panNumber: userData.panNumber,
    passportNumber: userData.passportNumber,

    // Delivery Address
    addressLine: userData.addressLine || userData.address, // fallback
    city: userData.city,
    state: userData.state,
    pincode: userData.pincode,
    country: userData.country,
    pincodeServiceable: userData.pincodeServiceable || false,

    // KYC Documents
    kycDocuments: {
      pan: userData.panDocument,
      passport: userData.passportDocument,
      visa: userData.visaDocument,
    }
  };

  return formattedUser;
}


export async function updateProfileDetails({fullName, userId, gender, dateOfBirth, address, nationality, emirate, country, phoneNumber}){
  const user = await User.findOne({ where: { id: userId } });
  if (!user) {
    throw new ApiError('User does not exist!');
  }
  // Update the fields if they are provided
  if (fullName) user.fullName = fullName;
  if(gender) user.gender = gender;
  if(dateOfBirth) user.dateOfBirth = dateOfBirth;
  if(address) user.address = address;
  if(nationality) user.nationality = nationality;
  if(emirate) user.emirate = emirate;
  if(country) user.country = country;

  // Update phoneNumber ONLY IF it's not already set
  if (!user.phoneNumber && phoneNumber) {
    user.phoneNumber = phoneNumber;
  }

  // Save the updated user to the database
  await user.save();
  const userData = user.toJSON();
  delete userData.passwordHash;
  return userData;

}

export async function updateUserPassword(newPassword, userId){
  const user = await User.findOne({ where: { id: userId } });
  if (!user) {
    throw new ApiError('User does not exist!');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  const userData = user.toJSON();
  delete userData.passwordHash;
  return { user: userData };
}
/*
export async function setProfileImage(userId, s3Key) {
  // build your public URL or CDN URL here:
  const url = `https://hobemebucket.s3.ap-south-1.amazonaws.com/${s3Key}`;
  await User.update({ profileImage: url }, { where: { id: userId }});
  return url;
}*/

/*
export async function createRole(roleName, description) {
  
  // Check if role already exists
  const existingRole = await Role.findOne({ where: { roleName } });
  if (existingRole) {
    const error = new Error("Role already exists and Can be Created Once ");
    error.statusCode = 400;
    throw error;
  }

  const role =await Role.create({ roleName, description });
  return role;
}*/

export async function createRole(roleName, description) {
  // Check if role already exists
  const existingRole = await Role.findOne({ where: { roleName } });
  if (existingRole) {
    const error = new Error("Role already exists and can only be created once");
    error.statusCode = 400;
    throw error;
  }

  // ✅ Create the role
  const role = await Role.create({ roleName, description });

  // ✅ Define default modules
  const MODULES = [
    "Dashboard",
    "Bookings",
    "User List",
    "Agents",
    "Rates & Margin",
    "Earning / Commission",
    "Audit Trail",
    "Roles & Access",
  ];

  // ✅ Generate permissions depending on role type
  const defaultActions =
    roleName.toLowerCase() === "admin"
      ? { view: 1, create: 1, edit: 1, delete: 1, approve: 1 }
      : { view: 0, create: 0, edit: 0, delete: 0, approve: 0 };

  const rolePermissions = MODULES.map((module) => ({
    roleId: role.id,
    moduleName: module,
    actions: defaultActions,
  }));

  // ✅ Ensure unique (roleId, moduleName)
  for (const perm of rolePermissions) {
    const existing = await RolePermission.findOne({
      where: { roleId: perm.roleId, moduleName: perm.moduleName },
    });
    if (!existing) {
      await RolePermission.create(perm);
    }
  }

  return role;
}

export const updateRolePermission = async (roleId, modules) => {
  try {
    if (!roleId || !modules || !Array.isArray(modules) || modules.length === 0) {
      throw new ApiError(400, "Missing roleId or modules array");
    }

    // ✅ Validate allowed action keys
    const allowedKeys = ["view", "create", "edit", "delete", "approve"];
    const updatedPermissions = [];

    // ✅ Process each module
    for (const module of modules) {
      const { moduleName, actions } = module;

      if (!moduleName || !actions) {
        throw new ApiError(400, `Module missing moduleName or actions: ${JSON.stringify(module)}`);
      }

      // ✅ Validate action keys
      const invalidKeys = Object.keys(actions).filter(
        (key) => !allowedKeys.includes(key)
      );

      if (invalidKeys.length > 0) {
        throw new ApiError(
          400,
          `Invalid action key(s) in ${moduleName}: ${invalidKeys.join(", ")}. Allowed keys are: ${allowedKeys.join(", ")}`
        );
      }

      // ✅ Validate action values (must be 0 or 1)
      for (const [key, value] of Object.entries(actions)) {
        if (typeof value !== "number" || ![0, 1].includes(value)) {
          throw new ApiError(
            400,
            `Invalid value for '${key}' in ${moduleName}. Only 0 or 1 are allowed.`
          );
        }
      }

      // ✅ Find or create permission record
      let permission = await RolePermission.findOne({
        where: { roleId, moduleName },
      });

      if (!permission) {
        // Create new permission if doesn't exist
        permission = await RolePermission.create({
          roleId,
          moduleName,
          actions: actions,
        });
      } else {
        // Update existing permission
        permission.actions = actions;
        await permission.save();
      }

      updatedPermissions.push(permission);
    }

    return updatedPermissions;
  } catch (error) {
    console.error("Error updating permissions:", error);
    throw new ApiError(
      error.statusCode || 500,
      error.message || "Failed to update role permissions"
    );
  }
};

export const getRolePermissionsByRoleName = async (roleName) => {
  try {
    if (!roleName) {
      throw new ApiError(400, "Role name is required");
    }

    // Step 1: Get roleId from Role table
    const role = await Role.findOne({ where: { roleName } });
    if (!role) {
      throw new ApiError(404, "Role not found");
    }

    // Step 2: Get permissions using roleId
    const permissions = await RolePermission.findAll({
      where: { roleId: role.id },
      attributes: ["id", "roleId", "moduleName", "actions"],
    });

    if (!permissions || permissions.length === 0) {
      throw new ApiError(404, "No permissions found for this role");
    }

    return permissions;
  } catch (error) {
    console.error("Error fetching role permissions:", error);
    throw new ApiError(
      error.statusCode || 500,
      error.message || "Failed to fetch role permissions"
    );
  }
};
export async function deleteUser(email){
  const deleted = await User.destroy({ where: { email } });
  return deleted;
}

export async function fetchAllRoles(){
  const roles = await Role.findAll();
  return roles;
}

export async function getAllRoles() {
  try {
    const roles = await Role.findAll({
      attributes: ["id", "roleName", "description", "createdAt"], // only needed fields
      order: [["createdAt", "DESC"]], // latest roles first
    });

    return roles;
  } catch (error) {
    console.error("Get All Roles Error:", error);
    const err = new Error("Failed to fetch roles");
    err.statusCode = 500;
    throw err;
  }
}
export async function checkCurrentPasswordValidity(userId, currentPassword) {
  const user = await User.findOne({ where: { id: userId } });

  if (!user) {
    throw new ApiError(401, "Invalid credentials");
  }

  const isMatch = await bcrypt.compare(currentPassword, user.dataValues.passwordHash);

  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  return true;
}

export async function verifyEmailWithOtp(email, otp){
  const redisClient = await getRedisClient();
  const rediskey = `email:otp:${email}`;  

  // Retrieve all stored fields from Redis
  const storedData = await redisClient.hGetAll(rediskey);
  if (!storedData || !storedData.otp) {
    throw new ApiError(400, "OTP has expired or does not exist");
  }

  const attempts = parseInt(storedData.attempts || '0', 10);
  // Check max attempts
  if (attempts >= 5) {
    await redisClient.del(rediskey); // delete OTP and attempts
    throw new ApiError(429, "Too many failed attempts. Please try again later.");
  }

  // Compare the hashed OTP values
  const providedEmailOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
  if (storedData.otp !== providedEmailOtpHash) {
    await redisClient.hIncrBy(rediskey, 'attempts', 1);// Optionally, increment an attempt counter if I want to limit retries
    throw new ApiError(400, "Invalid OTP");
  }
  await redisClient.del(rediskey);

  //update first bit of the status flag to 1
  const user = await User.findOne({
    where:{
      email
    }
  })
  if (!user) {
    throw new ApiError(401, 'User not authenticated');
  }
  const updatedStatus = user.statusFlag[0] + "1" + user.statusFlag.slice(2);
  user.statusFlag = updatedStatus;
      
  await user.save();

  const userData =  await User.findOne({
    where:{
      email
    }
  })
  const userDetails = userData.toJSON();
  delete userDetails.passwordHash;
  const statusFlag = userDetails.statusFlag;
  const numericFlag = parseInt(statusFlag, 2); // base 2


  const isFirstBitSet = (numericFlag & (1 << 31)) !== 0; //user suspension
  if (isFirstBitSet) {
    return {
      user: userDetails,
      accountSuspended: true
    };
  }
  // ✅ All checks passed → generate tokens
  let remember_for_30_days = false;
  return {
    user: userDetails,
    ...(await generateTokens(user, remember_for_30_days))
  };
}

export async function fetchUserDetailsWithEmail(email){
  const user = await User.findOne({where: {email}});
  if (!user) throw new ApiError(401, "Invalid credentials");
  const userData = user.toJSON();
  delete userData.passwordHash;
  return userData;
}

export async function registerUserSocialLogin(email, provider, fullName, referralCode){
  const transaction = await sequelize.transaction();
  try {
    let user = await User.findOne({
      where:{
        email
      }
    });
    if(!user){
      user = await User.create({ fullName, email , provider}, { transaction });
      // Assign role (default to "USER" if no role is provided)
      const rawStatus = user.statusFlag || "00000000000000000000000000000000";
      const updatedStatus = rawStatus[0] + "1" + rawStatus.slice(2); // Set second bit to '1'
      user.statusFlag = updatedStatus;
      await user.save({ transaction });
      const userRole = await Role.findOne({ where: { name: "USER" } }, { transaction });
      await UserRole.create({ userId: user.id, roleId: userRole.id }, { transaction });
      // handle referral
      if (referralCode) {
        const referrer = await User.findOne({ where: { referralCode } }, { transaction });
        if (referrer && referrer.id !== user.id) {
          await Referral.create({ referrerId: referrer.id, refereeId: user.id, status: "PENDING" }, { transaction });
        }
      }   
      const createNewWallet = await createWallet(user.id, referralCode, transaction);
      if (!createNewWallet.success) {
        // If wallet creation fails, rollback everything
        throw new ApiError(500, "Wallet creation failed. User registration aborted.");
      }
       // 3. Handle referral rewards if referralCode is provided
       if (referralCode) {
        const addBonus = await addReferralAmount(referralCode, user.id);
        if (!addBonus.success) {
          throw new ApiError(500, "Invalid referral code");
        }
      }
      await transaction.commit();
      await sendWelcomeEmail(email, fullName);
    }
    const userData = user.toJSON();
    delete userData.passwordHash;
    let remember_for_30_days = false;

    return { user: userData, ...(await generateTokens(user, remember_for_30_days)) };
   
  } catch (error) {
    console.log(`Error in social login`, error);
    await transaction.rollback();
    throw error;
  }
}


export async function fetchAllUsers({ page = 1, limit = 10, search = "", noPagination = false }) {
  const whereClause = search
    ? {
        [Op.or]: [
          { fullName: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
          { phoneNumber: { [Op.iLike]: `%${search}%` } },  // fixed from phoneNumber to phoneNumber
        ],
      }
    : {};

  const queryOptions = {
    where: whereClause,
    order: [['createdAt', 'DESC']],
    attributes: { exclude: ['passwordHash'] }
  };

  if (!noPagination) {
    queryOptions.offset = (page - 1) * limit;
    queryOptions.limit = limit;
  }

  const { count, rows } = await User.findAndCountAll(queryOptions);

  return {
    users: rows,
    total: count,
    page: noPagination ? null : page,
    totalPages: noPagination ? null : Math.ceil(count / limit),
  };
}


export const updatePincodeServiceabilityByUserId = async (userId, status) => {
  if (!userId) throw new Error("User ID is required");
  if (!["Yes", "No", true, false].includes(status)) {
    throw new Error("Invalid status. Use 'Yes' or 'No'");
  }

  const user = await User.findByPk(userId);
  if (!user) throw new Error("User not found");

  // Convert to boolean since DB field is BOOLEAN
  const isServiceable = status === "Yes" || status === true;

  // Update correct field
  user.isPincodeServiceable = isServiceable;
  await user.save({ fields: ["isPincodeServiceable"] });

  return {
    userId: user.id,
    pincode: user.pincode,
    isPincodeServiceable: user.isPincodeServiceable,
  };
};