require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// Fail fast if critical env vars are missing.
const REQUIRED_ENV = ["MONGODB_URI", "JWT_SECRET"];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(
    `Missing required environment variables: ${missing.join(", ")}`,
  );
  process.exit(1);
}

const app = express();

// ---- Connect to MongoDB ------------------------------------------------
connectDB();

// ---- Global middleware -------------------------------------------------
app.use(helmet());
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://typhoid-prediction-78tj.onrender.com",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"], // <-- THE FIX
    credentials: false,
  }),
);
app.use(express.json({ limit: "1mb" }));

// ---- Health check ------------------------------------------------------
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "typhoid-demo-backend",
    disclaimer:
      "Synthetic demonstration only. Not for clinical use. " +
      "ML logic is owned by the Flask service.",
  });
});

// ---- Routes ------------------------------------------------------------
app.use("/api/auth", authRoutes);
app.use("/api/predictions", predictionRoutes);

// ---- Error handling (must be last) -------------------------------------
app.use(notFound);
app.use(errorHandler);

// ---- Start -------------------------------------------------------------
const PORT = parseInt(process.env.PORT, 10) || 5001;
app.listen(PORT, () => {
  console.log(`API listening on http://127.0.0.1:${PORT}`);
  console.log(
    `Proxying ML calls to: ${
      process.env.FLASK_API_URL || "http://127.0.0.1:5000"
    }`,
  );
});
