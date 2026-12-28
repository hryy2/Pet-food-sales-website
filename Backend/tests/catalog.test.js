const Product = require("../models/productModel");
const ProductCategory = require("../models/productCategoryModel");
const Enquiry = require("../models/enqModel");
const { setupDatabase, createUser, createAdmin, createProduct, api, auth } = require("./helpers");

setupDatabase();

describe("search", () => {
  test("regex metacharacters are matched literally", async () => {
    await createProduct({ title: "C++ Kibble" });
    await createProduct({ title: "Cat Food" });

    const literal = await api().get("/api/product/search").query({ query: "c++" });
    expect(literal.status).toBe(200);
    expect(literal.body.data.map((p) => p.title)).toEqual(["C++ Kibble"]);

    const evil = await api().get("/api/product/search").query({ query: "(a+)+$" });
    expect(evil.status).toBe(404);

    const dot = await api().get("/api/product/search").query({ query: "." });
    expect(dot.status).toBe(404);
  });

  test("matches every word in the title, brand or category", async () => {
    await createProduct({ title: "Barkwell Chicken Kibble", brand: "Barkwell", category: "Dog Food" });
    await createProduct({ title: "Snoutsy Tug Rope", brand: "Snoutsy", category: "Dog Toy" });
    await createProduct({ title: "Mewdle Chicken Mousse", brand: "Mewdle", category: "Cat Food" });

    const cases = {
      dog: ["Barkwell Chicken Kibble", "Snoutsy Tug Rope"],
      "dog food": ["Barkwell Chicken Kibble"],
      "Dog Toys": ["Snoutsy Tug Rope"],
      "chicken cat": ["Mewdle Chicken Mousse"],
      snoutsy: ["Snoutsy Tug Rope"],
    };
    for (const [query, titles] of Object.entries(cases)) {
      const found = await api().get("/api/product/search").query({ query });
      expect(found.body.data.map((p) => p.title).sort()).toEqual(titles);
      const listed = await api().get("/api/product").query({ search: query });
      expect(listed.body.data.product.map((p) => p.title).sort()).toEqual(titles);
      expect(listed.body.data.totalProducts).toBe(titles.length);
    }

    const combined = await api().get("/api/product").query({ search: "chicken", category: "Cat Food" });
    expect(combined.body.data.product.map((p) => p.title)).toEqual(["Mewdle Chicken Mousse"]);
    for (const qs of ["search[$ne]=x", "search=a&search=b"]) {
      expect((await api().get(`/api/product?${qs}`)).status).toBe(400);
    }
  });

  test("a missing or non-string query returns 400", async () => {
    expect((await api().get("/api/product/search")).status).toBe(400);
    expect((await api().get("/api/product/search?query[$ne]=x")).status).toBe(400);
  });

  test("the category filter escapes regex input too", async () => {
    await ProductCategory.create({ title: "Dog (Large)" });
    await ProductCategory.create({ title: "Dog Small" });
    const res = await api().get("/api/productCategory").query({ category: "(large)" });
    expect(res.status).toBe(200);
    expect(res.body.map((c) => c.title)).toEqual(["Dog (Large)"]);
  });
});

describe("products", () => {
  test("admins can create and update products; derived fields are not writable", async () => {
    const { token } = await createAdmin();
    const create = await api()
      .post("/api/product")
      .set(auth(token))
      .send({
        title: "Salmon",
        description: "Fish",
        price: 20,
        discount: 0,
        category: "Cat",
        brand: "Lovepet",
        quantity: 3,
        sold: 999,
        totalRatings: 5,
      });
    expect(create.status).toBe(201);
    expect(create.body.sold).toBe(0);
    expect(create.body.totalRatings).toBe(0);

    const update = await api().put(`/api/product/${create.body._id}`).set(auth(token)).send({ price: 25 });
    expect(update.status).toBe(200);
    expect(update.body.price).toBe(25);
  });

  test("the product list filters by exact category", async () => {
    await createProduct({ title: "Beef Kibble", category: "Dog Food" });
    await createProduct({ title: "Tuna Bites", category: "Cat Food" });
    await createProduct({ title: "Rope Toy", category: "Dog Toy" });
    await createProduct({ title: "Giant Dog Food", category: "Dog Food (Large)" });

    const res = await api().get("/api/product").query({ category: "Dog Food" });
    expect(res.status).toBe(200);
    expect(res.body.data.product.map((p) => p.title)).toEqual(["Beef Kibble"]);
    expect(res.body.data.totalPages).toBe(1);

    // Exact, case-sensitive match: no substring, prefix or regex matching.
    for (const category of ["Dog", "dog food", "Dog.*", "^Dog"]) {
      const r = await api().get("/api/product").query({ category });
      expect(r.status).toBe(200);
      expect(r.body.data.product).toEqual([]);
    }

    // Combines with the other filters.
    const combined = await api().get("/api/product").query({ category: "Dog Food", "price[lte]": 10 });
    expect(combined.body.data.product).toEqual([]);

    // An empty category means no filter.
    const all = await api().get("/api/product").query({ category: "" });
    expect(all.body.data.product).toHaveLength(4);
  });

  test("the price, rating and discount filters apply", async () => {
    await createProduct({ title: "Cheap", price: 10, discount: 0, totalRatings: 3 });
    await createProduct({ title: "Mid", price: 30, discount: 20, totalRatings: 4 });
    await createProduct({ title: "Dear", price: 80, discount: 5, totalRatings: 5 });
    const titles = async (qs) => {
      const res = await api().get(`/api/product?${qs}&sort=price`);
      expect(res.status).toBe(200);
      return res.body.data.product.map((p) => p.title);
    };
    expect(await titles("price[gte]=20&price[lte]=50")).toEqual(["Mid"]);
    expect(await titles("price[lte]=30")).toEqual(["Cheap", "Mid"]);
    expect(await titles("totalRatings[gte]=4")).toEqual(["Mid", "Dear"]);
    expect(await titles("discount[gte]=10")).toEqual(["Mid"]);
    // A repeated parameter still applies (the store page used to send it twice).
    expect(await titles("totalRatings[gte]=4&totalRatings[gte]=4")).toEqual(["Mid", "Dear"]);
    // Operators other than the supported ones are ignored, not passed to MongoDB.
    expect(await titles("price[$where]=1")).toEqual(["Cheap", "Mid", "Dear"]);
  });

  test("pages do not overlap when many products share the sort value", async () => {
    for (let i = 0; i < 20; i += 1) await createProduct({ title: `Same price ${i}`, price: 10 });
    const seen = [];
    for (const page of [1, 2, 3]) {
      const res = await api().get("/api/product").query({ sort: "price", page });
      seen.push(...res.body.data.product.map((p) => p._id));
    }
    expect(new Set(seen).size).toBe(20);
  });

  test("the category filter rejects query-string operators", async () => {
    await createProduct({ title: "Beef Kibble", category: "Dog Food" });
    for (const qs of ["category[$ne]=x", "category[$regex]=.*", "category=a&category=b"]) {
      const res = await api().get(`/api/product?${qs}`);
      expect(res.status).toBe(400);
    }
  });

  test("getProductById returns 400 for a bad id and 404 for an unknown id", async () => {
    expect((await api().get("/api/product/id/bad")).status).toBe(400);
    expect((await api().get("/api/product/id/507f1f77bcf86cd799439011")).status).toBe(404);
  });
});

describe("rating", () => {
  test("stars must be an integer from 1 to 5", async () => {
    const { token } = await createUser();
    const product = await createProduct();
    for (const star of [0, 6, 2.5, "abc"]) {
      const res = await api()
        .put("/api/product/rating")
        .set(auth(token))
        .send({ prodId: product._id.toString(), star });
      expect(res.status).toBe(400);
    }
  });

  test("rating again updates the user's existing rating and totalRatings is numeric", async () => {
    const a = await createUser();
    const b = await createUser();
    const product = await createProduct();
    const rate = (token, star) =>
      api().put("/api/product/rating").set(auth(token)).send({ prodId: product._id.toString(), star, comment: "ok" });

    await rate(a.token, 5);
    await rate(b.token, 1);
    const res = await rate(a.token, 3);
    expect(res.status).toBe(200);
    expect(res.body.ratings).toHaveLength(2);
    expect(res.body.totalRatings).toBe(2);

    const saved = await Product.findById(product._id).lean();
    expect(typeof saved.totalRatings).toBe("number");
    expect(saved.ratings.find((r) => r.postedBy.toString() === a.user._id.toString()).star).toBe(3);
  });
});

describe("enquiries", () => {
  test("anyone can submit an enquiry but cannot set its status", async () => {
    const res = await api()
      .post("/api/enquiry")
      .send({ name: "Sam", email: "sam@example.com", mobile: "021", comment: "Hi", status: "Resolved" });
    expect(res.status).toBe(201);
    expect((await Enquiry.findById(res.body._id)).status).toBe("Submitted");
  });

  test("only admins can read enquiries", async () => {
    await Enquiry.create({ name: "Sam", email: "sam@example.com", mobile: "021", comment: "Hi" });
    const { token } = await createAdmin();
    const res = await api().get("/api/enquiry").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe("error handling and CORS", () => {
  const withEnv = async (env, fn) => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = env;
    try {
      return await fn();
    } finally {
      process.env.NODE_ENV = previous;
    }
  };

  test("production errors do not include a stack trace", async () => {
    const res = await withEnv("production", () => api().get("/api/does-not-exist"));
    expect(res.status).toBe(404);
    expect(res.body.stack).toBeUndefined();
  });

  test("development errors include a stack trace", async () => {
    const res = await withEnv("development", () => api().get("/api/does-not-exist"));
    expect(res.body.stack).toEqual(expect.any(String));
  });

  test("an invalid id is a 400, not a 500", async () => {
    const { token } = await createUser();
    const res = await api().get("/api/user/not-an-id").set(auth(token));
    expect(res.status).toBe(400);
  });

  test("CORS only allows CLIENT_URL", async () => {
    const allowed = await api().get("/api/brand").set("Origin", "http://localhost:3000");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");

    const denied = await api().get("/api/brand").set("Origin", "https://evil.example");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
