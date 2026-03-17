const https = require('https');

const PAYPAL_BASE_URL = process.env.PAYPAL_BASE_URL || 'https://api-m.paypal.com';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';
const PAYPAL_FAMILY_PLAN_ID = process.env.PAYPAL_FAMILY_PLAN_ID || '';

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
    req.setTimeout(15000, () => req.destroy(new Error('PayPal request timed out')));
    req.write(bodyBytes);
    req.end();
  });
}

async function getPayPalAccessToken() {
  const credentials = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  const url = new URL(`${PAYPAL_BASE_URL}/v1/oauth2/token`);

  const result = await httpsPost(
    url.hostname,
    url.pathname + url.search,
    {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    'grant_type=client_credentials'
  );

  if (result.status !== 200) {
    throw new Error(`PayPal OAuth failed: ${result.status} — ${JSON.stringify(result.data)}`);
  }
  return result.data.access_token;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    res.status(500).json({ error: 'PayPal credentials not configured on server' });
    return;
  }

  if (!PAYPAL_FAMILY_PLAN_ID) {
    res.status(500).json({ error: 'PAYPAL_FAMILY_PLAN_ID not configured on server' });
    return;
  }

  try {
    const { userId } = req.body || {};

    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
      res.status(400).json({ error: 'userId is required' });
      return;
    }

    const accessToken = await getPayPalAccessToken();

    const subscriptionBody = JSON.stringify({
      plan_id: PAYPAL_FAMILY_PLAN_ID,
      custom_id: userId,
      application_context: {
        brand_name: 'Kivity',
        user_action: 'SUBSCRIBE_NOW',
        return_url: `${process.env.APP_URL || 'https://kivity.app'}/premium-success?type=subscription`,
        cancel_url: `${process.env.APP_URL || 'https://kivity.app'}/premium-upgrade`,
      },
    });

    const url = new URL(`${PAYPAL_BASE_URL}/v1/billing/subscriptions`);
    const result = await httpsPost(
      url.hostname,
      url.pathname + url.search,
      {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': `kivity-sub-${userId}-${Date.now()}`,
      },
      subscriptionBody
    );

    if (result.status !== 201) {
      throw new Error(`PayPal create subscription failed: ${result.status} — ${JSON.stringify(result.data)}`);
    }

    const approvalLink = (result.data.links || []).find((l) => l.rel === 'approve');

    res.status(200).json({
      subscriptionId: result.data.id,
      approvalUrl: approvalLink?.href || null,
    });
  } catch (err) {
    console.error('[create-subscription] error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to create PayPal subscription' });
  }
};
