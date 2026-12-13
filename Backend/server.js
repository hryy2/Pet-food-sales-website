require("dotenv").config();
const app = require("./app");
const dbConnect = require("./config/dbConnect");

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set");
    process.exit(1);
  }
  await dbConnect();
  app.listen(PORT, () => {
    console.log(`server is running on port ${PORT}`);
  });
};

start();
