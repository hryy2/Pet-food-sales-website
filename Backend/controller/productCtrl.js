const fs = require("fs/promises");
const asyncHandler = require("express-async-handler");
const Product = require("../models/productModel");
const User = require("../models/userModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const escapeRegex = require("../utils/escapeRegex");
const pick = require("../utils/pick");
const httpError = require("../utils/httpError");
const { cloudinaryUploadImg, cloudinaryDeleteImg } = require("../utils/cloudinary");

// Fields an admin may set directly. ratings, totalRatings and sold are
// derived and can only change through rating / order placement.
const PRODUCT_FIELDS = [
  "title",
  "description",
  "price",
  "category",
  "brand",
  "quantity",
  "discount",
  "images",
  "color",
  "tags",
  "size",
];
const MAX_SEARCH_LENGTH = 100;
const PAGE_SIZE = 8;

// Every word must appear in the title, brand or category, in any order, so
// "dog food" finds everything in Dog Food even when no title contains "dog".
// A plural also matches its singular ("dog toys" -> Dog Toy).
const searchFilter = (text) => ({
  $and: text
    .trim()
    .split(/\s+/)
    .map((word) => {
      const stem = /[^s]s$/i.test(word) && word.length > 3 ? word.slice(0, -1) : word;
      const match = { $regex: escapeRegex(stem), $options: "i" };
      return { $or: [{ title: match }, { brand: match }, { category: match }] };
    }),
});

// Admin only.
const createProduct = asyncHandler(async (req, res) => {
  const newProduct = await Product.create(pick(req.body, PRODUCT_FIELDS));
  res.status(201).json(newProduct);
});

// Admin only.
const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const updated = await Product.findByIdAndUpdate(id, pick(req.body, PRODUCT_FIELDS), {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    throw httpError(404, "Product not found");
  }
  res.json(updated);
});

// Admin only.
const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) {
    throw httpError(404, "Product not found");
  }
  res.json(deleted);
});

const getAllProduct = asyncHandler(async (req, res) => {
  const queryObj = {};
  // Express's query parser turns price[lte]=10 into { price: { lte: "10" } },
  // so read the nested form (the flat "price[lte]" key never exists).
  const num = (field, op) => {
    const group = req.query[field];
    let raw = group && typeof group === "object" && !Array.isArray(group) ? group[op] : undefined;
    // A repeated parameter (totalRatings[gte]=4&totalRatings[gte]=4) arrives as an array.
    if (Array.isArray(raw)) raw = raw[0];
    const value = typeof raw === "string" ? parseFloat(raw) : NaN;
    return Number.isFinite(value) ? value : undefined;
  };

  if (num("totalRatings", "gte") !== undefined) {
    queryObj.totalRatings = { $gte: num("totalRatings", "gte") };
  }
  if (num("discount", "gte") !== undefined) {
    queryObj.discount = { $gte: num("discount", "gte") };
  }
  if (num("price", "gte") !== undefined || num("price", "lte") !== undefined) {
    queryObj.price = {};
    if (num("price", "gte") !== undefined) queryObj.price.$gte = num("price", "gte");
    if (num("price", "lte") !== undefined) queryObj.price.$lte = num("price", "lte");
  }
  // Exact match on the category title. Only a plain string is accepted, so
  // query-string objects such as category[$ne]=x cannot become operators.
  if (req.query.category !== undefined) {
    if (typeof req.query.category !== "string" || req.query.category.length > MAX_SEARCH_LENGTH) {
      throw httpError(400, "category must be a single string");
    }
    const category = req.query.category.trim();
    if (category) queryObj.category = category;
  }
  if (req.query.search !== undefined) {
    if (typeof req.query.search !== "string" || req.query.search.length > MAX_SEARCH_LENGTH) {
      throw httpError(400, "search must be a single string");
    }
    if (req.query.search.trim()) Object.assign(queryObj, searchFilter(req.query.search));
  }
  if (req.query.color) {
    const colors = (Array.isArray(req.query.color) ? req.query.color : [req.query.color]).map(String);
    queryObj.color = { $in: colors };
  }

  let query = Product.find(queryObj);
  const sort = typeof req.query.sort === "string" ? req.query.sort : "";
  // _id breaks ties: without it, products with the same price could repeat on
  // one page and be missing from another.
  query = query.sort(`${sort && sort !== "null" ? sort.split(",").join(" ") : "-createdAt"} _id`);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  query = query.skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE);

  const [product, totalProducts] = await Promise.all([query, Product.countDocuments(queryObj)]);
  res.status(200).json({
    success: true,
    data: {
      product,
      totalProducts,
      totalPages: Math.ceil(totalProducts / PAGE_SIZE),
    },
  });
});

const searchProducts = asyncHandler(async (req, res) => {
  const { query } = req.query;
  if (typeof query !== "string" || query.trim() === "") {
    return res.status(400).json({ message: "Please provide a search query" });
  }
  if (query.length > MAX_SEARCH_LENGTH) {
    return res.status(400).json({ message: "Search query is too long" });
  }

  const products = await Product.find(searchFilter(query)).limit(50);

  if (products.length === 0) {
    return res.status(404).json({ message: "No products found" });
  }
  res.status(200).json({ success: true, data: products });
});

// Toggles a product in the signed-in user's wishlist.
const addToWishList = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { prodId } = req.body || {};
  validateMongoDbId(prodId);
  if (!(await Product.exists({ _id: prodId }))) {
    throw httpError(404, "Product not found");
  }

  const alreadyAdded = req.user.wishlist.some((id) => id.toString() === prodId);
  const user = await User.findByIdAndUpdate(
    _id,
    alreadyAdded ? { $pull: { wishlist: prodId } } : { $addToSet: { wishlist: prodId } },
    { new: true }
  );
  res.json(user);
});

const rating = asyncHandler(async (req, res) => {
  const { _id } = req.user;
  const { prodId, comment } = req.body || {};
  const star = Number(req.body?.star);
  validateMongoDbId(prodId);
  if (!Number.isInteger(star) || star < 1 || star > 5) {
    throw httpError(400, "star must be an integer between 1 and 5");
  }
  if (comment !== undefined && typeof comment !== "string") {
    throw httpError(400, "comment must be a string");
  }

  const product = await Product.findById(prodId);
  if (!product) {
    throw httpError(404, "Product not found");
  }

  const alreadyRated = product.ratings.some((r) => r.postedBy?.toString() === _id.toString());
  if (alreadyRated) {
    await Product.updateOne(
      { _id: prodId, "ratings.postedBy": _id },
      { $set: { "ratings.$.star": star, "ratings.$.comment": comment } }
    );
  } else {
    await Product.updateOne({ _id: prodId }, { $push: { ratings: { star, comment, postedBy: _id } } });
  }

  const rated = await Product.findById(prodId);
  const sum = rated.ratings.reduce((total, r) => total + (r.star || 0), 0);
  const average = rated.ratings.length ? Math.round(sum / rated.ratings.length) : 0;
  const finalProduct = await Product.findByIdAndUpdate(prodId, { totalRatings: average }, { new: true });
  res.json(finalProduct);
});

// Admin only. Expects files processed by uploadPhoto + productImgResize.
const uploadImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  const images = [];
  try {
    for (const file of files) {
      images.push(await cloudinaryUploadImg(file.path));
    }
  } finally {
    await Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));
  }
  res.json(images);
});

// Admin only. :id is the Cloudinary public_id.
const deleteImages = asyncHandler(async (req, res) => {
  await cloudinaryDeleteImg(req.params.id);
  res.json({ message: "deleted" });
});

const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const product = await Product.findById(id);
  if (!product) {
    throw httpError(404, "Product not found");
  }
  res.json(product);
});

module.exports = {
  searchProducts,
  createProduct,
  getAllProduct,
  updateProduct,
  deleteProduct,
  addToWishList,
  rating,
  uploadImages,
  deleteImages,
  getProductById,
};
