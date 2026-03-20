const https = require('https');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_FAMILY_PRICE_ID = process.env.STRIPE_FAMILY_PRICE_ID || '';
const STRIPE_FAMILY_PLUS_PRICE_ID = process.env.STRIPE_FAMILY_PLUS_PRICE_ID || '';

/**
 * Generic HTTPS POST helper — returns { status, data }.
 */
function httpsPost(hostname, path, headers, bodyStr) {
  return new Promise((resolve, reject) => {
    const bodyBytes = Buffer.from(bodyStr, 'utf8');
    const options = {
      hostname,
      path,
      method: 'POST',
      headers: {
        ...headers,
        'Content-Length': bodyBytes.length,
      },
    };

    const req = https.request(options, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ status: res.statusCode, data: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, data: raw });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(15000, () => req.destroy(new Error('Stripe request timed out')));
    req.write(bodyBytes);
    req.end();
  });
}

/**
 * Generic HTTPS GET helper — returns { status, data }.
 */
function httpsGet(hostname, path, headers) {
  return new Promise((resolve, reject) => {
    const options = { hostname, path, method: 'GET', headers };

    const req = https.request(options, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ status: res.statusCode, data: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, data: raw });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(10000, () => req.destroy(new Error('Stripe request timed out')));
    req.end();
  });
}

/**
 * Resolves a human-readable promo code string to a Stripe promotion_code object ID.
 * Returns the ID string on success, null if not found or inactive.
 */
async function resolvePromoCodeId(code, auth) {
  try {
    const path = `/v1/promotion_codes?code=${encodeURIComponent(code)}&limit=1&active=true`;
    const result = await httpsGet('api.stripe.com', path, { Authorization: `Basic ${auth}` });
    if (result.status !== 200) return null;
    const items = result.data && result.data.data;
    if (!items || items.length === 0) return null;
    return items[0].id || null;
  } catch {
    return null;
  }
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!STRIPE_SECRET_KEY) {
    res.status(500).json({ error: 'Stripe not configured on server' });
    return;
  }

  const { userId, plan, promoCode, referralCode } = req.body || {};

  if (!userId || !plan) {
    res.status(400).json({ error: 'userId and plan are required' });
    return;
  }

  if (plan !== 'family' && plan !== 'family_plus') {
    res.status(400).json({ error: 'plan must be "family" or "family_plus"' });
    return;
  }

  const priceId = plan === 'family' ? STRIPE_FAMILY_PRICE_ID : STRIPE_FAMILY_PLUS_PRICE_ID;

  if (!priceId) {
    res.status(500).json({ error: `Stripe price ID for plan "${plan}" is not configured` });
    return;
  }

  const mode = plan === 'family' ? 'subscription' : 'payment';
  const auth = Buffer.from(`${STRIPE_SECRET_KEY}:`).toString('base64');

  // Resolve promo code to Stripe promotion_code ID if provided
  let resolvedPromoId = null;
  if (promoCode && typeof promoCode === 'string' && promoCode.trim()) {
    resolvedPromoId = await resolvePromoCodeId(promoCode.trim(), auth);
  }

  const params = new URLSearchParams();
  params.append('mode', mode);
  params.append('payment_method_types[]', 'card');
  params.append('line_items[0][price]', priceId);
  params.append('line_items[0][quantity]', '1');
  params.append('success_url', 'https://kivity.app/premium-success?session_id={CHECKOUT_SESSION_ID}');
  params.append('cancel_url', 'https://kivity.app/premium-upgrade');
  params.append('metadata[userId]', userId);
  params.append('metadata[tier]', plan);
  params.append('metadata[referralCode]', (referralCode && typeof referralCode === 'string') ? referralCode.trim() : '');

  if (resolvedPromoId) {
    // Apply the specific promotion code — mutually exclusive with allow_promotion_codes
    params.append('discounts[0][promotion_code]', resolvedPromoId);
  } else {
    // Let Stripe's hosted page show a generic promo code field
    params.append('allow_promotion_codes', 'true');
  }

  try {
    const result = await httpsPost(
      'api.stripe.com',
      '/v1/checkout/sessions',
      {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      params.toString()
    );

    if (result.status !== 200) {
      console.error('[stripe-checkout] Stripe error:', result.status, JSON.stringify(result.data));
      const stripeError = (result.data && result.data.error && result.data.error.message) || 'Failed to create checkout session';
      res.status(500).json({ error: stripeError });
      return;
    }

    res.status(200).json({ url: result.data.url });
  } catch (err) {
    console.error('[stripe-checkout] error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to create Stripe checkout session' });
  }
}

module.exports = handler;
