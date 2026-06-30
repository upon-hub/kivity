const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_REFERRAL_COUPON_ID = process.env.STRIPE_REFERRAL_COUPON_ID || '';
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

/**
 * Reads the raw request body as a Buffer.
 * Required because Vercel bodyParser is disabled for this endpoint.
 */
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/**
 * Verifies a Stripe webhook signature.
 * stripe-signature header format: "t=<timestamp>,v1=<hex_hash>[,v1=<hex_hash>]"
 * Signed payload: "<timestamp>.<rawBody>"
 */
function verifyStripeSignature(rawBody, signatureHeader, secret) {
  let timestamp = '';
  let receivedSig = '';

  for (const part of signatureHeader.split(',')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx);
    const val = part.slice(eqIdx + 1);
    if (key === 't') timestamp = val;
    else if (key === 'v1' && !receivedSig) receivedSig = val;
  }

  if (!timestamp || !receivedSig) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  if (expected.length !== receivedSig.length) return false;

  return crypto.timingSafeEqual(
    Buffer.from(expected, 'hex'),
    Buffer.from(receivedSig, 'hex')
  );
}

/**
 * Generic HTTPS POST helper — returns { status, data }.
 */
function httpsPost(hostname, path, headers, bodyStr) {
  const https = require('https');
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
  const https = require('https');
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
    req.setTimeout(15000, () => req.destroy(new Error('Stripe GET request timed out')));
    req.end();
  });
}

/**
 * Fetches a Stripe subscription and returns current_period_end as an ISO date string.
 * Returns null on failure.
 */
async function getStripeSubscriptionExpiry(subscriptionId) {
  if (!STRIPE_SECRET_KEY || !subscriptionId) return null;
  const auth = Buffer.from(`${STRIPE_SECRET_KEY}:`).toString('base64');
  try {
    const result = await httpsGet(
      'api.stripe.com',
      `/v1/subscriptions/${subscriptionId}`,
      { Authorization: `Basic ${auth}` }
    );
    if (result.status === 200 && result.data.current_period_end) {
      return new Date(result.data.current_period_end * 1000).toISOString();
    }
    console.error('[stripe-webhook] Failed to fetch subscription:', result.status);
    return null;
  } catch (err) {
    console.error('[stripe-webhook] getStripeSubscriptionExpiry error:', err.message);
    return null;
  }
}

/**
 * Creates a single-use Stripe promotion code for the referral reward.
 * Returns the human-readable code string (e.g. "KIVITY-REWARD-XXXXX"), or null on failure.
 * Only used for free-tier referrers who haven't yet upgraded.
 */
async function createReferralRewardCode(referrerId) {
  if (!STRIPE_SECRET_KEY || !STRIPE_REFERRAL_COUPON_ID) {
    console.error('[stripe-webhook] Cannot create reward code — STRIPE_SECRET_KEY or STRIPE_REFERRAL_COUPON_ID not set');
    return null;
  }

  const auth = Buffer.from(`${STRIPE_SECRET_KEY}:`).toString('base64');
  const params = new URLSearchParams();
  params.append('coupon', STRIPE_REFERRAL_COUPON_ID);
  params.append('max_redemptions', '1');
  params.append('metadata[referrerId]', referrerId);

  try {
    const result = await httpsPost(
      'api.stripe.com',
      '/v1/promotion_codes',
      {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      params.toString()
    );

    if (result.status !== 200) {
      console.error('[stripe-webhook] Failed to create reward promo code:', result.status, JSON.stringify(result.data));
      return null;
    }

    return result.data.code || null;
  } catch (err) {
    console.error('[stripe-webhook] createReferralRewardCode error:', err.message);
    return null;
  }
}

/**
 * Processes a referral code after a successful checkout.
 * Creates a Referral row and awards a tier-appropriate reward every 2 completed referrals:
 *  - family tier referrer   → extends nextBillingDate by 30 days
 *  - family_plus referrer   → increments referralCredits only (lifetime, nothing to extend)
 *  - free tier referrer     → creates a Stripe promo code for use at checkout
 */
async function processReferral(supabase, referralCode, userId, userEmail) {
  if (!referralCode || !referralCode.trim()) return;

  // Find the referrer by their referral code
  const { data: referrers, error: lookupError } = await supabase
    .from('User')
    .select('id, referralCredits')
    .eq('referralCode', referralCode.trim())
    .limit(1);

  if (lookupError) {
    console.error('[stripe-webhook] Referral lookup error:', lookupError.message);
    return;
  }

  const referrer = referrers && referrers[0];
  if (!referrer) {
    console.warn('[stripe-webhook] No user found for referral code:', referralCode);
    return;
  }

  // Prevent self-referral
  if (referrer.id === userId) {
    console.warn('[stripe-webhook] Self-referral detected — ignoring');
    return;
  }

  // Insert Referral row
  const newReferralId = crypto.randomUUID();
  const { error: insertError } = await supabase
    .from('Referral')
    .insert({
      id: newReferralId,
      referrerId: referrer.id,
      referredUserId: userId,
      referredEmail: userEmail || null,
      status: 'completed',
      createdAt: new Date().toISOString(),
    });

  if (insertError) {
    console.error('[stripe-webhook] Failed to insert Referral row:', insertError.message);
    return;
  }

  // Count all completed referrals for this referrer
  const { count, error: countError } = await supabase
    .from('Referral')
    .select('id', { count: 'exact', head: true })
    .eq('referrerId', referrer.id)
    .eq('status', 'completed');

  if (countError) {
    console.error('[stripe-webhook] Referral count error:', countError.message);
    return;
  }

  const completedCount = count || 0;

  // Every 2 completed referrals earns a reward
  if (completedCount > 0 && completedCount % 2 === 0) {
    // Fetch referrer's current tier and nextBillingDate for tier-aware reward
    const { data: referrerFull, error: tierError } = await supabase
      .from('User')
      .select('id, tier, nextBillingDate, referralCredits')
      .eq('id', referrer.id)
      .single();

    if (tierError) {
      console.error('[stripe-webhook] Failed to fetch referrer tier:', tierError.message);
      return;
    }

    const referrerTier = referrerFull?.tier || 'free';
    const now = new Date().toISOString();

    if (referrerTier === 'family') {
      // Annual subscriber — extend nextBillingDate by 30 days
      const base = referrerFull?.nextBillingDate
        ? new Date(referrerFull.nextBillingDate)
        : new Date();
      base.setDate(base.getDate() + 30);
      const newExpiry = base.toISOString();

      const { error: extendError } = await supabase
        .from('User')
        .update({
          nextBillingDate: newExpiry,
          referralCredits: (referrerFull?.referralCredits || 0) + 1,
          updatedAt: now,
        })
        .eq('id', referrer.id);

      if (extendError) {
        console.error('[stripe-webhook] Failed to extend nextBillingDate:', extendError.message);
      } else {
        console.log('[stripe-webhook] Extended subscription for referrer:', referrer.id, '→', newExpiry);
      }

      // Store descriptive reward string on the Referral row
      await supabase
        .from('Referral')
        .update({ rewardCode: `EXT:${newExpiry.slice(0, 10)}` })
        .eq('id', newReferralId);

    } else if (referrerTier === 'family_plus') {
      // Lifetime member — just increment credits, no membership to extend
      const { error: creditError } = await supabase
        .from('User')
        .update({
          referralCredits: (referrerFull?.referralCredits || 0) + 1,
          updatedAt: now,
        })
        .eq('id', referrer.id);

      if (creditError) {
        console.error('[stripe-webhook] Failed to increment referral credits (family_plus):', creditError.message);
      } else {
        console.log('[stripe-webhook] Referral credit earned for lifetime member:', referrer.id);
      }

      await supabase
        .from('Referral')
        .update({ rewardCode: 'CREDIT:lifetime' })
        .eq('id', newReferralId);

    } else {
      // Free tier — create a Stripe promo code for use at checkout
      const rewardCode = await createReferralRewardCode(referrer.id);

      if (rewardCode) {
        const { error: rewardError } = await supabase
          .from('Referral')
          .update({ rewardCode })
          .eq('id', newReferralId);

        if (rewardError) {
          console.error('[stripe-webhook] Failed to store reward code on Referral:', rewardError.message);
        }

        const { error: creditError } = await supabase
          .from('User')
          .update({
            referralCredits: (referrerFull?.referralCredits || 0) + 1,
            updatedAt: now,
          })
          .eq('id', referrer.id);

        if (creditError) {
          console.error('[stripe-webhook] Failed to increment referral credits:', creditError.message);
        }

        console.log('[stripe-webhook] Referral promo code issued — referrer:', referrer.id, 'code:', rewardCode);
      }
    }
  }
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    res.status(500).json({ error: 'Supabase credentials not configured' });
    return;
  }

  if (!STRIPE_WEBHOOK_SECRET) {
    res.status(500).json({ error: 'Stripe webhook secret not configured' });
    return;
  }

  const rawBodyBuf = await readRawBody(req);
  const rawBody = rawBodyBuf.toString('utf8');
  const signatureHeader = req.headers['stripe-signature'] || '';

  let isValid = false;
  try {
    isValid = verifyStripeSignature(rawBody, signatureHeader, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('[stripe-webhook] Signature verification threw:', err.message);
  }

  if (!isValid) {
    console.error('[stripe-webhook] Signature verification FAILED');
    res.status(400).json({ error: 'Invalid webhook signature' });
    return;
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    res.status(400).json({ error: 'Invalid JSON body' });
    return;
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const eventType = event.type || '';
  const obj = (event.data && event.data.object) || {};

  try {
    if (eventType === 'checkout.session.completed') {
      const userId = obj.metadata && obj.metadata.userId;
      const tier = obj.metadata && obj.metadata.tier;

      if (!userId || !tier) {
        console.error('[stripe-webhook] checkout.session.completed: missing userId or tier in metadata');
        res.status(200).json({ received: true });
        return;
      }

      if (tier === 'family_plus') {
        const { error } = await supabase
          .from('User')
          .update({
            isPremium: true,
            tier: 'family_plus',
            stripeCustomerId: obj.customer || null,
            updatedAt: new Date().toISOString(),
          })
          .eq('id', userId);

        if (error) console.error('[stripe-webhook] Failed to set family_plus tier:', error.message);

      } else if (tier === 'family') {
        const { error } = await supabase
          .from('User')
          .update({
            tier: 'family',
            stripeSubscriptionId: obj.subscription || null,
            stripeCustomerId: obj.customer || null,
            updatedAt: new Date().toISOString(),
          })
          .eq('id', userId);

        if (error) console.error('[stripe-webhook] Failed to set family tier:', error.message);

        // Fetch subscription current_period_end → set nextBillingDate
        if (obj.subscription) {
          const nextBillingDate = await getStripeSubscriptionExpiry(obj.subscription);
          if (nextBillingDate) {
            const { error: dateError } = await supabase
              .from('User')
              .update({ nextBillingDate, updatedAt: new Date().toISOString() })
              .eq('id', userId);
            if (dateError) console.error('[stripe-webhook] Failed to set nextBillingDate:', dateError.message);
            else console.log('[stripe-webhook] Set nextBillingDate for user:', userId, '→', nextBillingDate);
          }
        }
      }

      const { error: paymentError } = await supabase
        .from('Payment')
        .upsert(
          {
            userId,
            status: 'completed',
            amount: obj.amount_total ? obj.amount_total / 100 : 0,
            currency: (obj.currency || 'nzd').toUpperCase(),
            type: tier === 'family' ? 'subscription' : 'one_time',
            stripeCheckoutSessionId: obj.id,
            stripeSubscriptionId: obj.subscription || null,
            stripeCustomerId: obj.customer || null,
            createdAt: new Date().toISOString(),
          },
          { onConflict: 'stripeCheckoutSessionId' }
        );

      if (paymentError) console.error('[stripe-webhook] Failed to upsert Payment:', paymentError.message);

      // Process referral if a referral code was included in the session metadata
      const referralCode = obj.metadata && obj.metadata.referralCode;
      const userEmail = obj.customer_details && obj.customer_details.email;
      await processReferral(supabase, referralCode, userId, userEmail);

    } else if (eventType === 'invoice.paid') {
      // Annual subscription renewal — update nextBillingDate so the frontend stays accurate
      const subId = obj.subscription;
      const lines = obj.lines && obj.lines.data;
      const periodEnd = lines && lines[0] && lines[0].period && lines[0].period.end;

      if (subId && periodEnd) {
        const nextBillingDate = new Date(periodEnd * 1000).toISOString();
        const { error } = await supabase
          .from('User')
          .update({ nextBillingDate, updatedAt: new Date().toISOString() })
          .eq('stripeSubscriptionId', subId);

        if (error) console.error('[stripe-webhook] Failed to update nextBillingDate on renewal:', error.message);
        else console.log('[stripe-webhook] Renewed nextBillingDate for subscription:', subId, '→', nextBillingDate);
      }

    } else if (eventType === 'customer.subscription.deleted') {
      const stripeSubscriptionId = obj.id;

      const { data: users, error: lookupError } = await supabase
        .from('User')
        .select('id')
        .eq('stripeSubscriptionId', stripeSubscriptionId)
        .limit(1);

      if (lookupError) {
        console.error('[stripe-webhook] Failed to look up user by subscription:', lookupError.message);
        res.status(200).json({ received: true });
        return;
      }

      const userId = users && users[0] && users[0].id;

      if (!userId) {
        console.warn('[stripe-webhook] customer.subscription.deleted: no user found for subscription', stripeSubscriptionId);
        res.status(200).json({ received: true });
        return;
      }

      const { error } = await supabase
        .from('User')
        .update({
          tier: 'free',
          stripeSubscriptionId: null,
          nextBillingDate: null,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) console.error('[stripe-webhook] Failed to revert to free tier:', error.message);

      await supabase
        .from('Payment')
        .update({ cancelledAt: new Date().toISOString() })
        .eq('stripeSubscriptionId', stripeSubscriptionId);

    } else if (eventType === 'invoice.payment_failed') {
      // Log only — Stripe retries automatically; no tier change on first failure
      const customerId = obj.customer;
      const subscriptionId = obj.subscription;
      console.warn('[stripe-webhook] invoice.payment_failed — customer:', customerId, 'subscription:', subscriptionId);
    }

    res.status(200).json({ received: true });
  } catch (err) {
    console.error('[stripe-webhook] Handler error:', err.message);
    // Always return 200 to prevent Stripe from retrying on our internal errors
    res.status(200).json({ received: true, warning: 'Internal processing error' });
  }
}

// Disable Vercel body parser so we receive the raw request body for signature verification
handler.config = { api: { bodyParser: false } };

module.exports = handler;
