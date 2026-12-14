const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");

// Verifies the Bearer token and attaches the user to req.user.
// Responds 401 for a missing/invalid/expired token and 403 for a blocked account.
const authMiddleware = asyncHandler(async (req, res, next) => {
  const header = req.headers?.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error("Not authorized, token expired, please login again");
  }

  const user = await User.findById(decoded?.id);
  if (!user) {
    res.status(401);
    throw new Error("Not authorized, user not found");
  }
  // Tokens issued before the last password change are no longer valid.
  if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    res.status(401);
    throw new Error("Not authorized, password was changed, please login again");
  }
  if (user.isBlocked) {
    res.status(403);
    throw new Error("This account has been blocked");
  }

  req.user = user;
  next();
});

// Must run after authMiddleware.
const isAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    res.status(403);
    return next(new Error("Admin access required"));
  }
  next();
};

module.exports = { authMiddleware, isAdmin };
