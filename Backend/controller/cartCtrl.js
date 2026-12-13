const asyncHandler = require("express-async-handler");
const Cart = require("../models/cartModel");
const validateMongoDbId = require("../utils/validateMongoDbId");

const addToCart = asyncHandler(async (req, res) => {
  const { productId, color, size, quantity, price } = req.body;
  const userId = req.user._id;
  try {
    let cart = await Cart.findOne({ userId }).populate('products.productId').exec();
    if (!cart) {
      cart = await Cart.create({ userId, products: [] });
    }

    const existingProductIndex = cart.products.findIndex(product =>
      product.productId._id.equals(productId) && product.color === color && product.size === size
    );

    if (existingProductIndex !== -1) {
      cart.products[existingProductIndex].quantity += quantity;
      cart.products[existingProductIndex].price = price; // Update price if necessary
    } else {
      cart.products.unshift({ productId, color, size, quantity, price });
    }
    await cart.save();
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const getUserCart = asyncHandler(async (req, res) => {
  const { _id } = req.user;  // 获取请求中的用户ID
  validateMongoDbId(_id);  // 验证ID的有效性

  try {
    // 输出用户ID，确保它是正确的
    console.log("User ID for cart lookup:", _id);

    // 查找与用户ID匹配的购物车
    const cart = await Cart.findOne({ userId: _id })
      .populate("products.productId") // 填充产品信息
      .populate("products.color"); // 填充颜色信息

    // 输出找到的购物车数据，确保它包含产品
    console.log("Cart found:", cart);

    // 如果没有找到购物车
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    // 如果购物车中没有产品
    if (!cart.products || cart.products.length === 0) {
      return res.status(404).json({ message: "Cart is empty" });
    }

    // 计算购物车总价格
    let totalPrice = 0;
    cart.products.forEach(product => {
      let discountedPrice = product.productId.price * (1 - product.productId.discount / 100);
      totalPrice += discountedPrice * product.quantity;
    });

    // 按日期排序产品
    cart.products.sort((a, b) => new Date(a.date) - new Date(b.date));

    // 计算总价格并返回
    const cartWithTotalPrice = {
      ...cart.toObject(),
      totalPrice: Math.floor(totalPrice),
    };

    res.json(cartWithTotalPrice);
  } catch (err) {
    console.error("Error fetching user cart:", err); // 记录错误
    throw new Error(err);
  }
});

const removeFromCart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;
  try {
    let cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    const index = cart.products.findIndex(product =>
      product.equals(id)
    );

    if (index === -1) {
      return res.status(404).json({ error: 'Product not found in cart' });
    }
    cart.products.splice(index, 1);
    await cart.save();
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { addToCart, getUserCart, removeFromCart };
