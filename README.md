# 👁️ Drishti Eyewear — POC Documentation

> **drishti** (दृष्टि) — Sanskrit for *vision* / *sight*  
> Sri Lanka's first premium online eyewear platform with AR try-on.

---

## 🎨 Brand Identity

| Element | Value |
|---|---|
| **Brand Name** | **Drishti** (दृष्टि) |
| **Tagline** | *See Beautifully* |
| **Origin** | Sanskrit — means "vision" or "sight"; sounds beautiful in Sinhala/Tamil context |
| **Color Palette** | Obsidian `#0D1117` · Gold `#D4AF37` · Ivory `#F0EDE4` |
| **Tone** | Luxury, refined, Sri Lankan-rooted, aspirational |
| **Fonts** | Cormorant Garamond (display) + DM Sans (body) |
| **Logo** | SVG eye/lens mark with lotus petal accents + wordmark |

### Why "Drishti"?
- Pronounceable in both Sinhala and Tamil
- Universally understood meaning (vision)
- Premium Sanskrit origin = luxury positioning
- No trademark conflicts in Sri Lanka
- Memorable 2-syllable name

---

## 🏗️ Architecture

```
drishti/              ← React frontend (CRA)
  src/
    App.js            ← Router setup
    context/          ← CartContext (localStorage)
    data/products.js  ← Catalogue (6 frames, 5 lens types)
    components/
      Navbar.js       ← With custom cursor + brand logo
      ProductCard.js  ← Frame card with color picker
      FrameSVG.js     ← SVG frame renderer (5 shapes)
    pages/
      HomePage.js     ← Hero, featured, how-it-works
      ShopPage.js     ← Filterable catalogue
      ProductPage.js  ← Frame detail + lens + prescription
      ARTryOnPage.js  ← WebRTC camera + canvas overlay
      CartPage.js     ← Cart with qty controls
      CheckoutPage.js ← 3-step checkout + Stripe
      OrderSuccessPage.js

drishti-backend/      ← Node.js + Express API
  src/
    server.js         ← Express app + middleware
    routes/
      orders.js       ← Order creation + prescription upload
      payment.js      ← Stripe PaymentIntent + webhook
  uploads/prescriptions/  ← Uploaded prescription files
```

---

## 🚀 Quick Start

### Frontend
```bash
cd drishti
npm install
# Edit src/pages/CheckoutPage.js → set STRIPE_KEY to your pk_test_...
npm start
# → http://localhost:3000
```

### Backend
```bash
cd drishti-backend
npm install
cp .env.example .env
# Fill in your Stripe keys in .env
npm run dev
# → http://localhost:4000
```

---

## 💳 Stripe Setup

1. Create free account at https://stripe.com
2. Dashboard → Developers → API Keys
3. Copy **Publishable key** → paste in `drishti/src/pages/CheckoutPage.js` line: `const STRIPE_KEY = "pk_test_..."`
4. Copy **Secret key** → paste in `drishti-backend/.env`: `STRIPE_SECRET_KEY=sk_test_...`

**Test cards:**
| Card | Result |
|---|---|
| `4242 4242 4242 4242` | ✅ Success |
| `4000 0000 0000 9995` | ❌ Declined |
| Any future date | Expiry |
| Any 3 digits | CVC |

---

## 🔭 AR Try-On — How It Works (POC)

The POC uses **WebRTC + HTML5 Canvas**:

1. User clicks "Enable Camera" → `navigator.mediaDevices.getUserMedia()`
2. Video stream drawn to canvas with **horizontal mirror flip** (selfie mode)
3. Frame SVG path rendered on top using canvas 2D API
4. Frame positioned at center-face heuristic (upper 30% of viewport)
5. User can **drag** to reposition + **+/−** to resize

### For Production AR (Phase 2)
Replace heuristic positioning with **MediaPipe Face Mesh** (Google):
```js
// npm install @mediapipe/face_mesh
import { FaceMesh } from "@mediapipe/face_mesh";
// Gives you 468 facial landmarks
// Key landmarks: #33 (left eye), #263 (right eye), #1 (nose bridge)
// Position glasses precisely using eye landmarks
```

---

## 📋 Prescription Flow

### Upload Mode
- User photos/scans their physical prescription
- File stored in `drishti-backend/uploads/prescriptions/`
- Displayed in order dashboard for optician review
- Order status: `PENDING_RX_VERIFICATION` → `VERIFIED` → `DISPATCHED`

### Manual Entry
- SPH, CYL, AXIS for each eye + PD
- Validated by optician before production
- Stored in order JSON

---

## 🛒 Cart & Order Flow

```
Browse → Select Frame + Color
       → Select Lens Type
       → Add Prescription (upload or manual)
       → Add to Cart
       → Cart Review
       → Checkout Step 1: Delivery Address
       → Checkout Step 2: Card Payment (Stripe)
       → Checkout Step 3: Order Review
       → POST /api/orders (creates order + uploads prescription)
       → POST /api/payment/create-intent (Stripe PaymentIntent)
       → stripe.confirmCardPayment() (frontend)
       → PATCH /api/orders/:id/confirm (mark paid)
       → Order Success page
```

---

## 🌐 Hosting Guide

### Frontend (React) — Vercel (Free)
```bash
cd drishti
npm run build
npx vercel --prod
# → https://drishti.vercel.app
```

### Backend (Node.js) — Railway ($5/mo)
1. Push `drishti-backend/` to GitHub
2. railway.app → New Project → Deploy from GitHub
3. Add environment variables in Railway dashboard
4. Copy Railway URL → update `FRONTEND_URL` in backend `.env`
5. Update `BACKEND_URL` in frontend `CheckoutPage.js`

### Custom Domain
1. Buy `drishti.lk` from domains.lk or namecheap (~$15/yr)
2. Point to Vercel (frontend) and Railway (backend)

### Total Monthly Cost
| Service | Cost |
|---|---|
| Vercel (frontend) | Free |
| Railway (backend) | ~$5/mo |
| Domain (drishti.lk) | ~$15/yr |
| Stripe fees | 2.9% + $0.30/txn |
| **Total** | **~$5/mo** |

---

## 🗺️ Phase 2 Roadmap

| Feature | Tech |
|---|---|
| Real face landmark AR | MediaPipe Face Mesh |
| User accounts + order history | JWT + PostgreSQL |
| Admin dashboard | React + order management |
| Email notifications | SendGrid / NodeMailer |
| SMS delivery updates | Dialog Axiata API |
| Multiple payment methods | Stripe + PayHere (LK) |
| Inventory management | Airtable / Supabase |
| Optician verification portal | Separate admin app |
| Progressive Web App | Service workers |

---

## 🧪 POC Limitations (to fix in Phase 2)

1. **AR**: Heuristic face positioning — should use MediaPipe Face Mesh
2. **Database**: In-memory Map → use PostgreSQL or MongoDB
3. **Auth**: No user accounts yet
4. **Email**: No order confirmation emails
5. **Admin**: No dashboard for managing orders
6. **Inventory**: All frames show as "in stock"

---

*Built with ❤️ for Sri Lanka's first online eyewear revolution.*
