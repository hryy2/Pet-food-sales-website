// Draws the site logo, the icons and the two status pictures, in the flat
// style and colours of the product packaging:
//   Frontend/public/images/icons/*.svg   logo, header and category icons,
//                                        404 page and order confirmation
//   Frontend/public/logo.ico             browser tab icon (16, 32, 48px)
//   Frontend/public/logo192.png, logo512.png  app icons
// The files are committed, so this only needs to run again after a change:
//
//   node scripts/generate-icons.js
const path = require("path");
const fs = require("fs/promises");
const sharp = require("sharp");
const { paw } = require("./packaging-art");

const PUBLIC = path.join(__dirname, "..", "..", "Frontend", "public");
const ICONS = path.join(PUBLIC, "images", "icons");

const NAVY = "#002855";
const BLUE = "#1f4e79";
const SOFT = "#dbe7f3";
const ORANGE = "#f2a541";
const CREAM = "#fff3dc";
const PLUM = "#7a3e65";
const PINK = "#f6c1d4";
const GREEN = "#2e7d5b";
const YELLOW = "#ffd166";
const RUST = "#b5532c";

const svg = (width, height, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>\n`
    .replace(/\s*\n\s*/g, "\n");

// A heart that fills a 100x100 box.
const heart = (fill) =>
  `<path d="M50 92 C6 62 4 38 8 26 C13 10 38 6 50 26 C62 6 87 10 92 26 C96 38 94 62 50 92 Z" fill="${fill}"/>`;

const logo = `${heart(ORANGE)}${paw(50, 50, 0.72, CREAM)}`;

const FILES = {
  logo: svg(100, 100, logo),

  // Header icons, shown on the dark blue bar.
  wishlist: svg(100, 100, heart(PINK)),
  cart: svg(
    100,
    100,
    `<path d="M6 16 H20 L33 68 H82" fill="none" stroke="${SOFT}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M25 26 H94 L84 58 H33 Z" fill="${ORANGE}"/>
    <circle cx="41" cy="84" r="8" fill="${SOFT}"/><circle cx="75" cy="84" r="8" fill="${SOFT}"/>`
  ),
  user: svg(
    100,
    100,
    `<circle cx="50" cy="30" r="21" fill="${SOFT}"/>
    <path d="M10 92 C10 68 26 57 50 57 C74 57 90 68 90 92 Z" fill="${SOFT}"/>`
  ),

  // Category buttons.
  "dog-food": svg(
    100,
    100,
    `<circle cx="30" cy="38" r="10" fill="${RUST}"/><circle cx="50" cy="28" r="11" fill="${RUST}"/><circle cx="70" cy="38" r="10" fill="${RUST}"/>
    <circle cx="41" cy="42" r="10" fill="#cf7146"/><circle cx="60" cy="42" r="10" fill="#cf7146"/>
    <path d="M12 52 H88 L80 84 Q78 90 72 90 H28 Q22 90 20 84 Z" fill="${BLUE}"/>
    <rect x="6" y="45" width="88" height="11" rx="5.5" fill="${ORANGE}"/>
    ${paw(50, 74, 0.42, "#ffffff")}`
  ),
  "cat-food": svg(
    100,
    100,
    `<path d="M22 14 Q22 6 30 6 H70 Q78 6 78 14 L84 86 Q84 94 76 94 H24 Q16 94 16 86 Z" fill="${PLUM}"/>
    <path d="M22 15 V14 Q22 6 30 6 H70 Q78 6 78 14 V15 Z" fill="#000000" opacity="0.2"/>
    <path d="M17 76 H83 L84 86 Q84 94 76 94 H24 Q16 94 16 86 Z" fill="${PINK}"/>
    <path d="M28 46 Q44 28 62 43 L74 34 V58 L62 49 Q44 64 28 46 Z" fill="${PINK}"/>
    <circle cx="39" cy="44" r="2.8" fill="${PLUM}"/>`
  ),
  "dog-toy": svg(
    100,
    100,
    `<circle cx="50" cy="50" r="42" fill="${GREEN}"/>
    <path d="M22 18.7 Q42 50 22 81.3 A42 42 0 0 1 22 18.7 Z" fill="${YELLOW}"/>
    <path d="M78 18.7 Q58 50 78 81.3 A42 42 0 0 0 78 18.7 Z" fill="${YELLOW}"/>
    ${paw(50, 52, 0.4, "#ffffff")}`
  ),
  "cat-toy": svg(
    100,
    100,
    `<path d="M80 70 C98 66 98 44 84 42 C72 40 70 24 84 18" fill="none" stroke="${PINK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M6 72 C16 48 34 36 54 36 C76 36 88 54 86 78 H12 Q4 78 6 72 Z" fill="#3d5a98"/>
    <circle cx="44" cy="38" r="14" fill="#3d5a98"/><circle cx="44" cy="38" r="8" fill="${PINK}"/>
    <circle cx="26" cy="60" r="3.4" fill="#ffffff"/><circle cx="7" cy="73" r="5" fill="${PINK}"/>`
  ),

  // 404 page: the zero is a ring with a paw.
  "not-found": svg(
    600,
    320,
    `<ellipse cx="300" cy="296" rx="250" ry="12" fill="#000000" opacity="0.07"/>
    <g fill="none" stroke="${BLUE}" stroke-width="38" stroke-linecap="round" stroke-linejoin="round">
      <path d="M118 50 L30 194 H156 M118 134 V262"/><path d="M532 50 L444 194 H570 M532 134 V262"/>
    </g>
    <circle cx="300" cy="156" r="88" fill="${SOFT}" stroke="${ORANGE}" stroke-width="32"/>
    ${paw(300, 162, 1.7, BLUE)}`
  ),

  "order-placed": svg(
    240,
    240,
    `<circle cx="120" cy="120" r="112" fill="#d9efe4"/><circle cx="120" cy="120" r="84" fill="${GREEN}"/>
    <path d="M82 124 L109 150 L160 94" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
};

// The logo on a square, with an optional background colour.
const appIcon = (size, share, background) => {
  const scale = (size * share) / 100;
  const offset = (size - size * share) / 2;
  const back = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : "";
  const source = svg(size, size, `${back}<g transform="translate(${offset} ${offset}) scale(${scale})">${logo}</g>`);
  return sharp(Buffer.from(source)).png({ compressionLevel: 9 }).toBuffer();
};

// An .ico file is a small directory followed by one PNG per size.
const ico = (images) => {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + i * 16;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
};

(async () => {
  await fs.mkdir(ICONS, { recursive: true });
  for (const [name, source] of Object.entries(FILES)) await fs.writeFile(path.join(ICONS, `${name}.svg`), source);
  for (const size of [192, 512]) await fs.writeFile(path.join(PUBLIC, `logo${size}.png`), await appIcon(size, 0.7, NAVY));
  const tabIcons = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await appIcon(size, 1) })));
  await fs.writeFile(path.join(PUBLIC, "logo.ico"), ico(tabIcons));
  console.log(`Wrote ${Object.keys(FILES).length} SVG files, 2 app icons and logo.ico`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
