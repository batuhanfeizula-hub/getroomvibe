# GetRoomVibe — Premium 3D Website

A luxury, fully responsive website for **GetRoomVibe**, a web design studio for hotels, resorts and boutique properties.

The site is plain HTML, CSS and JavaScript, plus one small Node.js server that handles secure Stripe Checkout. There are no external npm dependencies.

## What is inside

| Path | What it is |
| --- | --- |
| `index.html` | Home page with the interactive 3D hero |
| `services.html` | Services in detail |
| `portfolio.html` | Portfolio with filterable hotel mockups |
| `about.html` | About the studio |
| `pricing.html` | Four monthly plans, comparison table and FAQ |
| `register.html` | Account registration form |
| `checkout.html` | Order summary and secure checkout |
| `contact.html` | Contact form |
| `terms.html`, `privacy.html` | Legal pages |
| `404.html` | Not-found page |
| `css/style.css` | All styles (black, champagne gold, warm white) |
| `js/main.js` | Navigation, animations, forms, checkout logic |
| `js/hero3d.js` | The Three.js 3D scene (floating gold arches, glass tower, rings, gold dust) |
| `vendor/` | Three.js library (local copy, no CDN needed for 3D) |
| `assets/img/` | Optimised photography |
| `server/server.js` | Static server + `/api/config` + `/api/checkout` (Stripe) |
| `src/` + `tools/build.js` | Page sources and the tiny build script |
| `.env.example` | Configuration template — copy to `.env` |

## Run it

You need Node.js 18 or newer. In this folder run:

```bash
npm start
```

Then open <http://localhost:3000>.

## Edit the pages

The HTML pages in the root are generated from `src/pages/*.html` with the shared header and footer in `src/partials/`. After you change something in `src/`, run:

```bash
npm run build
```

If you change `css/style.css` or `js/*.js`, also increase `VERSION` in `tools/build.js` so browsers load the new files.

## Enable Stripe payments

1. Copy `.env.example` to `.env`.
2. In the Stripe Dashboard (Developers → API keys) copy your **secret key** and put it in `.env`:

   ```
   STRIPE_SECRET_KEY=sk_live_...
   ```

3. Set `SITE_URL` to your public address, for example `https://getroomvibe.com`.
4. Restart the server (`npm start`).

How it works:

- The browser only sends the **plan name** (for example `professional`) to `/api/checkout`.
- The server holds the real prices and the secret key. Keys never reach the browser.
- The server creates a Stripe Checkout Session (subscription, monthly, USD) and returns Stripe's hosted page URL.
- The customer enters card details on Stripe's page. GetRoomVibe never sees card data.
- Stripe returns the customer to `checkout.html?status=success` (or `cancelled`).

### 30-day free trial

The trial is shown on the Pricing and Checkout pages **only when the checkout configuration supports it**. To turn it on, set in `.env`:

```
TRIAL_DAYS=30
```

Set `TRIAL_DAYS=0` to hide it. When enabled, Stripe also applies `trial_period_days` to the subscription.

## Publish as a website and Android app

- `render.yaml` is a ready Render.com blueprint (Node web service, `TRIAL_DAYS=30`, `SITE_URL=https://getroomvibe.com`). Add `STRIPE_SECRET_KEY` in the Render dashboard.
- The site is a PWA: `manifest.webmanifest`, `sw.js` (registered in `js/main.js`) and icons in `assets/icons/` (made with `tools/make-icons.py`).
- `.well-known/assetlinks.json` must hold the fingerprint that PWABuilder gives you, so the Android app opens full-screen without a browser bar.
- `tools/make-feature-graphic.py` builds the 1024x500 Google Play feature graphic from the hero photo.
- A step-by-step launch plan (in Bulgarian) is in `files/plan-google-play.md`.

## Before going live

- Replace the sample portfolio names, numbers and contact details with your real ones.
- Connect a real email service for the contact form (for now messages are saved in the visitor's browser only).
- Review `terms.html` and `privacy.html` with a qualified legal professional.
- Add your production domain to `sitemap.xml`, `robots.txt` and the canonical links.
- Deploy the whole folder to any Node.js host (Render, Railway, Fly.io, a VPS) and set the environment variables there.

## Photo credits

Photography from Unsplash, stored locally in `assets/img/`.
