const asyncHandler = require("express-async-handler");
const Brand = require("../models/brandModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const pick = require("../utils/pick");
const httpError = require("../utils/httpError");

// Admin only.
const createBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.create(pick(req.body, ["title"]));
  res.status(201).json(brand);
});

// Admin only.
const updateBrand = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const brand = await Brand.findByIdAndUpdate(id, pick(req.body, ["title"]), {
    new: true,
    runValidators: true,
  });
  if (!brand) throw httpError(404, "Brand not found");
  res.json(brand);
});

// Admin only.
const deleteBrand = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const brand = await Brand.findByIdAndDelete(id);
  if (!brand) throw httpError(404, "Brand not found");
  res.json(brand);
});

const getAllBrand = asyncHandler(async (req, res) => {
  res.json(await Brand.find().sort({ title: 1 }));
});

const getBrand = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const brand = await Brand.findById(id);
  if (!brand) throw httpError(404, "Brand not found");
  res.json(brand);
});

module.exports = { createBrand, updateBrand, deleteBrand, getAllBrand, getBrand };
