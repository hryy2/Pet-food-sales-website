const os = require("os");
const path = require("path");
const fs = require("fs/promises");
const multer = require("multer");
const sharp = require("sharp");
const httpError = require("../utils/httpError");

// Uploads are staged in the OS temp dir (writable on serverless hosts too)
// and removed once they have been sent to Cloudinary.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, os.tmpdir()),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `upload-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const multerFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(httpError(400, "Unsupported file format"), false);
  }
};

const uploadPhoto = multer({
  storage,
  fileFilter: multerFilter,
  limits: { fileSize: 1000000 },
});

// Resizes every uploaded image to a 300x300 JPEG and points file.path at the
// resized copy, deleting the original.
const productImgResize = async (req, res, next) => {
  if (!req.files || req.files.length === 0) return next();
  const results = await Promise.allSettled(
    req.files.map(async (file) => {
      const original = file.path;
      file.path = `${original}-300.jpeg`;
      try {
        await sharp(original).resize(300, 300).toFormat("jpeg").jpeg({ quality: 90 }).toFile(file.path);
      } finally {
        await fs.unlink(original).catch(() => {});
      }
    })
  );
  if (results.every((result) => result.status === "fulfilled")) return next();
  // Nothing will be sent to Cloudinary, so the copies that did work must go too.
  await Promise.all(req.files.map((file) => fs.unlink(file.path).catch(() => {})));
  next(httpError(400, "One of the files is not a valid image"));
};

module.exports = { uploadPhoto, productImgResize };
