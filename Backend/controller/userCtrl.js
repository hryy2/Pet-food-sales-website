const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const User = require("../models/userModel");
const Cart = require("../models/cartModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const pick = require("../utils/pick");
const httpError = require("../utils/httpError");
const isSelfOrAdmin = require("../utils/isSelfOrAdmin");

// Fields a user may change on their own profile. role, isBlocked, password,
// cart, wishlist, address and reset-token fields are deliberately excluded.
const PROFILE_FIELDS = ["firstName", "lastName", "email", "mobile", "dateOfBirth", "gender"];
// The fields the address form asks for; an order cannot be delivered without them.
const REQUIRED_ADDRESS_FIELDS = ["name", "mobile", "address", "locality", "city", "state", "pincode"];
const ADDRESS_FIELDS = [...REQUIRED_ADDRESS_FIELDS, "alternateMobile", "landmark"];

// Admin only.
const getallUser = asyncHandler(async (req, res) => {
  const users = await User.find();
  res.json(users);
});

const getaUserDetail = asyncHandler(async (req, res) => {
  const userDetail = await User.findById(req.user._id);
  res.json(userDetail);
});

// The user themself or an admin.
const getaUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  if (!isSelfOrAdmin(req, id)) {
    throw httpError(403, "You can only view your own account");
  }
  const user = await User.findById(id);
  if (!user) {
    throw httpError(404, "User not found");
  }
  res.json(user);
});

// Admin only.
const deleteaUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const deleteUser = await User.findByIdAndDelete(id);
  if (!deleteUser) {
    throw httpError(404, "User not found");
  }
  await Cart.deleteMany({ userId: deleteUser._id });
  res.json({ deleteUser });
});

const updateaUser = asyncHandler(async (req, res) => {
  const update = pick(req.body, PROFILE_FIELDS);
  for (const field of ["firstName", "lastName", "email", "mobile"]) {
    if (field in update && (typeof update[field] !== "string" || update[field].trim() === "")) {
      throw httpError(400, `${field} cannot be empty`);
    }
  }
  const updateUser = await User.findByIdAndUpdate(req.user._id, update, {
    new: true,
    runValidators: true,
  });
  res.json(updateUser);
});

const setBlocked = (isBlocked) =>
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    validateMongoDbId(id);
    const user = await User.findByIdAndUpdate(id, { isBlocked }, { new: true });
    if (!user) {
      throw httpError(404, "User not found");
    }
    res.json({ message: isBlocked ? "User Blocked" : "User Unblocked" });
  });

// Admin only.
const blockUser = setBlocked(true);
const unblockUser = setBlocked(false);

const getWishlist = asyncHandler(async (req, res) => {
  const findUser = await User.findById(req.user._id).populate("wishlist");
  res.json(findUser);
});

const saveAddress = asyncHandler(async (req, res) => {
  const address = pick(req.body, ADDRESS_FIELDS);
  for (const field of REQUIRED_ADDRESS_FIELDS) {
    if (typeof address[field] !== "string" || address[field].trim() === "") {
      throw httpError(400, `${field} is required`);
    }
  }
  const newAddress = { _id: new mongoose.Types.ObjectId(), ...address };
  const updateUser = await User.findByIdAndUpdate(
    req.user._id,
    { $push: { address: { $each: [newAddress], $position: 0 } } },
    { new: true }
  );
  res.json(updateUser);
});

const deleteAddress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(req.user._id);
  const addressIndex = user.address.findIndex((address) => address?._id?.toString() === id);
  if (addressIndex === -1) {
    return res.status(404).json({ message: "Address not found" });
  }
  user.address.splice(addressIndex, 1);
  user.markModified("address");
  await user.save();
  res.json({ message: "Address deleted successfully" });
});

module.exports = {
  getallUser,
  getaUserDetail,
  getaUser,
  deleteaUser,
  updateaUser,
  blockUser,
  unblockUser,
  getWishlist,
  saveAddress,
  deleteAddress,
};
