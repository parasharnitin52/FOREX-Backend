// forex-service/src/middlewares/auth.middleware.js
import jwt from "jsonwebtoken";

/**
 * ⭐ ONE MIDDLEWARE TO RULE THEM ALL ⭐
 * Just add this to any route and it will:
 * 1. Extract the token
 * 2. Verify it's valid
 * 3. Check if user is ADMIN
 * 4. Attach userId and role to req
 */
export const verifyAdmin = async (req, res, next) => {
  try {
    // Step 1: Extract token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No access token provided. Please login.",
        statusCode: 401
      });
    }

    const token = authHeader.split(" ")[1];

    // Step 2: Verify the token
    let decodedToken;
    try {
      decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Access token expired. Please login again.",
          statusCode: 401
        });
      }
      return res.status(401).json({
        success: false,
        message: "Invalid access token.",
        statusCode: 401
      });
    }

    // Step 3: Validate token has required fields
    if (!decodedToken.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload.",
        statusCode: 401
      });
    }

    // Step 4: Check if user is ADMIN
    if (!decodedToken.role || decodedToken.role.toUpperCase() !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only admins are allowed to perform this action.",
        statusCode: 403
      });
    }

    // Step 5: Attach user info to request for use in controllers
    req.userId = decodedToken.sub;
    req.role = decodedToken.role;

    console.log(`✅ Admin verified: User ID ${req.userId}`);
    
    // All checks passed - proceed to the route handler
    next();

  } catch (error) {
    console.error("❌ verifyAdmin Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error during authentication.",
      statusCode: 500
    });
  }
};

// Optional: If you want a regular user auth (not admin-only)
export const verifyJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No access token provided",
        statusCode: 401
      });
    }

    const token = authHeader.split(" ")[1];

    let payload;
    try {
      payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          message: "Access token expired",
          statusCode: 401
        });
      }
      return res.status(401).json({
        success: false,
        message: "Invalid token",
        statusCode: 401
      });
    }

    if (!payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload",
        statusCode: 401
      });
    }

    req.userId = payload.sub;
    req.role = payload.role || "User";
    
    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error during authentication",
      statusCode: 500
    });
  }
};