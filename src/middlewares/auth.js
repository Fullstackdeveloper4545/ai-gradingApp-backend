const User = require("../models/User");
const { verifyAccessToken } = require("../utils/token");

const extractBearer = (authorizationHeader = "") => {
  if (!authorizationHeader.startsWith("Bearer ")) {
    return null;
  }
  return authorizationHeader.slice("Bearer ".length).trim();
};

const requireAuth = async (req, res, next) => {
  try {
    const token = extractBearer(req.headers.authorization);
    if (!token) {
      return res.status(401).json({ success: false, message: "Authorization token missing" });
    }

    const payload = verifyAccessToken(token);
    req.auth = {
      id: String(payload.sub || ""),
      email: payload.email,
      role: payload.role
    };

    if (req.auth.role === "user" && req.auth.id) {
      const user = await User.findById(req.auth.id);
      if (!user) {
        return res.status(401).json({ success: false, message: "User session is invalid" });
      }
      if (user.isBanned) {
        return res.status(403).json({ success: false, message: "User account is banned" });
      }
      req.user = user;
    }

    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.auth || req.auth.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin access is required" });
  }
  return next();
};

module.exports = {
  requireAuth,
  requireAdmin
};
