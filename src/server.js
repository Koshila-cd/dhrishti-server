// src/server.js — Drishti Eyewear Backend
require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const path     = require("path");
const ordersRouter = require("./routes/orders");
const paymentRouter = require("./routes/payment");

const app = express();

// ─── MIDDLEWARE ───
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));

// Raw body for Stripe webhooks (must come BEFORE express.json)
app.use("/api/payment/webhook", express.raw({ type: "application/json" }));
app.use(express.json({ limit: "10mb" }));

// Static uploads
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ─── ROUTES ───
app.use("/api/orders", ordersRouter);
app.use("/api/payment", paymentRouter);

// Health check
app.get("/health", (req, res) => res.json({
  status: "ok",
  service: "Drishti Eyewear API",
  version: "1.0.0",
  timestamp: new Date().toISOString(),
}));

// 404
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Error handler
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n🔭 Drishti API running on http://localhost:${PORT}`);
  console.log(`   Stripe mode: ${process.env.STRIPE_SECRET_KEY?.startsWith("sk_live") ? "🟢 LIVE" : "🟡 TEST"}\n`);
});
