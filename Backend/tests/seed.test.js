const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Product = require("../models/productModel");
const ProductCategory = require("../models/productCategoryModel");
const Brand = require("../models/brandModel");
const User = require("../models/userModel");
const { seedDatabase, describeMongoUri, main } = require("../scripts/seed");
const { CATEGORIES, BRANDS, products } = require("../scripts/seed-data");
const { setupDatabase, createUser, api } = require("./helpers");

setupDatabase();

const FRONTEND = path.join(__dirname, "..", "..", "Frontend");

describe("seed data", () => {
  test("categories are exactly the homepage category buttons", () => {
    const homepage = fs.readFileSync(path.join(FRONTEND, "src", "Pages", "Homepage", "Homepage.jsx"), "utf8");
    const buttons = [...homepage.matchAll(/\{\s*name:\s*'([^']+)',\s*image:/g)].map((m) => m[1]);
    expect(buttons.length).toBeGreaterThan(0);
    expect(CATEGORIES).toEqual(buttons);
  });

  test("products are spread evenly, use known brands and have an image file", () => {
    expect(BRANDS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(products.map((p) => p.title)).size).toBe(products.length);
    const perCategory = CATEGORIES.map((c) => products.filter((p) => p.category === c).length);
    expect(Math.max(...perCategory) - Math.min(...perCategory)).toBeLessThanOrEqual(1);
    for (const product of products) {
      expect(BRANDS).toContain(product.brand);
      expect(product.price).toBeGreaterThan(0);
      expect(product.quantity).toBeGreaterThan(0);
      expect(product.size.length).toBeGreaterThan(0);
      expect(product.color.length).toBeGreaterThan(0);
      // Colours are "Name-#hex"; the frontend splits on "-".
      for (const colour of product.color) expect(colour).toMatch(/^[A-Za-z ]+-#[0-9a-f]{6}$/);
      expect(product.tags.includes("top-deal")).toBe(product.discount > 0);
      const url = product.images[0].url;
      expect(url).toMatch(/^\/images\/products\/[a-z0-9-]+\.webp$/);
      expect(fs.existsSync(path.join(FRONTEND, "public", url))).toBe(true);
    }
    expect(products.some((p) => p.discount > 0)).toBe(true);
  });
});

describe("seedDatabase", () => {
  test("writes the catalogue and is idempotent", async () => {
    const first = await seedDatabase();
    expect(first.products.created).toBe(products.length);
    expect(first.categories.created).toBe(CATEGORIES.length);
    expect(first.brands.created).toBe(BRANDS.length);

    const second = await seedDatabase();
    expect(second.products).toEqual({ created: 0, updated: 0, unchanged: products.length });
    expect(await Product.countDocuments()).toBe(products.length);
    expect(await ProductCategory.countDocuments()).toBe(CATEGORIES.length);
    expect(await Brand.countDocuments()).toBe(BRANDS.length);

    // Category and brand of every product exist in their tables.
    const categoryTitles = (await ProductCategory.find()).map((c) => c.title);
    const brandTitles = (await Brand.find()).map((b) => b.title);
    for (const product of await Product.find()) {
      expect(categoryTitles).toContain(product.category);
      expect(brandTitles).toContain(product.brand);
    }

    // The homepage category links find the seeded products.
    const res = await api().get("/api/product").query({ category: "Cat Toy" });
    expect(res.body.data.product.length).toBe(products.filter((p) => p.category === "Cat Toy").length);
  });

  test("updates changed demo records and leaves other products alone", async () => {
    await seedDatabase();
    const title = products[0].title;
    await Product.updateOne({ title }, { $set: { price: 1 } });
    await Product.create({ ...products[0], title: "Shop's own product", images: [] });

    const again = await seedDatabase();
    expect(again.products.updated).toBe(1);
    expect((await Product.findOne({ title })).price).toBe(products[0].price);
    expect(await Product.countDocuments({ title: "Shop's own product" })).toBe(1);
  });

  test("ADMIN_EMAIL promotes an existing user and reports an unknown one", async () => {
    const { user } = await createUser({ email: "owner@example.com" });
    const summary = await seedDatabase({ adminEmail: " Owner@Example.com " });
    expect(summary.admin).toEqual({ email: "owner@example.com", found: true });
    expect((await User.findById(user._id)).role).toBe("admin");

    const missing = await seedDatabase({ adminEmail: "nobody@example.com" });
    expect(missing.admin).toEqual({ email: "nobody@example.com", found: false });
    expect(await User.countDocuments()).toBe(1);
  });
});

describe("seed script", () => {
  test("describeMongoUri shows hosts and database but never credentials", () => {
    expect(describeMongoUri("mongodb+srv://me:s3cret@cluster0.abc.mongodb.net/lovepet?retryWrites=true")).toEqual({
      scheme: "mongodb+srv",
      hosts: ["cluster0.abc.mongodb.net"],
      database: "lovepet",
    });
    expect(describeMongoUri("mongodb://a:1@h1:27017,h2:27018/shop").hosts).toEqual(["h1:27017", "h2:27018"]);
    expect(describeMongoUri("mongodb://127.0.0.1:27017").database).toBe("test");
    expect(describeMongoUri("postgres://x")).toBeNull();
    expect(JSON.stringify(describeMongoUri("mongodb://me:s3cret@h/db"))).not.toMatch(/s3cret|me:/);
  });

  test("without --confirm it prints the target and does not connect", async () => {
    const lines = [];
    const connect = jest.spyOn(mongoose, "connect");
    try {
      const code = await main([], { MONGO_URI: "mongodb://me:s3cret@db.example.com:27017/lovepet" }, (l) => lines.push(l));
      expect(code).toBe(0);
      expect(connect).not.toHaveBeenCalled();
    } finally {
      connect.mockRestore();
    }
    const out = lines.join("\n");
    expect(out).toMatch(/Target database host: db\.example\.com:27017/);
    expect(out).toMatch(/Dry run: nothing was written/);
    expect(out).not.toMatch(/s3cret/);
    expect(await Product.countDocuments()).toBe(0);
  });

  test("--confirm forwarded by npm as npm_config_confirm also confirms", async () => {
    const connect = jest.spyOn(mongoose, "connect").mockRejectedValue(new Error("stop before connecting"));
    try {
      await expect(
        main([], { MONGO_URI: "mongodb://127.0.0.1:1/x", npm_config_confirm: "true" }, () => {})
      ).rejects.toThrow("stop before connecting");
      expect(connect).toHaveBeenCalledTimes(1);
    } finally {
      connect.mockRestore();
    }
  });

  test("a missing MONGO_URI is an error", async () => {
    const lines = [];
    expect(await main(["--confirm"], {}, (l) => lines.push(l))).toBe(1);
    expect(lines.join("\n")).toMatch(/MONGO_URI is not set/);
  });
});
