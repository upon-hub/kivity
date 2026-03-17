const https = require('https');
const { createClient } = require('@supabase/supabase-js');

const PAYPAL_BASE_URL = process.env.PAYPAL_BASE_URL || 'https://api-m.paypal.com';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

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

/**
 * Empty-body POST (PayPal capture endpoint requires POST with no body).
 */
function httpsPostEmpty(hostname, path, headers) {
  return new Promise((resolve, reject) => {
    const options = { hostname, path, method: 'POST', headers };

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
    req.setTimeout(15000, () => req.destroy(new Error('PayPal capture timed out')));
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

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    res.status(500).json({ error: 'Supabase credentials not configured on server' });
    return;
  }

  const { orderId, userId } = req.body || {};
  if (!orderId || typeof orderId !== 'string' || orderId.trim() === '') {
    res.status(400).json({ error: 'orderId is required' });
    return;
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  try {
    // Idempotency: if already captured, return early
    const { data: existingPayment } = await supabase
      .from('Payment')
      .select('id, status')
      .eq('paypalOrderId', orderId)
      .maybeSingle();

    if (existingPayment && existingPayment.status === 'completed') {
      res.status(200).json({
        success: true,
        paymentId: existingPayment.id,
        status: 'COMPLETED',
        duplicate: true,
      });
      return;
    }

    const accessToken = await getPayPalAccessToken();

    const captureUrl = new URL(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`);
    const captureResult = await httpsPostEmpty(
      captureUrl.hostname,
      captureUrl.pathname + captureUrl.search,
      {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      }
    );

    if (captureResult.status !== 201 && captureResult.status !== 200) {
      throw new Error(`PayPal capture failed: ${captureResult.status} — ${JSON.stringify(captureResult.data)}`);
    }

    const capture = captureResult.data;

    if (capture.status !== 'COMPLETED') {
      res.status(400).json({ success: false, status: capture.status });
      return;
    }

    const captureUnit = capture.purchase_units?.[0]?.payments?.captures?.[0];
    const captureId = captureUnit?.id || orderId;
    const capturedAmount = captureUnit?.amount?.value || '6.99';
    const capturedCurrency = captureUnit?.amount?.currency_code || 'NZD';

    // Mark user as Family+ (lifetime)
    if (userId) {
      const { error: updateError } = await supabase
        .from('User')
        .update({
          isPremium: true,
          tier: 'family_plus',
          premiumUpgradeDate: new Date().toISOString(),
        })
        .eq('id', userId);

      if (updateError) {
        console.error('[capture] Failed to set tier/isPremium:', updateError.message);
      }
    }

    // Record payment for idempotency
    const { error: upsertError } = await supabase
      .from('Payment')
      .upsert(
        {
          paypalOrderId: orderId,
          captureId,
          userId: userId || null,
          status: 'completed',
          amount: capturedAmount,
          currency: capturedCurrency,
          createdAt: new Date().toISOString(),
        },
        { onConflict: 'paypalOrderId' }
      );

    if (upsertError) {
      console.error('[capture] Failed to upsert Payment record:', upsertError.message);
    }

    res.status(200).json({ success: true, paymentId: captureId, status: 'COMPLETED' });
  } catch (err) {
    console.error('[capture] error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to capture PayPal order' });
  }
};
