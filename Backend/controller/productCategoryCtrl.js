const asyncHandler = require("express-async-handler");
const ProductCategory = require("../models/productCategoryModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const escapeRegex = require("../utils/escapeRegex");
const pick = require("../utils/pick");
const httpError = require("../utils/httpError");

// Admin only.
const createCategory = asyncHandler(async (req, res) => {
  const category = await ProductCategory.create(pick(req.body, ["title"]));
  res.status(201).json(category);
});

// Admin only.
const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const category = await ProductCategory.findByIdAndUpdate(id, pick(req.body, ["title"]), {
    new: true,
    runValidators: true,
  });
  if (!category) throw httpError(404, "Category not found");
  res.json(category);
});

// Admin only.
const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const category = await ProductCategory.findByIdAndDelete(id);
  if (!category) throw httpError(404, "Category not found");
  res.json(category);
});

// ?category=<text> filters by title (literal, case-insensitive match),
// ordering results by where the text appears in the title.
const getAllCategory = asyncHandler(async (req, res) => {
  const { category } = req.query;
  if (typeof category === "string" && category.trim() !== "") {
    const term = category.trim().slice(0, 100);
    const categories = await ProductCategory.find({
      title: { $regex: escapeRegex(term), $options: "i" },
    });
    const lower = term.toLowerCase();
    categories.sort((a, b) => a.title.toLowerCase().indexOf(lower) - b.title.toLowerCase().indexOf(lower));
    return res.json(categories);
  }
  res.json(await ProductCategory.find().sort({ title: 1 }));
});

const getCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const category = await ProductCategory.findById(id);
  if (!category) throw httpError(404, "Category not found");
  res.json(category);
});

module.exports = { createCategory, updateCategory, deleteCategory, getAllCategory, getCategory };
