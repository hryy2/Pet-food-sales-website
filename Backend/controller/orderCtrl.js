const asyncHandler = require("express-async-handler");
const uniqid = require("uniqid");
const User = require("../models/userModel");
const Cart = require("../models/cartModel");
const Order = require("../models/orderModel");
const validateMongoDbId = require("../utils/validateMongoDbId");

const createOrder = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { COD, totalPriceAfterDiscount, address } = req.body;
  if (!COD) {
    throw new Error("Create Cash order failed");
  }
  try {
    const user = await User.findById(_id);
    let userCart = await Cart.findOne({ userId: user._id }).populate(
      "products.productId"
    ).populate("products.color");
    let newOrder = await new Order({
      products: userCart.products.map(product => ({
        product: product.productId._id,
        count: product.quantity,
        color: product.color,
        size: product.size,
        address: address
      })),
      paymentIntent: {
        id: uniqid(),
        method: "COD",
        amount: totalPriceAfterDiscount,
        status: "Cash On Delivery",
        createdAt: Date.now(),
        currency: "inr",
      },
      orderBy: user._id,
      orderStatus: "Cash On Delivery",
    }).save();
    let update = userCart.products.map((item) => {
      return {
        updateOne: {
          filter: { _id: item.productId._id },
          update: { $inc: { quantity: item.count, sold: +item.count } },
        },
      };
    });
    res.json({ message: "success" });
  } catch (err) {
    throw new Error(err);
  }
});

const getOrder = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  validateMongoDbId(_id);
  try {
    const userOrder = await Order.find({ orderBy: _id })
      .populate("products.product")
      .populate("orderBy")
      .sort({ createdAt: -1 });
    res.json(userOrder);
  } catch (err) {
    throw new Error(err);
  }
});


const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const { id } = req.params;
  validateMongoDbId(id);
  try {
    const updateOrder = await Order.findByIdAndUpdate(
      id,
      {
        orderStatus: status,
      },
      { new: true }
    );
    res.json(updateOrder);
  } catch (err) {
    throw new Error(err);
  }
});

const getAllOrder = asyncHandler(async (req, res) => {
  try {
    const userOrder = await Order.find()
      .populate("products.product")
      .populate("orderBy");
    res.json(userOrder);
  } catch (err) {
    throw new Error(err);
  }
});

const getOrderByUserId = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  try {
    const userOrder = await Order.findOne({ orderBy: id }).populate(
      "products.product"
    );
    res.json(userOrder);
  } catch (err) {
    throw new Error(err);
  }
});
const getOrderByOrderId = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  try {
    const userOrder = await Order.findOne({ _id: id }).populate(
      "products.product"
    );
    res.json(userOrder);
  } catch (err) {
    throw new Error(err);
  }
});

module.exports = { createOrder, getOrder, updateOrderStatus, getAllOrder, getOrderByUserId, getOrderByOrderId };
