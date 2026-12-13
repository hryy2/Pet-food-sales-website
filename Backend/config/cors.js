// Only origins listed in CLIENT_URL (comma-separated) may call the API from a browser.
// Requests without an Origin header (curl, server-to-server, health checks) are allowed.
const allowedOrigins = () => {
  const configured = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (configured.length === 0 && process.env.NODE_ENV !== "production") {
    return ["http://localhost:3000"];
  }
  return configured;
};

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins().includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
};

module.exports = { corsOptions, allowedOrigins };
