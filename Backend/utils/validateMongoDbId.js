const mongoose = require("mongoose");

// Throws a 400 error when id is not a valid ObjectId.
const validateMongoDbId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error("This id is not valid or not found");
    error.status = 400;
    throw error;
  }
};

module.exports = validateMongoDbId;
