const https = require('https');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const PAYPAL_BASE_URL = process.env.PAYPAL_BASE_URL || 'https://api-m.paypal.com';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';
const PAYPAL_WEBHOOK_ID = process.env.PAYPAL_WEBHOOK_ID || '';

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
    throw new Error(`PayPal OAuth failed: ${result.status}`);
  }
  return result.data.access_token;
}

/**
 * Verifies the PayPal webhook signature.
 * See: https://developer.paypal.com/api/rest/webhooks/
 */
async function verifyWebhookSignature(req, rawBody) {
  if (!PAYPAL_WEBHOOK_ID) {
    // Skip verification if webhook ID is not configured (dev/test environments)
    console.warn('[webhook] PAYPAL_WEBHOOK_ID not set — skipping signature verification');
    return true;
  }

  try {
    const accessToken = await getPayPalAccessToken();

    const verifyBody = JSON.stringify({
      auth_algo: req.headers['paypal-auth-algo'],
      cert_url: req.headers['paypal-cert-url'],
      transmission_id: req.headers['paypal-transmission-id'],
      transmission_sig: req.headers['paypal-transmission-sig'],
      transmission_time: req.headers['paypal-transmission-time'],
      webhook_id: PAYPAL_WEBHOOK_ID,
      webhook_event: JSON.parse(rawBody),
    });

    const url = new URL(`${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`);
    const result = await httpsPost(
      url.hostname,
      url.pathname + url.search,
      {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      verifyBody
    );

    return result.status === 200 && result.data.verification_status === 'SUCCESS';
  } catch (err) {
    console.error('[webhook] Signature verification error:', err.message);
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    res.status(500).json({ error: 'Supabase credentials not configured' });
    return;
  }

  // Collect raw body for signature verification
  let rawBody = '';
  if (typeof req.body === 'string') {
    rawBody = req.body;
  } else if (Buffer.isBuffer(req.body)) {
    rawBody = req.body.toString('utf8');
  } else {
    rawBody = JSON.stringify(req.body);
  }

  const isValid = await verifyWebhookSignature(req, rawBody);
  if (!isValid) {
    console.error('[webhook] Signature verification FAILED');
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  let event;
  try {
    event = typeof req.body === 'object' ? req.body : JSON.parse(rawBody);
  } catch {
    res.status(400).json({ error: 'Invalid JSON body' });
    return;
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const eventType = event.event_type || '';
  const resource = event.resource || {};

  try {
    if (eventType === 'BILLING.SUBSCRIPTION.ACTIVATED') {
      // Subscription approved and active — set user to Family tier
      const subscriptionId = resource.id;
      const userId = resource.custom_id;

      if (!subscriptionId || !userId) {
        console.error('[webhook] ACTIVATED: missing subscriptionId or userId');
        res.status(200).json({ received: true });
        return;
      }

      const nextBillingTime = resource.billing_info?.next_billing_time || null;

      const { error } = await supabase
        .from('User')
        .update({
          tier: 'family',
          subscriptionId,
          nextBillingDate: nextBillingTime,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) {
        console.error('[webhook] Failed to activate Family tier:', error.message);
      } else {
        // Upsert Payment record
        await supabase.from('Payment').upsert(
          {
            paypalOrderId: subscriptionId,
            userId,
            status: 'completed',
            amount: resource.billing_info?.last_payment?.amount?.value || '6.99',
            currency: resource.billing_info?.last_payment?.amount?.currency_code || 'NZD',
            type: 'subscription',
            subscriptionId,
            nextBillingDate: nextBillingTime,
            createdAt: new Date().toISOString(),
          },
          { onConflict: 'paypalOrderId' }
        );
      }
    } else if (
      eventType === 'BILLING.SUBSCRIPTION.CANCELLED' ||
      eventType === 'BILLING.SUBSCRIPTION.SUSPENDED'
    ) {
      // Subscription cancelled or suspended — revert to free
      const subscriptionId = resource.id;
      const userId = resource.custom_id;

      if (!userId) {
        console.error('[webhook] CANCELLED/SUSPENDED: missing userId');
        res.status(200).json({ received: true });
        return;
      }

      const { error } = await supabase
        .from('User')
        .update({
          tier: 'free',
          subscriptionId: null,
          nextBillingDate: null,
          cancelledAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) {
        console.error('[webhook] Failed to cancel Family tier:', error.message);
      } else {
        // Mark payment record as cancelled
        await supabase
          .from('Payment')
          .update({ status: 'cancelled', cancelledAt: new Date().toISOString() })
          .eq('subscriptionId', subscriptionId);
      }
    } else if (eventType === 'PAYMENT.SALE.COMPLETED') {
      // Recurring payment succeeded — update next billing date
      const subscriptionId = resource.billing_agreement_id;

      if (!subscriptionId) {
        res.status(200).json({ received: true });
        return;
      }

      // Look up user by subscriptionId
      const { data: users } = await supabase
        .from('User')
        .select('id')
        .eq('subscriptionId', subscriptionId)
        .limit(1);

      const userId = users?.[0]?.id;

      if (userId) {
        // Fetch updated subscription to get next billing date
        const accessToken = await getPayPalAccessToken().catch(() => null);
        let nextBillingTime = null;

        if (accessToken) {
          const subUrl = new URL(`${PAYPAL_BASE_URL}/v1/billing/subscriptions/${subscriptionId}`);
          const subResult = await new Promise((resolve, reject) => {
            const options = {
              hostname: subUrl.hostname,
              path: subUrl.pathname,
              method: 'GET',
              headers: { Authorization: `Bearer ${accessToken}` },
            };
            const r = https.request(options, (res2) => {
              const chunks = [];
              res2.on('data', (c) => chunks.push(c));
              res2.on('end', () => {
                try { resolve({ status: res2.statusCode, data: JSON.parse(Buffer.concat(chunks).toString()) }); }
                catch { resolve({ status: res2.statusCode, data: {} }); }
              });
            });
            r.on('error', reject);
            r.end();
          }).catch(() => ({ status: 500, data: {} }));

          nextBillingTime = subResult.data?.billing_info?.next_billing_time || null;
        }

        await supabase
          .from('User')
          .update({ nextBillingDate: nextBillingTime, updatedAt: new Date().toISOString() })
          .eq('id', userId);
      }
    }

    res.status(200).json({ received: true });
  } catch (err) {
    console.error('[webhook] Handler error:', err.message);
    // Always return 200 to PayPal to prevent retries on internal errors
    res.status(200).json({ received: true, warning: 'Internal processing error' });
  }
};
