const notFound = (req, res, next) => {
  const error = new Error(`Not Found: ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Maps well-known Mongoose/Mongo errors to client errors instead of a 500.
const statusFromError = (err, res) => {
  if (res.statusCode && res.statusCode >= 400) return res.statusCode;
  if (err.status && err.status >= 400 && err.status < 600) return err.status;
  if (err.name === "CastError" || err.name === "ValidationError") return 400;
  if (err.code === 11000) return 409;
  if (err.type === "entity.parse.failed") return 400;
  // Upload limits: file too large, too many files, wrong field name.
  if (err.name === "MulterError") return 400;
  return 500;
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = statusFromError(err, res);
  const isDev = process.env.NODE_ENV === "development";

  let message = err.message;
  if (err.code === 11000) {
    message = `${Object.keys(err.keyValue || {}).join(", ") || "Value"} already in use`;
  } else if (statusCode >= 500 && !isDev) {
    // Never leak internal error details in production.
    message = "Internal server error";
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error(err);
  }

  res.status(statusCode).json({
    message,
    ...(isDev ? { stack: err.stack } : {}),
  });
};

module.exports = { errorHandler, notFound };
