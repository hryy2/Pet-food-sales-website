const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");
const { generateToken } = require("../config/jwtToken");
const validateMongoDbId = require("../utils/validateMongoDbId");
const sendEmail = require("./emailCtrl");

const createUser = asyncHandler(async (req, res) => {
  const { email } = req.body;

  // 检查用户是否已存在
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("User already exists");
  }

  try {
    // 创建新用户，并直接标记为已验证
    const newUser = await User.create({
      ...req.body,
      isVerified: true,
    });

    res.json({
      message: "User registered successfully",
      user: {
        _id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
      },
    });
  } catch (error) {
    throw new Error(error);
  }
});

//user login
const loginUserCtrl = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const findUser = await User.findOne({ email });

  if (!findUser) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  // 只有 isVerified 的普通用户可以登录
  // if (findUser.role !== "user" || !findUser.isVerified) {
  //   return res.status(403).json({ error: "Not authorized" });
  // }

  const isPasswordCorrect = await findUser.isPasswordMatched(password);

  if (!isPasswordCorrect) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  // 登录成功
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
  const { _id } = req.user._id;
  const { currentPassword, newPassword } = req.body;
  validateMongoDbId(_id);
  const user = await User.findById(_id);
  const isCurrentPasswordValid = await user.isPasswordMatched(currentPassword);
  if (!isCurrentPasswordValid) {
    return res.status(401).json({ message: "Incorrect current password" });
  }
  user.password = newPassword;
  const updatedPassword = await user.save();
  res.json({ message: "Your password has been changed successfully" });
});

const forgotPasswordToken = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("user not found with this email");
  }
  try {
    const generateOTP = () => {
      return Math.floor(100000 + Math.random() * 900000);  
    };
    const otp = generateOTP();
    user.passwordResetToken = otp;
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000;
    await user.save();
    const resetURL =
    `
    <img  src="https://res.cloudinary.com/dytlgwywf/image/upload/v1712242872/fzwn8ubzt8ydxvnfj2cj.jpg" width="400" alt="secure" />
    <div style="font-size:22px" > 
    <b>Hey,</b>
    <b> Here's your OTP to log into your Lovepet account.${otp}</b>
    </div>
    `
    const data = {
      to: email,
      text: "Hey User",
      subject: "Your OTP for Forgot Password",
      htm: resetURL,
    };
    sendEmail(data);
    res.json({"message":"sent"});
  } catch (error) {
    throw new Error(error);
  }
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, password, otp } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("User not found with this email");
  }
  if (otp !== user.passwordResetToken) {
    throw new Error("Invalid OTP");
  }
  if (user.passwordResetExpires < Date.now()) {
    throw new Error("OTP has expired");
  }
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({ message: "Password reset successful." });
});

module.exports = { createUser, loginUserCtrl, updatePassword, forgotPasswordToken, resetPassword };
