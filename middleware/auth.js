const jwt = require("jsonwebtoken");
const User = require("../models/User");

const auth = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    // 1. Try to get token from Header (Standard API calls)
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } 
    // 2. Fallback: Get token from Query String (For PDF/File downloads)
    else if (req.query.token) {
      token = req.query.token;
    }

    if (!token || token === "undefined" || token === "null" || token.trim() === "") {
      return res.status(401).json({
        success: false,
        message: "Access Denied. No token provided.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    
    if (!user) {
      return res.status(401).json({ success: false, message: "User no longer exists." });
    }
    
    if (user.status === "inactive") {
      return res.status(403).json({ success: false, message: "Your account has been deactivated." });
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth Middleware Error:", error.message);
    return res.status(401).json({ success: false, message: "Invalid or expired token." });
  }
};

module.exports = auth;