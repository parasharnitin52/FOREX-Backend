// src/middlewares/auth.middleware.js
import jwt from "jsonwebtoken";
import { User, Role } from "../db/index.js";
import { ApiError } from "../utils/apierror.js";
import { ApiResponse } from "../utils/apiresponse.js";
import { getRedisClient } from "../redis/redisclient.js";

// export async function verifyJWT(req, res, next) {
//   try {

//     const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;

//     // 1) Extract token from Authorization header or cookie
//     let token = null;
//     const authHeader = req.headers.authorization;
//     if (authHeader && authHeader.startsWith("Bearer ")) {
//       token = authHeader.slice(7);
//     } else if (req.cookies && req.cookies.accessToken) {
//       token = req.cookies.accessToken;
//     }

//     if (!token) {
//       throw new ApiError(401, "No access token provided");
//     }

//     // 2) Verify token using the shared secret
//     const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

//     if (!payload || payload.service !== "USER_SERVICE") {
//       throw new ApiError(401, "Invalid token source");
//     }
//     console.log("User ID:", payload.sub);
//     console.log("Role:", payload.role);

//     // 3) Load the user and their roles from the database
//     const user = await User.findByPk(payload.sub);
//     if (!user) {
//       throw new ApiError(401, "User not found");
//     }

//     // 4) Attach minimal user info to the request
//     req.userId = user.id;
//     req.role = payload.role;
//     next();

//   } catch (err) {
//     next(err);
//   }
// }


export async function verifyJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "No access token provided");
    }

    const token = authHeader.split(" ")[1];
     
     // 🔴 Step 1: Check Redis blacklist
    const redisClient =await getRedisClient();
    if (redisClient) {
      const isBlacklisted = await redisClient.get(`bl_${token}`);
      if (isBlacklisted) {
        throw new ApiError(401, "You are Logged OUT. Please login again.");
      }
    }










    // Verify token
    let payload;
    try {
      payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        throw new ApiError(401, "Access token expired");
      }
      throw new ApiError(401, "Invalid token");
    }

    // Optional: enforce role if needed
    if (!payload.sub) {
      throw new ApiError(401, "Invalid token payload");
    }

    // Fetch user from DB to ensure token is valid and user exists
    const user = await User.findByPk(payload.sub);
    if (!user) {
      throw new ApiError(401, "User not found");
    }

    // Attach minimal info to request
    req.userId = user.id;
    req.role = payload.role || user.role || "User"; // fallback to DB role
    next();
  } catch (err) {
    return res.status(200).json({
      success: false,
      message: err.message || "Unauthorized",
      statusCode: err.statusCode || 401,
      errors: [],
      data: null
    });
  }
}





// export const verifyAdminToken = async (req, res, next) => {
//   try {
//     const authHeader = req.headers.authorization;

//     if (!authHeader || !authHeader.startsWith("Bearer ")) {
//       throw new ApiError(401, "No access token provided");
//     }

//     const token = authHeader.split(" ")[1];

//     let payload;
//     try {
//       payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
//     } catch (err) {
//       throw new ApiError(401, "Invalid or expired token");
//     }

//     // Use 'sub' instead of 'id'
//     const user = await User.findByPk(payload.sub);

//     if (!user) {
//       throw new ApiError(401, "User not found");
//     }

//     if (user.role !== "ADMIN") {
//       throw new ApiError(403, "Access denied. Admins only.");
//     }

//     req.userId = user.id;
//     req.role = user.role;
//     next();
//   } catch (error) {
//     next(error);
//   }
// };

export const authenticate = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    req.user = decoded; // { id, email, role }
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export const checkSuspendedUser = async (req, res, next) => {
  try {
    let userId = '';

    if (req.query.userId) {
      userId = req.query.userId;

    } else {
      userId = req.userId;
    }

    if (!userId) {
      return next(new ApiError(401, "Unauthorized: Missing user ID"));
    }

    const user = await User.findByPk(userId, {
      attributes: ['id', 'statusFlag']
    });

    if (!user) {
      return next(new ApiError(401, "Unauthorized: User not found"));
    }

    // Assuming first bit in statusFlag (e.g., '1xxxx') indicates suspension
    const isSuspended = user.statusFlag?.charAt(0) === "1";

    if (isSuspended) {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact support."
      });
    }
    if (req.query.userId) {
      return res.status(200).json(
        new ApiResponse(
          200,
          true,
          "User authorized."
        )
      );
    }

    next();
  } catch (error) {
    console.error("Suspension check error:", error);
    return next(new ApiError(500, "Internal Server Error during user status check"));
  }
};






export const verifyAdmin = (req, _, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    //console.log("🟡 Authorization Header:", req.header("Authorization"));
    //console.log("🟡 Extracted Token:", token);

    if (!token) {
      throw new ApiError(401, "Unauthorized request. No token provided.");
    }

    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    //console.log("🟢 Decoded Token:", decodedToken);

    if (!decodedToken.role || decodedToken.role.toUpperCase() !== "ADMIN") {
      throw new ApiError(403, "Access denied. Only admins are allowed to perform this action.");
    }

    req.userId = decodedToken.id || decodedToken.sub;
    req.role = decodedToken.role;
    next();
  } catch (error) {
    console.error("❌ verifyAdmin Error:", error.message);
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Access token expired");
    }
    throw new ApiError(401, error?.message || "Invalid access token");
  }
};


export async function verifyVendorJWT(req, res, next) {

  try {
    const VENDOR_ACCESS_TOKEN_SECRET = process.env.VENDOR_ACCESS_TOKEN_SECRET;

    let token = null;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.slice(7);
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }
    if (!token) {
      throw new ApiError(401, "No access token provided");
    }

    let payload;

    try {
      payload = jwt.verify(token, VENDOR_ACCESS_TOKEN_SECRET);
    } catch (err) {
      throw new ApiError(401, "Invalid or expired access token");
    }

    req.vendor_id = payload.sub;
    req.role = payload.role;

    next();

  } catch (err) {
    next(err);
  }
}

export async function verifyVendorOrUser(req, res, next) {
  const VENDOR_ACCESS_TOKEN_SECRET = process.env.VENDOR_ACCESS_TOKEN_SECRET;
  const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;

  let token = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return res.status(401).json({ message: "No access token provided" });
  }

  let payload;



  // Try verifying as user token
  try {
    payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
    req.userId = payload.sub;
    req.role = payload.role || "user";
    return next();
  } catch (userErr) {
    // Try verifying as vendor token
    try {
      payload = jwt.verify(token, VENDOR_ACCESS_TOKEN_SECRET);
      req.vendor_id = payload.sub;
      req.role = payload.role || "vendor";
      return next();
    } catch (vendorErr) {
      return res.status(401).json({ message: "Invalid or expired access token" });
    }
  }
}



export function requireRole(requiredRole) {
  return (req, res, next) => {
    if (!req.user || !req.role.includes(requiredRole)) {
      return next(new ApiError(403, `Requires '${requiredRole}' role`));
    }
    next();
  };
}


export const authMiddleware = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.userId = decoded.id;       // ✅ required for audit logs
    req.user = {
      fullName: decoded.fullName,
      role: decoded.role
    };

    next();
  } catch (err) {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

export { verifyJWT as verifyToken };
