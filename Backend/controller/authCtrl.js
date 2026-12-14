const crypto = require("crypto");
const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");
const { generateToken } = require("../config/jwtToken");
const sendEmail = require("./emailCtrl");
const pick = require("../utils/pick");
const httpError = require("../utils/httpError");

const MIN_PASSWORD_LENGTH = 8;
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RESET_REQUEST_MESSAGE =
  "If an account exists for this email, a one-time code has been sent.";

const normalizeEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");

const assertPassword = (password) => {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
};

const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");

const createUser = asyncHandler(async (req, res) => {
  const data = pick(req.body, ["firstName", "lastName", "email", "mobile", "password"]);
  for (const field of ["firstName", "lastName", "email", "mobile", "password"]) {
    if (typeof data[field] !== "string" || data[field].trim() === "") {
      throw httpError(400, `${field} is required`);
    }
  }
  assertPassword(data.password);
  data.email = normalizeEmail(data.email);

  const existingUser = await User.findOne({ $or: [{ email: data.email }, { mobile: data.mobile }] });
  if (existingUser) {
    throw httpError(409, "User already exists");
  }

  // role, isBlocked etc. are never taken from the request body.
  const newUser = await User.create({ ...data, isVerified: true });

  res.status(201).json({
    message: "User registered successfully",
    user: {
      _id: newUser._id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
    },
  });
});

const loginUserCtrl = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const { password } = req.body || {};

  const findUser = email ? await User.findOne({ email }).select("+password") : null;
  if (!findUser || !(await findUser.isPasswordMatched(password))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  if (findUser.isBlocked) {
    return res.status(403).json({ error: "This account has been blocked" });
  }

  res.json({
    _id: findUser._id,
    firstName: findUser.firstName,
    lastName: findUser.lastName,
    email: findUser.email,
    mobile: findUser.mobile,
    token: generateToken(findUser._id),
  });
});

const updatePassword = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { currentPassword, newPassword } = req.body || {};
  const user = await User.findById(_id).select("+password");
  if (!(await user.isPasswordMatched(currentPassword))) {
    return res.status(401).json({ message: "Incorrect current password" });
  }
  assertPassword(newPassword);
  user.password = newPassword;
  await user.save();
  res.json({ message: "Your password has been changed successfully" });
});

const forgotPasswordToken = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!email) {
    throw httpError(400, "email is required");
  }

  const user = await User.findOne({ email });
  // Same response whether or not the account exists, to avoid user enumeration.
  if (user && !user.isBlocked) {
    const otp = crypto.randomInt(100000, 1000000).toString();
    user.passwordResetToken = hashOtp(otp);
    user.passwordResetExpires = new Date(Date.now() + OTP_TTL_MS);
    user.passwordResetAttempts = 0;
    await user.save();

    const html = `
    <img src="https://res.cloudinary.com/dytlgwywf/image/upload/v1712242872/fzwn8ubzt8ydxvnfj2cj.jpg" width="400" alt="secure" />
    <div style="font-size:22px">
      <b>Hey,</b>
      <b>Here's your one-time code to reset your Lovepet password: ${otp}</b>
      <p>It expires in 10 minutes. If you did not request it, you can ignore this email.</p>
    </div>`;
    sendEmail({
      to: user.email,
      text: `Your Lovepet password reset code is ${otp}. It expires in 10 minutes.`,
      subject: "Your OTP for Forgot Password",
      htm: html,
    });
  }

  res.json({ message: RESET_REQUEST_MESSAGE });
});

const OTP_FIELDS = "+passwordResetToken +passwordResetExpires +passwordResetAttempts";

const clearOtp = (userId) =>
  User.updateOne(
    { _id: userId },
    { $unset: { passwordResetToken: 1, passwordResetExpires: 1 }, $set: { passwordResetAttempts: 0 } }
  );

// Checks an OTP against the stored hash. The attempt counter is incremented
// atomically *before* comparing, so parallel guesses cannot exceed
// MAX_OTP_ATTEMPTS; once the limit is reached the code is invalidated.
const checkOtp = async (email, otp) => {
  const invalid = () => httpError(400, "Invalid or expired OTP");
  if (!email || otp === undefined || otp === null || String(otp).trim() === "") {
    throw invalid();
  }

  const user = await User.findOneAndUpdate(
    {
      email,
      passwordResetToken: { $exists: true },
      passwordResetExpires: { $gt: new Date() },
      passwordResetAttempts: { $lt: MAX_OTP_ATTEMPTS },
    },
    { $inc: { passwordResetAttempts: 1 } },
    { new: true }
  ).select(OTP_FIELDS);
  if (!user) {
    throw invalid();
  }

  // The OTP may arrive as a number or a string; compare the hash of its string form.
  const expected = Buffer.from(user.passwordResetToken, "hex");
  const actual = Buffer.from(hashOtp(String(otp).trim()), "hex");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    if (user.passwordResetAttempts >= MAX_OTP_ATTEMPTS) {
      await clearOtp(user._id);
    }
    throw invalid();
  }
  return user;
};

// Lets the UI confirm the code before asking for a new password.
// Does not consume the code; reset-password checks it again.
const verifyOtp = asyncHandler(async (req, res) => {
  const user = await checkOtp(normalizeEmail(req.body?.email), req.body?.otp);
  // A correct code does not use up an attempt.
  await User.updateOne({ _id: user._id }, { $inc: { passwordResetAttempts: -1 } });
  res.json({ message: "OTP verified. You can now reset your password." });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { password, otp } = req.body || {};
  assertPassword(password);
  const user = await checkOtp(normalizeEmail(req.body?.email), otp);

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.passwordResetAttempts = 0;
  await user.save();

  res.json({ message: "Password reset successful." });
});

module.exports = {
  createUser,
  loginUserCtrl,
  updatePassword,
  forgotPasswordToken,
  verifyOtp,
  resetPassword,
  MAX_OTP_ATTEMPTS,
};
