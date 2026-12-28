// Generates the site artwork in the same style as the product packaging:
//   Frontend/public/images/banners/      homepage carousel (wide + mobile crop)
//   Frontend/public/images/illustrations/ empty states and the default avatar
//   Frontend/public/images/og-image.png   preview shown when the link is shared
//   Frontend/public/logo192.png, logo512.png  app icons, from the site logo
// The images are committed, so this only needs to run again after a change:
//
//   node scripts/generate-site-images.js
//
// Banners contain no text: the homepage puts the headline over them as HTML,
// so it stays sharp and readable on every screen size.
const path = require("path");
const fs = require("fs/promises");
const sharp = require("sharp");
const { products } = require("./seed-data");
const { paw, packageArt } = require("./packaging-art");

const FRONTEND = path.join(__dirname, "..", "..", "Frontend");
const PUBLIC = path.join(FRONTEND, "public");

const BANNERS = [
  {
    name: "dog-food",
    background: "#fbe3b5",
    shape: "#f7cf85",
    detail: "#1f4e79",
    titles: ["Tuftly Ocean Fish Wet Food Tray", "Barkwell Free-Range Chicken Kibble", "Snoutsy Puppy Starter Bites"],
  },
  {
    name: "cat-food",
    background: "#ecdcf0",
    shape: "#dcc2e3",
    detail: "#7a3e65",
    titles: ["Mewdle Kitten Chicken Mousse", "Purrfield Salmon & Rice Dry Food", "Tuftly Grain-Free Duck Recipe"],
  },
  {
    name: "dog-toy",
    background: "#cfeadd",
    shape: "#aedcc7",
    detail: "#2e7d5b",
    titles: ["Barkwell Squeaky Hedgehog Plush", "Snoutsy Tug Rope Twist", "Tuftly Treat Puzzle Ball"],
  },
  {
    name: "cat-toy",
    background: "#d5e2f7",
    shape: "#b4cbef",
    detail: "#3d5a98",
    titles: ["Purrfield Catnip Kiwi Plush", "Mewdle Feather Wand Teaser", "Tuftly Ball Track Tower"],
  },
];

const byTitle = (title) => {
  const product = products.find((p) => p.title === title);
  if (!product) throw new Error(`No seed product titled "${title}"`);
  return product;
};

// Draws a package centred on (cx, cy).
const pack = (title, cx, cy, scale, angle = 0) =>
  `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${scale}) translate(-320 -340)">${packageArt(byTitle(title))}</g>`;

const svg = (width, height, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;

const wideBanner = ({ background, shape, detail, titles }) =>
  svg(
    1920,
    640,
    `<rect width="1920" height="640" fill="${background}"/>
    <circle cx="1420" cy="330" r="430" fill="${shape}"/>
    <circle cx="60" cy="640" r="170" fill="${shape}" opacity="0.6"/>
    <g opacity="0.16">${paw(880, 110, 1.3, detail)}${paw(800, 540, 1, detail)}${paw(1850, 120, 1.2, detail)}${paw(640, 60, 0.7, detail)}</g>
    ${pack(titles[0], 1120, 350, 0.84, -8)}
    ${pack(titles[2], 1720, 350, 0.84, 8)}
    ${pack(titles[1], 1420, 325, 1.06)}`
  );

const mobileBanner = ({ background, shape, detail, titles }) =>
  svg(
    800,
    640,
    `<rect width="800" height="640" fill="${background}"/>
    <circle cx="660" cy="340" r="270" fill="${shape}"/>
    <g opacity="0.16">${paw(400, 80, 1.2, detail)}${paw(60, 580, 1, detail)}</g>
    ${pack(titles[1], 625, 350, 0.92, 4)}`
  );

const INK = "#1f4e79";
const SOFT = "#dbe7f3";
const ACCENT = "#f2a541";

// A bowl with a paw on it, seen from the front.
const bowl = (fill) => `
  <path d="M150 300 H450 L420 400 Q416 416 398 416 H202 Q184 416 180 400 Z" fill="${fill}"/>
  <rect x="134" y="284" width="332" height="26" rx="13" fill="${ACCENT}"/>
  ${paw(300, 362, 0.8, "#ffffff")}`;

const ogImage = ({ background, shape, detail, titles }) =>
  svg(
    1200,
    630,
    `<rect width="1200" height="630" fill="${background}"/>
    <circle cx="860" cy="330" r="360" fill="${shape}"/>
    <g opacity="0.16">${paw(110, 110, 1.3, detail)}${paw(480, 560, 1, detail)}</g>
    ${pack(titles[2], 1040, 350, 0.66, 8)}${pack(titles[0], 690, 350, 0.66, -8)}${pack(titles[1], 865, 325, 0.86)}
    <g font-family="DejaVu Sans, Arial, Helvetica, sans-serif" fill="#002855">
      <text x="70" y="300" font-size="76" font-weight="700">Lovepet</text>
      <text x="74" y="360" font-size="30">Food and toys</text>
      <text x="74" y="402" font-size="30">for dogs and cats</text>
    </g>`
  );

const ILLUSTRATIONS = {
  "empty-cart": svg(
    600,
    480,
    `<circle cx="300" cy="230" r="200" fill="${SOFT}"/>
    <ellipse cx="300" cy="440" rx="190" ry="14" fill="#000" opacity="0.08"/>
    <path d="M110 120 H164 L206 322 H436" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M178 160 H482 L446 284 H204 Z" fill="${INK}"/>
    ${paw(328, 224, 1, ACCENT)}
    <circle cx="238" cy="386" r="28" fill="${INK}"/><circle cx="238" cy="386" r="10" fill="#fff"/>
    <circle cx="410" cy="386" r="28" fill="${INK}"/><circle cx="410" cy="386" r="10" fill="#fff"/>`
  ),
  "empty-wishlist": svg(
    600,
    480,
    `<circle cx="300" cy="230" r="200" fill="#fbe6ec"/>
    <ellipse cx="300" cy="440" rx="150" ry="14" fill="#000" opacity="0.08"/>
    <path d="M300 396 C120 280 130 130 222 122 C264 118 290 146 300 172 C310 146 336 118 378 122 C470 130 480 280 300 396 Z" fill="#7a3e65"/>
    ${paw(300, 246, 1.7, "#f6c1d4")}`
  ),
  "no-results": svg(
    600,
    480,
    `<circle cx="300" cy="230" r="200" fill="${SOFT}"/>
    <ellipse cx="300" cy="440" rx="190" ry="14" fill="#000" opacity="0.08"/>
    ${bowl(INK)}
    <circle cx="288" cy="164" r="74" fill="#ffffff" stroke="${INK}" stroke-width="16"/>
    <path d="M342 218 L392 262" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>
    ${paw(288, 170, 0.9, ACCENT)}`
  ),
  avatar: svg(
    240,
    240,
    `<rect width="240" height="240" fill="${SOFT}"/>${paw(120, 126, 2.5, INK)}`
  ),
  "product-placeholder": svg(
    640,
    640,
    `<rect width="640" height="640" fill="#f3efe6"/>${paw(320, 330, 4, "#d8cfbd")}`
  ),
};

const write = async (file, pipeline) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await pipeline.toFile(file);
  const { size } = await fs.stat(file);
  console.log(`${path.relative(PUBLIC, file)}  ${(size / 1024).toFixed(1)} KB`);
};

const webp = (source) => sharp(Buffer.from(source)).webp({ quality: 82, effort: 6 });

(async () => {
  for (const banner of BANNERS) {
    await write(path.join(PUBLIC, "images", "banners", `${banner.name}.webp`), webp(wideBanner(banner)));
    await write(path.join(PUBLIC, "images", "banners", `${banner.name}-mobile.webp`), webp(mobileBanner(banner)));
  }
  await write(
    path.join(PUBLIC, "images", "og-image.png"),
    sharp(Buffer.from(ogImage(BANNERS[0]))).png({ palette: true, compressionLevel: 9 })
  );
  for (const [name, source] of Object.entries(ILLUSTRATIONS)) {
    await write(path.join(PUBLIC, "images", "illustrations", `${name}.webp`), webp(source));
  }
  const logo = path.join(FRONTEND, "src", "assets", "images", "logo.png");
  for (const size of [192, 512]) {
    const inner = Math.round(size * 0.8);
    await write(
      path.join(PUBLIC, `logo${size}.png`),
      sharp({ create: { width: size, height: size, channels: 4, background: "#002855" } })
        .composite([{ input: await sharp(logo).resize(inner, inner).toBuffer() }])
        .png({ compressionLevel: 9 })
    );
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
