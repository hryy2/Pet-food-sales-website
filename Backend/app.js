const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const { corsOptions } = require("./config/cors");

const authRouter = require("./routes/authRoutes");
const productRouter = require("./routes/productRoutes");
const productCategoryRouter = require("./routes/productCategoryRoutes");
const brandRouter = require("./routes/brandRoutes");
const enquiryRouter = require("./routes/enqRoutes");
const { notFound, errorHandler } = require("./middlewares/errrorHandler");

const app = express();

// Behind a reverse proxy (Render, Vercel, Nginx) so req.ip is the client address.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}
app.use(cors(corsOptions));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use("/api/user", authRouter);
app.use("/api/product", productRouter);
app.use("/api/productCategory", productCategoryRouter);
app.use("/api/brand", brandRouter);
app.use("/api/enquiry", enquiryRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
