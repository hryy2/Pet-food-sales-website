// Seeds the demo catalogue (categories, brands and ~24 products) from
// scripts/seed-data.js.
//
//   npm run seed                 # dry run: shows the target database, writes nothing
//   npm run seed -- --confirm    # writes
//   node scripts/seed.js --confirm   (same, works in any shell)
//
// MONGO_URI comes from Backend/.env (an environment variable of the same name
// takes precedence). Records are matched by title, so running it again
// updates the demo records instead of duplicating them; other products are
// left alone.
//
// Optional: ADMIN_EMAIL=you@example.com promotes that already registered
// account to admin.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const Product = require("../models/productModel");
const ProductCategory = require("../models/productCategoryModel");
const Brand = require("../models/brandModel");
const User = require("../models/userModel");
const { CATEGORIES, BRANDS, products } = require("./seed-data");

// Returns the host list and database name of a MongoDB connection string,
// without the credentials, e.g.
//   mongodb+srv://u:p@cluster0.abc.mongodb.net/lovepet?retryWrites=true
//   -> { hosts: ["cluster0.abc.mongodb.net"], database: "lovepet" }
const describeMongoUri = (uri) => {
  const match = /^(mongodb(?:\+srv)?):\/\/(?:[^@/]*@)?([^/?]+)(?:\/([^?]*))?/.exec(String(uri || "").trim());
  if (!match) return null;
  const hosts = match[2].split(",").filter(Boolean);
  return { scheme: match[1], hosts, database: decodeURIComponent(match[3] || "") || "test" };
};

// Plain JSON copy without the _id that Mongoose adds to array subdocuments.
const comparable = (value) =>
  JSON.parse(JSON.stringify(value ?? null, (key, v) => (key === "_id" ? undefined : v)));

// Inserts records whose title is new, updates those whose seeded fields
// differ, and leaves identical ones untouched (so updatedAt stays meaningful).
const upsertByTitle = async (Model, docs) => {
  const existing = new Map(
    (await Model.find({ title: { $in: docs.map((d) => d.title) } }).lean()).map((d) => [d.title, d])
  );
  const counts = { created: 0, updated: 0, unchanged: 0 };
  for (const doc of docs) {
    const current = existing.get(doc.title);
    if (!current) {
      await Model.create(doc);
      counts.created += 1;
    } else if (Object.keys(doc).some((key) => JSON.stringify(comparable(current[key])) !== JSON.stringify(comparable(doc[key])))) {
      await Model.updateOne({ _id: current._id }, { $set: doc }, { runValidators: true });
      counts.updated += 1;
    } else {
      counts.unchanged += 1;
    }
  }
  return counts;
};

// Writes the demo data through the current mongoose connection.
const seedDatabase = async ({ adminEmail } = {}) => {
  // Check everything before writing anything.
  for (const product of products) {
    const error = new Product(product).validateSync();
    if (error) throw new Error(`Invalid seed product "${product.title}": ${error.message}`);
    if (!CATEGORIES.includes(product.category)) throw new Error(`Unknown category for "${product.title}"`);
    if (!BRANDS.includes(product.brand)) throw new Error(`Unknown brand for "${product.title}"`);
  }

  const summary = {
    categories: await upsertByTitle(ProductCategory, CATEGORIES.map((title) => ({ title }))),
    brands: await upsertByTitle(Brand, BRANDS.map((title) => ({ title }))),
    products: await upsertByTitle(Product, products),
    admin: null,
  };

  if (adminEmail) {
    const email = String(adminEmail).trim().toLowerCase();
    const user = await User.findOneAndUpdate({ email }, { $set: { role: "admin" } }, { new: true });
    summary.admin = { email, found: Boolean(user) };
  }
  return summary;
};

const formatCounts = ({ created, updated, unchanged }) =>
  `${created} created, ${updated} updated, ${unchanged} unchanged`;

// Returns the process exit code.
const main = async (argv = process.argv.slice(2), env = process.env, log = console.log) => {
  // PowerShell drops the "--" in `npm run seed -- --confirm`, and npm then
  // turns --confirm into npm_config_confirm instead of passing it on.
  const confirm = argv.includes("--confirm") || env.npm_config_confirm === "true";
  const adminEmail = (env.ADMIN_EMAIL || "").trim();
  const target = describeMongoUri(env.MONGO_URI);

  if (!env.MONGO_URI) {
    log("MONGO_URI is not set. Copy Backend/.env.example to Backend/.env and fill in MONGO_URI.");
    return 1;
  }
  if (!target) {
    log("MONGO_URI does not look like a MongoDB connection string (mongodb:// or mongodb+srv://).");
    return 1;
  }

  log(`Target database host: ${target.hosts.join(", ")}`);
  log(`Database name:        ${target.database}`);
  log(
    `Will upsert by title:  ${CATEGORIES.length} categories, ${BRANDS.length} brands, ${products.length} products`
  );
  log(adminEmail ? `Will make admin:       ${adminEmail} (must already be registered)` : "ADMIN_EMAIL not set: no user is changed.");

  if (!confirm) {
    log("\nDry run: nothing was written. Check the host above, then run again with --confirm:");
    log("  npm run seed -- --confirm      (or: node scripts/seed.js --confirm)");
    return 0;
  }

  await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    const summary = await seedDatabase({ adminEmail });
    log(`\nCategories: ${formatCounts(summary.categories)}`);
    log(`Brands:     ${formatCounts(summary.brands)}`);
    log(`Products:   ${formatCounts(summary.products)}`);
    if (summary.admin) {
      log(
        summary.admin.found
          ? `Admin:      ${summary.admin.email} is now an admin.`
          : `Admin:      no user with email ${summary.admin.email}. Register that account first, then run the seed again.`
      );
      if (!summary.admin.found) return 2;
    }
    log("Done.");
    return 0;
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error(`Seed failed: ${err.message}`);
      process.exit(1);
    });
}

module.exports = { main, seedDatabase, describeMongoUri };
