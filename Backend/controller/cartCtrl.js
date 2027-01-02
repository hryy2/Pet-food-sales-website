const asyncHandler = require("express-async-handler");
const Cart = require("../models/cartModel");
const Product = require("../models/productModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const httpError = require("../utils/httpError");
const { roundMoney, discountedUnitPrice } = require("../utils/pricing");

// Adds `quantity` (may be negative to decrease) of a product variant to the cart.
// Prices are never accepted from the client; they are read from the product.
const addToCart = asyncHandler(async (req, res) => {
  const { productId, color, size } = req.body || {};
  const quantity = Number(req.body?.quantity);
  validateMongoDbId(productId);
  if (!Number.isInteger(quantity) || quantity === 0) {
    throw httpError(400, "quantity must be a non-zero integer");
  }
  if (typeof size !== "string" || size.trim() === "") {
    throw httpError(400, "size is required");
  }
  if (color !== undefined && typeof color !== "string") {
    throw httpError(400, "color must be a string");
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw httpError(404, "Product not found");
  }

  const userId = req.user._id;
  let cart = await Cart.findOne({ userId });

  const line = cart?.products.find(
    (item) => item.productId?.toString() === productId && item.color === color && item.size === size
  );
  const newQuantity = (line ? line.quantity : 0) + quantity;
  if (newQuantity < 1) {
    throw httpError(400, "Quantity must be at least 1; remove the item instead");
  }
  // Lowering the quantity is always allowed, even if stock has since dropped below it.
  if (quantity > 0 && newQuantity > product.quantity) {
    throw httpError(400, "Not enough stock for this product");
  }

  if (line) {
    line.quantity = newQuantity;
    await cart.save();
  } else {
    // One atomic step that also creates the cart if needed, so two first adds
    // at the same moment share one cart and neither is lost.
    cart = await Cart.findOneAndUpdate(
      { userId },
      { $push: { products: { $each: [{ productId, color, size, quantity: newQuantity }], $position: 0 } } },
      { upsert: true, new: true }
    );
  }
  res.json(cart);
});

const getUserCart = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const cart = await Cart.findOne({ userId }).populate("products.productId");
  if (!cart) {
    return res.json({ userId, products: [], totalPrice: 0 });
  }

  // Lines whose product has since been deleted are dropped from the response.
  const products = cart.toObject().products.filter((item) => item.productId);
  const totalPrice = roundMoney(
    products.reduce((sum, item) => sum + discountedUnitPrice(item.productId) * item.quantity, 0)
  );

  res.json({ ...cart.toObject(), products, totalPrice });
});

// :id is the cart line _id (what the Cart page sends).
const removeFromCart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    return res.status(404).json({ error: "Cart not found" });
  }
  const index = cart.products.findIndex((item) => item._id.toString() === id);
  if (index === -1) {
    return res.status(404).json({ error: "Product not found in cart" });
  }
  cart.products.splice(index, 1);
  await cart.save();
  res.json(cart);
});

module.exports = { addToCart, getUserCart, removeFromCart };
