const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const User = require("../models/userModel");
const Product = require("../models/productModel");
const { generateToken } = require("../config/jwtToken");

let mongod;

// Starts an in-memory MongoDB for the test file and wipes it between tests.
const setupDatabase = () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    // Build unique indexes up front so duplicate-key behaviour is deterministic.
    await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
  });
  afterEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });
  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });
};

let counter = 0;
const userData = (overrides = {}) => {
  counter += 1;
  return {
    firstName: "Test",
    lastName: `User${counter}`,
    email: `user${counter}@example.com`,
    mobile: `02100000${String(counter).padStart(2, "0")}`,
    password: "Password123!",
    ...overrides,
  };
};

// Creates a user directly in the database and returns { user, token, password }.
const createUser = async (overrides = {}) => {
  const data = userData(overrides);
  const user = await User.create(data);
  return { user, password: data.password, token: generateToken(user._id).token };
};

const createAdmin = (overrides = {}) => createUser({ role: "admin", ...overrides });

const createProduct = (overrides = {}) =>
  Product.create({
    title: "Chicken Dog Food",
    description: "Tasty",
    price: 50,
    discount: 10,
    category: "Dog",
    brand: "Lovepet",
    quantity: 10,
    size: ["1kg"],
    ...overrides,
  });

const addressData = (overrides = {}) => ({
  name: "Home",
  mobile: "021 123 4567",
  address: "1 Queen St",
  locality: "Auckland Central",
  city: "Auckland",
  state: "Auckland",
  pincode: "1010",
  ...overrides,
});

const api = () => request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });

// Asserts a response body contains no password field or bcrypt hash anywhere.
const expectNoSecrets = (body) => {
  const json = JSON.stringify(body);
  expect(json).not.toMatch(/"password"/);
  expect(json).not.toMatch(/\$2[aby]\$/);
  expect(json).not.toMatch(/"passwordResetToken"/);
  expect(json).not.toMatch(/"otp"/);
};

module.exports = {
  addressData,
  setupDatabase,
  userData,
  createUser,
  createAdmin,
  createProduct,
  api,
  auth,
  expectNoSecrets,
};
