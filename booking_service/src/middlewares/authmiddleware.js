// import jwt from "jsonwebtoken";

// export const verifyAgentToken = (req, res, next) => {
//   const authHeader = req.headers.authorization;
//   if (!authHeader || !authHeader.startsWith("Bearer ")) {
//     return res.status(401).json({
//       statusCode: 401,
//       data: {
//         statusCode: 401,
//         data: {},
//         message: "Authorization token missing or invalid",
//         success: false
//       },
//       message: "Authorization token missing or invalid"
//     });
//   }

//   const token = authHeader.split(" ")[1];
//   try {
//     const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
//     console.log("Decoded JWT:", decoded); // <-- log JWT payload
//     req.agent = decoded;
//     next();
//   } catch (error) {
//     console.error("JWT Error:", error); // <-- log error
//     return res.status(403).json({
//       statusCode: 403,
//       data: {
//         statusCode: 403,
//         data: {},
//         message: "Invalid or expired token",
//         success: false
//       },
//       message: "Invalid or expired token"
//     });
//   }
// };
import jwt from "jsonwebtoken";
//import Agent from "../models/agentModel.js"; // If you plan to fetch Agent details
import dotenv from "dotenv";

dotenv.config();

export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized: No token provided" });
    }

    const token = authHeader.split(" ")[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
      return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
    }


    // req.userId = payload.sub;
    // req.role = payload.role?.toUpperCase();

    // // ✅ Allow both AGENT and USER
    // if (!["AGENT", "USER"].includes(req.role)) {
    //   return res.status(403).json({ message: "Access denied: Users or Agents only" });
    // }

    req.user = payload;       // full JWT payload
    req.userId = payload.sub; // always store sub

    if (payload.role === "AGENT"||payload.role==="USER") {
      req.agentId = payload.sub;  // explicitly set agentId
    }

    next();
  } catch (error) {
    //console.error("Auth Middleware Error:", error);
    return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
  }
};

export const verifyAgentAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized: No token provided" });
    }

    const token = authHeader.split(" ")[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
      return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
    }

    req.user = payload;
    req.userId = payload.sub;

    if (payload.role === "AGENT" || payload.role === "ADMIN") {
      // allow both agent and admin
      if (payload.role === "AGENT") req.agentId = payload.sub;
      next();
    } else {
      return res.status(403).json({ message: "Access denied: Agents or Admins only" });
    }
  } catch (error) {
    return res.status(401).json({ message: "Unauthorized: Invalid token" });
  }
};

// ✅ Middleware: User or Admin
export const verifyUserAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized: No token provided" });
    }

    const token = authHeader.split(" ")[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
      return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
    }

    req.user = payload;
    req.userId = payload.sub;

    if (payload.role === "USER" || payload.role === "ADMIN") {
      // allow both user and admin
      next();
    } else {
      return res.status(403).json({ message: "Access denied: Users or Admins only" });
    }
  } catch (error) {
    return res.status(401).json({ message: "Unauthorized: Invalid token" });
  }
};

export const verifyAdmin = (req, res, next) => {
  if (!req.user || req.user.role?.toUpperCase() !== "ADMIN") {
    return res.status(403).json({ message: "Access denied. Admins only." });
  }
  next();
};


// ✅ Check if role exists and is AGENT
//     if (!payload.role || payload.role.toUpperCase() !== "AGENT") {
//       return res.status(403).json({ message: "Access denied: Agents only" });
//     }

//     // ✅ Attach decoded info
//     req.userId = payload.sub; // userService sends 'sub' in token
//     req.role = payload.role;

//     // ✅ Optional: Fetch agent details if needed (not mandatory for now)
//     // const agent = await Agent.findByPk(payload.sub);
//     // if (!agent) return res.status(403).json({ message: "Agent not found" });

//     // ✅ Additional check for `req.agent` role (future-proof if agent object is attached elsewhere)
//     // if (req.agent && req.agent.role.toUpperCase() !== "AGENT") {
//     //   return res.status(403).json({ message: "Access denied" });
//     // }

//     next();
//   } catch (error) {
//     console.error("Auth Middleware Error:", error);
//     return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
//   }
// };
