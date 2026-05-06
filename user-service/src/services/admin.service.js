import { User,AuditLog, Role ,UserAddress} from "../db/index.js";
import { Op, fn, col, where } from "sequelize";
import { ApiError } from "../utils/apierror.js";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL;
const BOOKING_SERVICE_URL = process.env.BOOKING_SERVICE_URL;

// Get Booking Documents
export const getBookingDocumentsService = async (bookingId, token) => {
  try {
    const response = await axios.get(
      `${BOOKING_SERVICE_URL}/api/documents/booking/${bookingId}`,
      {
        headers: { Authorization: token } // forward the Bearer token
      }
    );
    return response.data.data;
  } catch (error) {
    throw new ApiError(
      error.response?.status || 500,
      error.response?.data?.message || "Failed to fetch booking documents"
    );
  }
};

// Approve Document
export const approveDocumentService = async (docId, token) => {
  try {
    const response = await axios.put(
      `${BOOKING_SERVICE_URL}/${docId}/approve`,
      {},
      { headers: { Authorization: token } }
    );
    return response.data.data;
  } catch (error) {
    throw new ApiError(
      error.response?.status || 500,
      error.response?.data?.message || "Failed to approve document"
    );
  }
};

// Reject Document
export const rejectDocumentService = async (docId, reason, token) => {
  try {
    const response = await axios.put(
      `${BOOKING_SERVICE_URL}/api/documents/${docId}/reject`,
      { reason },
      { headers: { Authorization: token } }
    );
    return response.data.data;
  } catch (error) {
    throw new ApiError(
      error.response?.status || 500,
      error.response?.data?.message || "Failed to reject document"
    );
  }
};


// export const getBookingDocumentsService = async (bookingId) => {
//   try {
//     const response = await axios.get(`${BOOKING_SERVICE_URL}/documents/booking/${bookingId}`);
//     return response.data.data;
//   } catch (error) {
//     throw new ApiError(error.response?.status || 500, error.response?.data?.message || "Failed to fetch booking documents");
//   }
// };

// // ✅ Approve a document
// export const approveDocumentService = async (docId) => {
//   try {
//     const response = await axios.put(`${BOOKING_SERVICE_URL}/documents/${docId}/approve`);
//     return response.data.data;
//   } catch (error) {
//     throw new ApiError(error.response?.status || 500, error.response?.data?.message || "Failed to approve document");
//   }
// };

// // ✅ Reject a document
// export const rejectDocumentService = async (docId, reason) => {
//   try {
//     const response = await axios.put(`${BOOKING_SERVICE_URL}/documents/${docId}/reject`, { reason });
//     return response.data.data;
//   } catch (error) {
//     throw new ApiError(error.response?.status || 500, error.response?.data?.message || "Failed to reject document");
//   }
// };

export async function getAllBookings(token, queryParams = {}) {
    try {
      const response = await axios.get(`${BOOKING_SERVICE_URL}/api/admin/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
        params: queryParams
      });
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || "Error fetching bookings from booking service");
    }
  }
/*
export async function getAllagentBookings(token, queryParams = {}) {
    try {
      const response = await axios.get(`${BOOKING_SERVICE_URL}/api/all/agent/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
        params: queryParams
      });
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || "Error fetching bookings from booking service");
    }
  }

  export async function getAlluserBookings(token, queryParams = {}) {
    try {
      const response = await axios.get(`${BOOKING_SERVICE_URL}/api/all/user/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
        params: queryParams
      });
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || "Error fetching bookings from booking service");
    }
  }
*/

 export async function getspecificBooking(bookingId, token) {
  try {
    const response = await axios.get(`${BOOKING_SERVICE_URL}/api/bookings/${bookingId}/details`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || "Error fetching specific booking from booking service");
  }
 } 

export async function createNewUserInterestQuestion({ key, prompt, type, options, sortOrder }) {
  const newQuestion = await InterestQuestion.create({
    key,
    prompt,
    type,
    options,
    sortOrder
  });
  return newQuestion;
}

export async function fetchUserQuestion() {
  const questions = await InterestQuestion.findAll({
    where: { isActive: true },
    order: [['sortOrder', 'ASC']]
  });
  return questions;
}

export async function updateQuestionStatus(id) {
  const question = await InterestQuestion.findByPk(id);
  if (!question) {
    throw new ApiError(400, "Question not found");
  }
  console.log(question);
  await question.update({ isActive: !question.dataValues.isActive });
  return question;
}

export async function saveUserInterestResponse(userId, responses) {
  for (const response of responses) {
    const { questionId, answer } = response;

    // Optional: validate if questionId is valid and active
    const question = await InterestQuestion.findByPk(questionId);
    if (!question || !question.isActive) {
      throw new ApiError(400, `Invalid questionId: ${questionId}`);
    }

    // Upsert (insert or update if already exists)
    await UserInterest.upsert({
      userId,
      questionId,
      answer
    });
  }
  const user = await User.findByPk(userId);
  if (user) {
    // Get the current statusFlag and update the third bit (index 2) to 1
    const statusFlagBinary = user.statusFlag; // Assuming it's a binary string of 32 bits
    const updatedStatusFlag = statusFlagBinary.slice(0, 2) + '1' + statusFlagBinary.slice(3); // Set third bit to '1'

    // Update the user's statusFlag
    await user.update({
      statusFlag: updatedStatusFlag
    });
  } else {
    throw new ApiError(404, `User not found with ID: ${userId}`);
  }
}

export const getUserStatsService = async (startDate, endDate) => {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T23:59:59.999Z`);

  const dateFilter = {
    createdAt: { [Op.between]: [start, end] }
  };

  // 👇 helper for all queries to exclude admin
  const roleJoin = {
    model: Role,
    as: "roles",
    where: { name: { [Op.ne]: "ADMIN" } },
    required: true
  };

  const total = await User.count({
    where: dateFilter,
    include: [roleJoin]
  }) || 0;

  const active = await User.count({
    where: {
      ...dateFilter,
      statusFlag: where(fn("substring", col("statusFlag"), 1, 1), "0")
    },
    include: [roleJoin]
  }) || 0;

  const suspended = await User.count({
    where: {
      ...dateFilter,
      statusFlag: where(fn("substring", col("statusFlag"), 1, 1), "1")
    },
    include: [roleJoin]
  }) || 0;

  return { total, active, suspended };
};





// export const getAllUsersService = async (startDate, endDate, limit = 10, page = 1) => {
//   const limitNum = Number(limit);
//   const pageNum = Number(page);
//   const offset = (pageNum - 1) * limitNum;

//   // Handle optional date filters
//   const start = startDate && !isNaN(new Date(startDate))
//     ? new Date(`${startDate}T00:00:00.000Z`)
//     : null;
//   const end = endDate && !isNaN(new Date(endDate))
//     ? new Date(`${endDate}T23:59:59.999Z`)
//     : null;

//   // Build optional date filter
//   const dateFilter = {};
//   if (start && end) {
//     dateFilter.createdAt = { [Op.between]: [start, end] };
//   }

//   // Step 1: Fetch all users with optional date filtering
//   const usersWithRoles = await User.findAll({
//     where: dateFilter,
//     limit: limitNum,
//     offset,
//     order: [["createdAt", "DESC"]],
//     attributes: { exclude: ["passwordHash"] },
//     include: [
//       {
//         model: Role,
//         as: "roles",
//         required: false // include users even if they don't have a role
//       }
//     ]
//   });

//   const userIds = usersWithRoles.map(user => user.id);

//   // Step 2: Fetch wallet & activity stats (if needed)
//   let walletStatsMap = {};
//   let activityStatsMap = {};

//   try {
//     const [walletStatsRes, activityStatsRes] = await Promise.all([
//       axios.post(`${PAYMENT_SERVICE_URL}/admin/wallet-stats/batch`, { userIds }),
//       axios.post(`${BOOKING_SERVICE_URL}/admin/user-activity-batch`, { userIds }),
//     ]);

//     walletStatsRes.data.data.forEach(stat => {
//       walletStatsMap[stat.userId] = stat;
//     });

//     activityStatsRes.data.data.forEach(stat => {
//       activityStatsMap[stat.userId] = stat;
//     });
//   } catch (err) {
//     // console.error("❌ Batch fetch error:", err.message);
//   }

//   // Step 3: Enrich users
//   const users = usersWithRoles.map(user => {
//     const plainUser = user.get({ plain: true });
//     const userId = plainUser.id;

//     const statusBit = plainUser.statusFlag?.[0];
//     plainUser.status = statusBit === "1" ? "Suspended" : "Active";
//     delete plainUser.roles;

//     const wallet = walletStatsMap[userId] || {};
//     const activity = activityStatsMap[userId] || {};

//     plainUser.walletBalance = wallet.balance || "0.00";
//     plainUser.totalDeposit = wallet.totalDeposit || "0.00";
//     plainUser.lastActive = activity.lastActiveAt || null;
//     plainUser.totalBooking = activity.totalCompletedBookings || 0;

//     return plainUser;
//   });

//   // Step 4: Count all users for pagination
//   const total = await User.count({
//     where: dateFilter
//     // No role filtering here either
//   });

//   return {
//     total,
//     limit: limitNum,
//     users
//   };
// };


export const getUsersWithLastActivity = async ({ page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;

  const { count, rows: users } = await User.findAndCountAll({
    attributes: ['id', 'fullName', 'email', 'role'],
    order: [['fullName', 'ASC']],
    limit,
    offset,
    include: [
      {
        model: AuditLog,
        as: 'auditLogs',
        attributes: ['logged_at'],
        separate: true,
        limit: 1,
        order: [['logged_at', 'DESC']],
      }
    ]
  });

  // Map users and attach lastActivity
  const formattedUsers = users.map(user => {
    const lastLog = user.auditLogs[0]; // topmost audit log
    const lastActivity = lastLog ? {
      date: new Date(lastLog.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: new Date(lastLog.logged_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
    } : null;

    return {
      ...user.toJSON(),
      lastActivity,
    };
  });

  return {
    users: formattedUsers,
    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    }
  };
};


export const getAllUsersService = async (startDate, endDate, limit = 10, page = 1) => {
  const limitNum = Number(limit);
  const pageNum = Number(page);
  const offset = (pageNum - 1) * limitNum;

  const start = startDate && !isNaN(new Date(startDate))
    ? new Date(`${startDate}T00:00:00.000Z`)
    : null;
  const end = endDate && !isNaN(new Date(endDate))
    ? new Date(`${endDate}T23:59:59.999Z`)
    : null;

  const dateFilter = {};
  if (start && end) {
    dateFilter.createdAt = { [Op.between]: [start, end] };
  }

  const whereFilter = { role: "User" };

  // 1️⃣ Fetch users
  const usersWithRoles = await User.findAll({
    where: {
      ...dateFilter,
      ...whereFilter
    },
    limit: limitNum,
    offset,
    order: [["createdAt", "DESC"]],
    attributes: ["id", "fullName", "email", "phoneNumber", "createdAt"]
  });

  const userIds = usersWithRoles.map(user => user.id);

  // 2️⃣ Fetch booking summary per user
  let activityStatsMap = {};
  try {
    await Promise.all(
      userIds.map(async (userId) => {
        try {
          const response = await axios.get(
            `${process.env.BOOKING_SERVICE_URL}/api/bookings/summary/user/${userId}`
          );
          const totalBookings = response.data?.data?.totalBookings || 0;
          activityStatsMap[userId] = { totalCompletedBookings: totalBookings };
        } catch (err) {
          console.error(`❌ Error fetching booking summary for user ${userId}:`, err.message);
          activityStatsMap[userId] = { totalCompletedBookings: 0 };
        }
      })
    );
  } catch (err) {
    console.error("❌ Error fetching booking summaries:", err.message);
  }

  // 3️⃣ Fetch last activity from AuditLog for all users at once
  const lastActivities = await AuditLog.findAll({
    where: { userId: { [Op.in]: userIds } },
    attributes: ['userId', 'logged_at'],
    order: [['logged_at', 'DESC']],
  });

  // Build map: userId -> lastActivity string "YYYY-MM-DD hh:mm AM/PM"
  const lastActivityMap = {};
  lastActivities.forEach(log => {
    if (!lastActivityMap[log.userId]) {
      const loggedAt = new Date(log.logged_at);

      // Format date & time
      const datePart = loggedAt.toISOString().split('T')[0]; // YYYY-MM-DD
      const timePart = loggedAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

      lastActivityMap[log.userId] = `${datePart} ${timePart}`;
    }
  });

  // 4️⃣ Combine all data
  const users = usersWithRoles.map(user => {
    const plainUser = user.get({ plain: true });
    const stats = activityStatsMap[plainUser.id] || {};
    const lastActivity = lastActivityMap[plainUser.id] || null;

    return {
      id: plainUser.id,
      fullName: plainUser.fullName,
      email: plainUser.email,
      phoneNumber: plainUser.phoneNumber,
      bookingCount: stats.totalCompletedBookings || 0,
      dateRegistered: plainUser.createdAt,
      lastActivity, // single string
    };
  });

  const total = await User.count({ where: whereFilter });

  return {
    total,
    limit: limitNum,
    users
  };
};
//export agent bokkings 

export const getUserByIdService = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: [
      "id",
      "fullName",
      "email",
      "phoneNumber",
      "dateOfBirth",
      "gender",
      "nationality",
      "panNumber",
      "passportNumber",
     
      "kycPanDocument",
      "kycPassportDocument",
      "kycVisaDocument"
    ],
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const address = await UserAddress.findOne({
    where: { userId }, // <--- ensures it's only this user's address
    attributes: [
      
      "streetAddress", "city", "state", "pincode", "country"
    ],
  });

  // Structure the response
  return {
    id: user.id,
    personalDetails: {
      fullName: user.fullName,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      nationality: user.nationality,
      panNumber: user.panNumber,
      passportNumber: user.passportNumber,
      email: user.email,
      phoneNumber: user.phoneNumber,
       
    },
    deliveryAddress: {
      streetAddress: address?.streetAddress  ||  null,
      city: address?.city  ||  null ,
      state: address?.state ||  null,
      pincode: address?.pincode    ||  null,
      country: address?.country  ||  null,
     
    
    },
   
  };
};

/*
export const suspendUserService = async (userId, suspend = true) => {
    const user = await User.findByPk(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
  console.log("Before update:", user.statusFlag);
    // Update the first bit of statusFlag: 1 for suspend, 0 for active
    const newStatusFlag = `${suspend ? "1" : "0"}${user.statusFlag.slice(1)}`;
  console.log("New statusFlag:", newStatusFlag);
    user.statusFlag = newStatusFlag;
    await user.save();
  
    return {
      message: suspend ? "User suspended successfully" : "User unsuspended successfully",
      userId: user.id,
      statusFlag: user.statusFlag,
    };
}; */

//new suspend function to handle multiple flags
export const suspendUserService = async (userId, suspend = true) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  // suspend = true;
  console.log("Before update:", user.statusFlag);
  console.log("Suspend arg:", suspend);

  // Ensure statusFlag has a valid default if somehow empty
  let statusArray = (user.statusFlag || "0".repeat(32)).split("");

  // Update first bit: 1 = suspended, 0 = active
  statusArray[0] = suspend ? "1" : "0";
  user.statusFlag = statusArray.join("");

  // Save changes in DB
  await user.save({ fields: ["statusFlag"] }); // explicitly tell Sequelize which column to update
  await user.reload();

  console.log("After save:", user.statusFlag);

  return {
    message: user.statusFlag.startsWith("1")
      ? "User suspended successfully"
      : "User unsuspended successfully",
    userId: user.id,
    statusFlag: user.statusFlag,
  };
};


export const fetchUsers = async (userIds) => {
  const users = await User.findAll({
    where: { id: userIds },
    attributes: ['id', 'fullName', 'email', 'profileImage']
  });
  return users;
}




export const getUserDashboardCountsService = async (startDate, endDate) => {
  const where = {};

  if (startDate && endDate) {
    where.createdAt = {
      [Op.between]: [
        new Date(`${startDate}T00:00:00Z`),
        new Date(`${endDate}T23:59:59Z`)
      ]
    };
  }

  const roleJoin = {
    model: Role,
    as: "roles", // Ensure this alias matches your actual model association
    where: { name: "USER" },
    required: true
  };

  const [totalUsers, totalEventRequests] = await Promise.all([
    User.count({
      where,
      include: [roleJoin] // 🔄 Filter users based on joined roles
    }),

    Event.count({ where })
  ]);

  return {
    totalUsers,
    totalEventRequests
  };
};

export const getAllRatingsService = async (page = 1, limit = 10) => {
  const offset = (page - 1) * limit;

  const { count: totalRecords, rows: ratings } = await RatingModel.findAndCountAll({
    offset,
    limit,
    order: [['created_at', 'DESC']],
  });

  const totalPages = Math.ceil(totalRecords / limit);

  return {
    totalRecords,
    totalPages,
    currentPage: page,
    ratings,
  };
};


export const updateRatingStatusService = async (ratingId, status) => {
  const [updatedCount, updatedRows] = await RatingModel.update(
    { status },
    {
      where: { id: ratingId },
      returning: true,
    }
  );

  if (updatedCount === 0) return null;

  return updatedRows[0];
};

//Chnaging the Delivered_status of the Bookings 

export const markBookingDelivered = async (bookingId, token) => {
  try {
    const response = await axios.put(
      `${BOOKING_SERVICE_URL}/api/admin/bookings/${bookingId}/deliver`,
      {}, // optional body if needed
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data; 
  } catch (err) {
    throw new Error(err.response?.data?.message || "Failed to mark booking delivered");
  }
};
