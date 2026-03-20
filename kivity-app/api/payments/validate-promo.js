const https = require('https');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';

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
 * GET /api/payments/validate-promo?code=PROMO123
 *
 * Validates a Stripe promotion code and returns discount info.
 * Does NOT expose internal Stripe IDs to the client.
 */
async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!STRIPE_SECRET_KEY) {
    res.status(500).json({ error: 'Stripe not configured' });
    return;
  }

  const code = req.query && req.query.code;
  if (!code || typeof code !== 'string' || !code.trim()) {
    res.status(400).json({ error: 'code query parameter is required' });
    return;
  }

  const auth = Buffer.from(`${STRIPE_SECRET_KEY}:`).toString('base64');
  const path = `/v1/promotion_codes?code=${encodeURIComponent(code.trim())}&limit=1&active=true`;

  try {
    const result = await httpsGet('api.stripe.com', path, {
      Authorization: `Basic ${auth}`,
    });

    if (result.status !== 200) {
      console.error('[validate-promo] Stripe error:', result.status, JSON.stringify(result.data));
      res.status(200).json({ valid: false, error: 'Unable to validate code' });
      return;
    }

    const promoData = result.data;
    const items = promoData && promoData.data;
    if (!items || items.length === 0) {
      res.status(200).json({ valid: false, error: 'Invalid or expired code' });
      return;
    }

    const promo = items[0];
    const coupon = promo.coupon;
    let discount = '';

    if (coupon.amount_off) {
      const amount = (coupon.amount_off / 100).toFixed(2);
      const currency = (coupon.currency || 'nzd').toUpperCase();
      discount = `$${amount} ${currency} off`;
    } else if (coupon.percent_off) {
      discount = `${coupon.percent_off}% off`;
    }

    res.status(200).json({ valid: true, discount });
  } catch (err) {
    console.error('[validate-promo] error:', err.message);
    res.status(500).json({ error: 'Failed to validate promo code' });
  }
}

module.exports = handler;
