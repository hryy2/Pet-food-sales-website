const mongoose = require("mongoose");

// Connects to MongoDB; exits the process if the connection cannot be made,
// so the platform restarts it instead of serving requests without a database.
const dbConnect = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    console.error("MONGO_URI is not set");
    process.exit(1);
  }
  try {
    await mongoose.connect(uri);
    console.log("MongoDB connected successfully");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
};

module.exports = dbConnect;
