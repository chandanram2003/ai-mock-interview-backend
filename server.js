import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";

// Ensure .env is always loaded regardless of current working directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config(); // fallback

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Root health check endpoint
app.get("/", (req, res) =>
  res.json({ message: "Mock Interview API ✅", status: "online" })
);

app.get("/api/health", (req, res) => {
  const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
  const state = mongoose.connection.readyState;
  res.json({
    status: "ok",
    database: dbStates[state] || "unknown",
    port: process.env.PORT || 5000,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/interview", interviewRoutes);

// Global Express Error Handler
app.use((err, req, res, next) => {
  console.error("❌ Express Route Error:", err.stack || err.message);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
  });
});

const PORT = parseInt(process.env.PORT, 10) || 5000;

// Start Express server
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} (http://localhost:${PORT})`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n❌ Error: Port ${PORT} is already in use by another process!`);
    console.error(`👉 Solutions:`);
    console.error(`   1. Close any running node terminal / process using port ${PORT}`);
    console.error(`   2. Or run: npx kill-port ${PORT}`);
    console.error(`   3. Or change PORT in Backend/.env (e.g. PORT=5001)\n`);
  } else {
    console.error("❌ Server error:", err.message);
  }
});

// Connect to MongoDB asynchronously
if (!process.env.MONGO_URI) {
  console.error("❌ DB Error: MONGO_URI is missing in .env! Please define MONGO_URI in Backend/.env");
} else {
  mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    })
    .then(() => {
      console.log("✅ MongoDB connected successfully");
    })
    .catch((err) => {
      console.error("❌ MongoDB Connection Error:", err.message);
      console.error("👉 If using MongoDB Atlas, check your network and IP whitelist (Network Access -> Allow 0.0.0.0/0).");
    });
}

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err?.message || err);
});

export default app;
