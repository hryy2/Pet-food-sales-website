const express = require("express");
const {
  createProduct,
  getAllProduct,
  updateProduct,
  deleteProduct,
  addToWishList,
  rating,
  uploadImages,
  deleteImages,
  getProductById,
  searchProducts,
} = require("../controller/productCtrl");
const { authMiddleware, isAdmin } = require("../middlewares/authMiddleware");
const { uploadPhoto, productImgResize } = require("../middlewares/uploadImages");

const router = express.Router();

// Public
router.get("/", getAllProduct);
router.get("/search", searchProducts);
router.get("/id/:id", getProductById);

// Signed-in user
router.put("/wishlist", authMiddleware, addToWishList);
router.put("/rating", authMiddleware, rating);

// Admin
router.post("/upload", authMiddleware, isAdmin, uploadPhoto.array("images", 5), productImgResize, uploadImages);
router.delete("/deleteImages/:id", authMiddleware, isAdmin, deleteImages);
router.post("/", authMiddleware, isAdmin, createProduct);
router.put("/:id", authMiddleware, isAdmin, updateProduct);
router.delete("/:id", authMiddleware, isAdmin, deleteProduct);

module.exports = router;
