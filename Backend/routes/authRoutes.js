const express = require("express");
const {
  createUser,
  loginUserCtrl,
  updatePassword,
  forgotPasswordToken,
  verifyOtp,
  resetPassword,
} = require("../controller/authCtrl");
const {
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
} = require("../controller/userCtrl");
const { addToCart, getUserCart, removeFromCart } = require("../controller/cartCtrl");
const {
  createOrder,
  getOrder,
  updateOrderStatus,
  getAllOrder,
  getOrderByUserId,
  getOrderByOrderId,
} = require("../controller/orderCtrl");
const { authMiddleware, isAdmin } = require("../middlewares/authMiddleware");
const { authLimiter } = require("../middlewares/rateLimit");

const router = express.Router();

// Public
router.post("/register", authLimiter, createUser);
router.post("/login", authLimiter, loginUserCtrl);
router.post("/forgot-password-token", authLimiter, forgotPasswordToken);
router.post("/verify-otp", authLimiter, verifyOtp);
router.put("/reset-password", authLimiter, resetPassword);

// Signed-in user
router.put("/password", authMiddleware, updatePassword);
router.get("/userdetail", authMiddleware, getaUserDetail);
router.put("/edit-user", authMiddleware, updateaUser);
router.get("/wishlist", authMiddleware, getWishlist);
router.post("/save-address", authMiddleware, saveAddress);
router.delete("/delete-address/:id", authMiddleware, deleteAddress);
router.get("/cart", authMiddleware, getUserCart);
router.post("/add-to-cart", authMiddleware, addToCart);
router.delete("/remove-from-cart/:id", authMiddleware, removeFromCart);
router.post("/cart/create-order", authMiddleware, createOrder);
router.get("/get-order", authMiddleware, getOrder);
// Owner or admin (checked in the controller)
router.get("/getorderbyuser/:id", authMiddleware, getOrderByUserId);
router.get("/getorderbyorderid/:id", authMiddleware, getOrderByOrderId);

// Admin
router.get("/all-users", authMiddleware, isAdmin, getallUser);
router.get("/get-all-order", authMiddleware, isAdmin, getAllOrder);
router.put("/order/update-order/:id", authMiddleware, isAdmin, updateOrderStatus);
router.put("/block-user/:id", authMiddleware, isAdmin, blockUser);
router.put("/unblock-user/:id", authMiddleware, isAdmin, unblockUser);

// Keep the parameterised routes last so they don't shadow the ones above.
router.get("/:id", authMiddleware, getaUser); // self or admin
router.delete("/:id", authMiddleware, isAdmin, deleteaUser);

module.exports = router;
