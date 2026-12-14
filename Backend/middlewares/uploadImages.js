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
  try {
    await Promise.all(
      req.files.map(async (file) => {
        const resizedPath = `${file.path}-300.jpeg`;
        await sharp(file.path).resize(300, 300).toFormat("jpeg").jpeg({ quality: 90 }).toFile(resizedPath);
        await fs.unlink(file.path).catch(() => {});
        file.path = resizedPath;
      })
    );
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { uploadPhoto, productImgResize };
