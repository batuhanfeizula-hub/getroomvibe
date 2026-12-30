/* =========================================================
   GetRoomVibe — static site server + secure Stripe Checkout
   ---------------------------------------------------------
   No external dependencies. Requires Node.js 18+.
   Run:   node server/server.js   (or: npm start)
   Env:   copy .env.example to .env and fill in your keys.

   Security notes:
   - STRIPE_SECRET_KEY is read only on the server and is
     never sent to the browser.
   - Plan prices are defined here on the server. The browser
     only sends a plan key, so prices cannot be tampered with.
   - The 30-day free trial is shown in the UI only when
     TRIAL_DAYS is set above 0 in the server configuration.
   ========================================================= */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

/* ---------- Load .env (simple parser, no dependencies) ---------- */
(function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
})();

const PORT = Number(process.env.PORT || 3000);
const SITE_URL = (process.env.SITE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const TRIAL_DAYS = Math.max(0, Math.floor(Number(process.env.TRIAL_DAYS || 0)));
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY || '';

/* ---------- Plan catalogue (server-side source of truth) ---------- */
const PLANS = {
  starter: { name: 'Starter', price: 250, blurb: 'Up to 5 pages, custom design, mobile-first build, basic SEO.' },
  professional: { name: 'Professional', price: 350, blurb: 'Up to 10 pages, direct booking integration, advanced SEO, analytics.' },
  business: { name: 'Business', price: 400, blurb: 'Unlimited pages, two languages, restaurant/spa/events pages, reports.' },
  enterprise: { name: 'Enterprise', price: 600, blurb: 'Multi-property architecture, custom integrations, SEO strategy, priority support.' }
};
const CURRENCY = 'usd';

/* ---------- Helpers ---------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(data)
  });
  res.end(data);
}

function readBody(req, limit = 20000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(new Error('Payload too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* ---------- API: public configuration ---------- */
function handleConfig(req, res) {
  sendJson(res, 200, {
    stripeEnabled: Boolean(STRIPE_SECRET_KEY),
    publishableKey: STRIPE_PUBLISHABLE_KEY || null,
    trialDays: TRIAL_DAYS,
    currency: CURRENCY,
    plans: Object.keys(PLANS).map((key) => ({ key, name: PLANS[key].name, price: PLANS[key].price }))
  });
}

/* ---------- API: create a Stripe Checkout Session ---------- */
async function handleCheckout(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });

  let payload;
  try {
    payload = JSON.parse((await readBody(req)) || '{}');
  } catch (err) {
    return sendJson(res, 400, { error: 'Invalid request body.' });
  }

  const planKey = String(payload.plan || '').toLowerCase();
  const plan = PLANS[planKey];
  if (!plan) return sendJson(res, 400, { error: 'Please choose a valid plan.' });

  const email = String(payload.email || '').trim().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return sendJson(res, 400, { error: 'Please provide a valid email address.' });
  }
  const name = String(payload.name || '').trim().slice(0, 120);
  const company = String(payload.company || '').trim().slice(0, 160);

  if (!STRIPE_SECRET_KEY) {
    return sendJson(res, 503, {
      error: 'Online payment is not configured yet. Add STRIPE_SECRET_KEY to the server environment to enable Stripe Checkout.',
      code: 'STRIPE_NOT_CONFIGURED'
    });
  }

  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('customer_email', email);
  params.set('allow_promotion_codes', 'true');
  params.set('success_url', `${SITE_URL}/checkout.html?status=success&plan=${encodeURIComponent(planKey)}`);
  params.set('cancel_url', `${SITE_URL}/checkout.html?status=cancelled&plan=${encodeURIComponent(planKey)}`);
  params.set('line_items[0][quantity]', '1');
  params.set('line_items[0][price_data][currency]', CURRENCY);
  params.set('line_items[0][price_data][unit_amount]', String(plan.price * 100));
  params.set('line_items[0][price_data][recurring][interval]', 'month');
  params.set('line_items[0][price_data][product_data][name]', `GetRoomVibe — ${plan.name} Plan`);
  params.set('line_items[0][price_data][product_data][description]', plan.blurb);
  params.set('metadata[plan]', planKey);
  if (company) params.set('metadata[company]', company);
  if (name) params.set('subscription_data[metadata][customer_name]', name);
  params.set('subscription_data[metadata][plan]', planKey);
  if (TRIAL_DAYS > 0) params.set('subscription_data[trial_period_days]', String(TRIAL_DAYS));

  try {
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Stripe-Version': '2024-06-20'
      },
      body: params.toString()
    });
    const session = await stripeRes.json();
    if (!stripeRes.ok) {
      console.error('[stripe] checkout session failed:', session.error && session.error.message);
      return sendJson(res, 502, { error: 'Stripe could not create the checkout session. Please check the server keys and try again.' });
    }
    return sendJson(res, 200, { url: session.url, id: session.id });
  } catch (err) {
    console.error('[stripe] request error:', err.message);
    return sendJson(res, 502, { error: 'Could not reach Stripe. Please try again shortly.' });
  }
}

/* ---------- Static files ---------- */
function serveStatic(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Method not allowed');
  }

  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch (err) { res.writeHead(400); return res.end('Bad request'); }

  if (pathname === '/') pathname = '/index.html';

  // Keep server-side and source files private
  const blocked = ['/server/', '/src/', '/tools/', '/.env', '/.git', '/package-lock.json'];
  if (blocked.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }

  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // Friendly 404 page if available
      const notFound = path.join(ROOT, '404.html');
      if (fs.existsSync(notFound)) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(fs.readFileSync(notFound));
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const cache = (ext === '.html' || ext === '.css' || ext === '.js') ? 'no-cache' : 'public, max-age=604800';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------- Router ---------- */
const server = http.createServer((req, res) => {
  const pathname = (req.url || '').split('?')[0];

  if (pathname === '/api/config') return handleConfig(req, res);
  if (pathname === '/api/checkout') return handleCheckout(req, res);
  if (pathname === '/api/health') return sendJson(res, 200, { ok: true, stripeEnabled: Boolean(STRIPE_SECRET_KEY), trialDays: TRIAL_DAYS });

  return serveStatic(req, res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`GetRoomVibe running at ${SITE_URL}`);
  console.log(`Stripe Checkout: ${STRIPE_SECRET_KEY ? 'ENABLED' : 'not configured (set STRIPE_SECRET_KEY in .env)'}`);
  console.log(`Free trial: ${TRIAL_DAYS > 0 ? TRIAL_DAYS + ' days' : 'disabled'}`);
});
