const asyncHandler = require("express-async-handler");
const uniqid = require("uniqid");
const User = require("../models/userModel");
const Cart = require("../models/cartModel");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const httpError = require("../utils/httpError");
const isSelfOrAdmin = require("../utils/isSelfOrAdmin");
const { roundMoney, discountedUnitPrice } = require("../utils/pricing");

const ORDER_BY_FIELDS = "firstName lastName email mobile";

// Atomically reserves stock: each decrement only applies if enough stock is
// left. If any item fails, the decrements already applied are rolled back.
const reserveStock = async (quantities) => {
  const applied = [];
  for (const [productId, count] of quantities) {
    const result = await Product.updateOne(
      { _id: productId, quantity: { $gte: count } },
      { $inc: { quantity: -count, sold: count } }
    );
    if (result.modifiedCount !== 1) {
      await releaseStock(applied);
      throw httpError(400, "Some items in your cart are out of stock");
    }
    applied.push([productId, count]);
  }
  return applied;
};

const releaseStock = async (quantities) => {
  if (quantities.length === 0) return;
  await Product.bulkWrite(
    quantities.map(([productId, count]) => ({
      updateOne: {
        filter: { _id: productId },
        update: { $inc: { quantity: count, sold: -count } },
      },
    }))
  );
};

// Creates a cash-on-delivery order from the user's cart. The amount is
// computed from current product prices and discounts in the database;
// any price sent by the client is ignored.
const createOrder = asyncHandler(async (req, res) => {
  const { COD, address } = req.body || {};
  if (!COD || COD === "false") {
    throw httpError(400, "Only cash on delivery orders are supported");
  }

  const user = await User.findById(req.user._id);
  const addressId = typeof address === "object" && address ? address._id : address;
  const deliveryAddress = user.address.find((item) => item?._id?.toString() === String(addressId));
  if (!deliveryAddress) {
    throw httpError(400, "Please select one of your saved delivery addresses");
  }

  const userCart = await Cart.findOne({ userId: user._id }).populate("products.productId");
  const lines = (userCart?.products || []).filter((item) => item.productId);
  if (lines.length === 0) {
    throw httpError(400, "Your cart is empty");
  }

  const quantities = new Map();
  for (const item of lines) {
    const key = item.productId._id.toString();
    quantities.set(key, (quantities.get(key) || 0) + item.quantity);
  }

  const orderProducts = lines.map((item) => ({
    product: item.productId._id,
    count: item.quantity,
    price: discountedUnitPrice(item.productId),
    color: item.color,
    size: item.size,
    address: deliveryAddress,
  }));
  const amount = roundMoney(orderProducts.reduce((sum, item) => sum + item.price * item.count, 0));

  const reserved = await reserveStock(quantities);
  let order;
  try {
    order = await Order.create({
      products: orderProducts,
      paymentIntent: {
        id: uniqid(),
        method: "COD",
        amount,
        status: "Cash On Delivery",
        createdAt: Date.now(),
        currency: "nzd",
      },
      orderBy: user._id,
      orderStatus: "Cash On Delivery",
    });
  } catch (err) {
    await releaseStock(reserved);
    throw err;
  }

  await Cart.updateOne({ _id: userCart._id }, { $set: { products: [] } });

  res.status(201).json({ message: "success", order });
});

const getOrder = asyncHandler(async (req, res) => {
  const userOrder = await Order.find({ orderBy: req.user._id })
    .populate("products.product")
    .populate("orderBy", ORDER_BY_FIELDS)
    .sort({ createdAt: -1 });
  res.json(userOrder);
});

// Admin only.
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  const { id } = req.params;
  validateMongoDbId(id);
  if (!status) {
    throw httpError(400, "status is required");
  }
  const updateOrder = await Order.findByIdAndUpdate(
    id,
    { orderStatus: status },
    { new: true, runValidators: true }
  );
  if (!updateOrder) {
    throw httpError(404, "Order not found");
  }
  res.json(updateOrder);
});

// Admin only.
const getAllOrder = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate("products.product")
    .populate("orderBy", ORDER_BY_FIELDS)
    .sort({ createdAt: -1 });
  res.json(orders);
});

// The user themself or an admin.
const getOrderByUserId = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  if (!isSelfOrAdmin(req, id)) {
    throw httpError(403, "You can only view your own orders");
  }
  const orders = await Order.find({ orderBy: id })
    .populate("products.product")
    .sort({ createdAt: -1 });
  res.json(orders);
});

// The order's owner or an admin.
const getOrderByOrderId = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const order = await Order.findById(id).populate("products.product");
  if (!order) {
    throw httpError(404, "Order not found");
  }
  if (!isSelfOrAdmin(req, order.orderBy)) {
    throw httpError(403, "You can only view your own orders");
  }
  res.json(order);
});

module.exports = {
  createOrder,
  getOrder,
  updateOrderStatus,
  getAllOrder,
  getOrderByUserId,
  getOrderByOrderId,
};
