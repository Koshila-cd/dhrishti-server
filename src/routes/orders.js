// src/routes/orders.js
const express = require("express");
const multer  = require("multer");
const path    = require("path");
const fs      = require("fs");
const { v4: uuidv4 } = require("uuid");
const router  = express.Router();

// ─── UPLOAD CONFIG ───
const uploadDir = path.join(__dirname, "../../uploads/prescriptions");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `rx-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error("Only JPG, PNG, WEBP, PDF allowed"));
  },
});

// ─── IN-MEMORY ORDER STORE (Replace with DB in production) ───
const orders = new Map();

// ─── CREATE ORDER ───
// POST /api/orders
router.post("/", upload.single("prescriptionFile"), async (req, res) => {
  try {
    const body = req.body;
    const orderId = "DRS-" + uuidv4().slice(0, 8).toUpperCase();

    // Parse items
    let items;
    try {
      items = JSON.parse(body.items || "[]");
    } catch {
      return res.status(400).json({ error: "Invalid items format" });
    }

    // Build prescription data
    const prescription = {
      mode: body.prescriptionMode || "none",
      filePath: req.file ? `/uploads/prescriptions/${req.file.filename}` : null,
      fileName: req.file ? req.file.originalname : null,
      manual: body.prescriptionMode === "manual" ? {
        right: { sph: body.sph_r, cyl: body.cyl_r, axis: body.axis_r },
        left:  { sph: body.sph_l, cyl: body.cyl_l, axis: body.axis_l },
        pd: body.pd,
      } : null,
      verified: false,
    };

    const order = {
      orderId,
      status: "PENDING_PAYMENT",
      createdAt: new Date().toISOString(),
      customer: {
        firstName: body.firstName,
        lastName:  body.lastName,
        email:     body.email,
        phone:     body.phone,
      },
      delivery: {
        address:    body.address,
        city:       body.city,
        district:   body.district,
        postalCode: body.postalCode,
      },
      items,
      prescription,
      totals: {
        subtotal: parseFloat(body.subtotal || 0),
        delivery: 0,
        total:    parseFloat(body.total || 0),
      },
    };

    orders.set(orderId, order);
    console.log(`\n📦 New order created: ${orderId}`);
    console.log(`   Customer: ${order.customer.firstName} ${order.customer.lastName}`);
    console.log(`   Items: ${items.length}`);
    console.log(`   Total: Rs. ${order.totals.total.toLocaleString()}`);
    if (req.file) console.log(`   Prescription uploaded: ${req.file.filename}`);

    res.status(201).json({
      orderId,
      status: order.status,
      amountInCents: Math.round(order.totals.total * 100),
      message: "Order created. Complete payment to confirm.",
    });

  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── CONFIRM ORDER AFTER PAYMENT ───
// PATCH /api/orders/:orderId/confirm
router.patch("/:orderId/confirm", (req, res) => {
  const order = orders.get(req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });

  order.status = "PAID";
  order.paymentIntentId = req.body.paymentIntentId;
  order.paidAt = new Date().toISOString();
  orders.set(req.params.orderId, order);

  console.log(`\n✅ Order CONFIRMED: ${order.orderId}`);
  res.json({ orderId: order.orderId, status: order.status });
});

// ─── GET ORDER ───
// GET /api/orders/:orderId
router.get("/:orderId", (req, res) => {
  const order = orders.get(req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  // Strip sensitive path info
  const safe = { ...order, prescription: { ...order.prescription, filePath: undefined } };
  res.json(safe);
});

// ─── LIST ORDERS (admin) ───
// GET /api/orders
router.get("/", (req, res) => {
  const list = Array.from(orders.values())
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 50);
  res.json({ orders: list, total: orders.size });
});

module.exports = router;
