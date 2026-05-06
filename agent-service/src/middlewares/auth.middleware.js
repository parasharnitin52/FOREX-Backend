import jwt from "jsonwebtoken";
import Agent from "../models/agent.model.js";
import dotenv from "dotenv";

dotenv.config();

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    //console.log("Auth middleware reached");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized: No token provided" });
    }

    const token = authHeader.split(" ")[1];
    let payload;
    try {
      payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
      //console.log("Decoded payload:", payload);
    } catch (err) {
      return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
    }

    const role = payload.role?.toLowerCase();

    if (!role || (role !== "agent" && role !== "admin")) {
      return res.status(403).json({ message: "Access denied" });
    }



    req.userId = payload.sub || payload.id; // userService sends 'sub' in token

    req.role = payload.role;
    req.fullName = payload.fullName;
    next();
  } catch (error) {
    //console.error("Auth Middleware Error:", error);//////
    return res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
  }
};
export const authorizeRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.role || !allowedRoles.includes(req.role.toLowerCase())) {
      return res.status(403).json({
        statusCode: 403,
        message: "Forbidden: You do not have access",
        success: false
      });
    }
    next();
  };
};

