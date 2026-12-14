const asyncHandler = require("express-async-handler");
const Enquiry = require("../models/enqModel");
const validateMongoDbId = require("../utils/validateMongoDbId");
const pick = require("../utils/pick");
const httpError = require("../utils/httpError");

const PUBLIC_FIELDS = ["name", "email", "mobile", "comment"];

// Public: anyone can leave an enquiry. status always starts as "Submitted".
const createEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.create(pick(req.body, PUBLIC_FIELDS));
  res.status(201).json({ _id: enquiry._id, status: enquiry.status, message: "Enquiry submitted" });
});

// Admin only.
const updateEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const enquiry = await Enquiry.findByIdAndUpdate(id, pick(req.body, [...PUBLIC_FIELDS, "status"]), {
    new: true,
    runValidators: true,
  });
  if (!enquiry) throw httpError(404, "Enquiry not found");
  res.json(enquiry);
});

// Admin only.
const deleteEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const enquiry = await Enquiry.findByIdAndDelete(id);
  if (!enquiry) throw httpError(404, "Enquiry not found");
  res.json(enquiry);
});

// Admin only.
const getAllEnquiry = asyncHandler(async (req, res) => {
  res.json(await Enquiry.find());
});

// Admin only.
const getEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateMongoDbId(id);
  const enquiry = await Enquiry.findById(id);
  if (!enquiry) throw httpError(404, "Enquiry not found");
  res.json(enquiry);
});

module.exports = { createEnquiry, updateEnquiry, deleteEnquiry, getAllEnquiry, getEnquiry };
