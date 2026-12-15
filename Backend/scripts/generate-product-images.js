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

const OUT_DIR = path.join(__dirname, "..", "..", "Frontend", "public", "images", "products");
const SIZE = 640;

// One colour scheme per brand so a brand's products look like a range.
const BRAND_THEME = {
  Barkwell: { main: "#1f4e79", accent: "#f2a541" },
  Purrfield: { main: "#7a3e65", accent: "#f6c1d4" },
  Snoutsy: { main: "#2e7d5b", accent: "#ffd166" },
  Tuftly: { main: "#b5532c", accent: "#ffe0b2" },
  Mewdle: { main: "#3d5a98", accent: "#a8e6cf" },
};

const CATEGORY_BACKGROUND = {
  "Dog Food": "#f3efe6",
  "Cat Food": "#f1eef6",
  "Dog Toy": "#e9f3ef",
  "Cat Toy": "#eef2f8",
};

const escapeXml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

// Splits text into lines of at most `max` characters, breaking on spaces.
const wrap = (text, max) => {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const paw = (cx, cy, scale, fill) => `
  <g transform="translate(${cx} ${cy}) scale(${scale})" fill="${fill}">
    <ellipse cx="0" cy="14" rx="22" ry="18"/>
    <ellipse cx="-24" cy="-12" rx="9" ry="12"/>
    <ellipse cx="-8" cy="-26" rx="9" ry="12"/>
    <ellipse cx="10" cy="-26" rx="9" ry="12"/>
    <ellipse cx="26" cy="-12" rx="9" ry="12"/>
  </g>`;

const svgFor = (product) => {
  const theme = BRAND_THEME[product.brand];
  const background = CATEGORY_BACKGROUND[product.category];
  const isFood = product.category.endsWith("Food");
  // Brand name is the first word of the title; show the rest as the product name.
  const name = product.title.startsWith(product.brand)
    ? product.title.slice(product.brand.length).trim()
    : product.title;
  const nameLines = wrap(name, 15).slice(0, 3);
  const font = "DejaVu Sans, Arial, Helvetica, sans-serif";

  // Package body: a stand-up pouch for food, a box with a window for toys.
  const body = isFood
    ? `<path d="M170 120 Q170 96 194 96 L446 96 Q470 96 470 120 L486 548 Q488 572 462 572 L178 572 Q152 572 154 548 Z" fill="${theme.main}"/>
       <rect x="170" y="96" width="300" height="26" rx="10" fill="#000" opacity="0.18"/>
       <path d="M154 470 L486 470 L486 548 Q488 572 462 572 L178 572 Q152 572 154 548 Z" fill="${theme.accent}"/>`
    : `<rect x="150" y="110" width="340" height="460" rx="24" fill="${theme.main}"/>
       <rect x="190" y="330" width="260" height="150" rx="18" fill="#ffffff" opacity="0.92"/>
       <rect x="150" y="500" width="340" height="70" rx="0" fill="${theme.accent}"/>
       <rect x="150" y="540" width="340" height="30" rx="24" fill="${theme.accent}"/>`;

  const nameStartY = isFood ? 262 : 232;
  const nameText = nameLines
    .map(
      (line, i) =>
        `<text x="320" y="${nameStartY + i * 38}" text-anchor="middle" font-family="${font}" font-size="30" font-weight="700" fill="#ffffff">${escapeXml(line)}</text>`
    )
    .join("");

  const icon = isFood ? paw(320, 400, 1.5, theme.accent) : paw(320, 410, 1.6, theme.main);
  const footerY = isFood ? 530 : 545;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 640 640">
  <rect width="640" height="640" fill="${background}"/>
  <ellipse cx="320" cy="590" rx="210" ry="22" fill="#000" opacity="0.08"/>
  ${body}
  <text x="320" y="${isFood ? 182 : 178}" text-anchor="middle" font-family="${font}" font-size="38" font-weight="800" letter-spacing="1" fill="${theme.accent}">${escapeXml(product.brand.toUpperCase())}</text>
  <rect x="250" y="${isFood ? 196 : 192}" width="140" height="4" rx="2" fill="${theme.accent}"/>
  ${nameText}
  ${icon}
  <text x="320" y="${footerY}" text-anchor="middle" font-family="${font}" font-size="24" font-weight="700" fill="${theme.main}">${escapeXml(product.category.toUpperCase())}</text>
</svg>`;
};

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
