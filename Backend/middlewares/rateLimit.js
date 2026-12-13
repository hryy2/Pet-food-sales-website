const rateLimit = require("express-rate-limit");

// Limits brute-force attempts on login and password-reset endpoints.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { message: "Too many attempts, please try again later" },
});

module.exports = { authLimiter };
