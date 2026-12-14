// One-off migration: Product.totalRatings used to be stored as a String.
// Converts existing string values to numbers so numeric filters
// (e.g. totalRatings[gte]=4) match them.
//
//   MONGO_URI=... node scripts/migrate-total-ratings.js
require("dotenv").config();
const mongoose = require("mongoose");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const result = await mongoose.connection
    .collection("products")
    .updateMany({ totalRatings: { $type: "string" } }, [
      { $set: { totalRatings: { $convert: { input: "$totalRatings", to: "double", onError: 0, onNull: 0 } } } },
    ]);
  console.log(`Converted ${result.modifiedCount} products`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
