// Generates the made-up packaging images for the demo products in
// scripts/seed-data.js and writes them as WebP to
// Frontend/public/images/products/. The images are committed, so this only
// needs to run again after products are added or renamed:
//
//   node scripts/generate-product-images.js
const path = require("path");
const fs = require("fs/promises");
const sharp = require("sharp");
const { products, slugify } = require("./seed-data");
const { CATEGORY_BACKGROUND, packageArt } = require("./packaging-art");

const OUT_DIR = path.join(__dirname, "..", "..", "Frontend", "public", "images", "products");
const SIZE = 640;

const svgFor = (product) => `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 640 640">
  <rect width="640" height="640" fill="${CATEGORY_BACKGROUND[product.category]}"/>
  ${packageArt(product)}
</svg>`;

(async () => {
  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const product of products) {
    const file = path.join(OUT_DIR, `${slugify(product.title)}.webp`);
    await sharp(Buffer.from(svgFor(product))).webp({ quality: 78, effort: 6 }).toFile(file);
    const { size } = await fs.stat(file);
    console.log(`${path.basename(file)}  ${(size / 1024).toFixed(1)} KB`);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
