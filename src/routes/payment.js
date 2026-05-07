// src/routes/payment.js
const express = require("express");
const stripe  = require("stripe")(process.env.STRIPE_SECRET_KEY);
const router  = express.Router();

// ─── CREATE PAYMENT INTENT ───
// POST /api/payment/create-intent
router.post("/create-intent", async (req, res) => {
  const { orderId, amount, currency = "lkr", customerEmail, items } = req.body;

  if (!amount || amount < 100) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount),  // already in cents/smallest unit
      currency,
      metadata: {
        orderId: orderId || "pending",
        items: JSON.stringify(items?.map((i) => `${i.name} (${i.color})`)),
      },
      description: `Drishti Eyewear — Order ${orderId}`,
      receipt_email: customerEmail,
      automatic_payment_methods: { enabled: true },
    });

    res.json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id });

  } catch (err) {
    console.error("Stripe error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── WEBHOOK ───
// POST /api/payment/webhook
router.post("/webhook", async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("Webhook signature error:", err.message);
    return res.status(400).send(`Webhook error: ${err.message}`);
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const pi = event.data.object;
      console.log(`\n💰 Payment SUCCEEDED`);
      console.log(`   Amount: Rs. ${(pi.amount / 100).toLocaleString()}`);
      console.log(`   Order: ${pi.metadata.orderId}`);
      console.log(`   Email: ${pi.receipt_email}`);
      // TODO: mark order as PAID in database, trigger fulfillment email
      break;
    }
    case "payment_intent.payment_failed": {
      const pi = event.data.object;
      console.log(`\n❌ Payment FAILED — Order: ${pi.metadata.orderId}`);
      break;
    }
    default:
      console.log(`Webhook event: ${event.type}`);
  }

  res.json({ received: true });
});

module.exports = router;
