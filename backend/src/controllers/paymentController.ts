import { Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const PAYPAL_BASE_URL = process.env.PAYPAL_BASE_URL || 'https://api-m.sandbox.paypal.com';
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_KEY || ''
);

const CreateOrderSchema = z.object({
  userId:   z.string().optional(),
  amount:   z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  currency: z.enum(['NZD', 'USD', 'AUD']).optional(),
});

const CaptureOrderSchema = z.object({
  orderId: z.string().min(1),
  userId:  z.string().optional(),
});

async function getPayPalAccessToken(): Promise<string> {
  const credentials = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`PayPal OAuth failed: ${response.status} ${text}`);
  }

  const data = await response.json() as { access_token: string };
  return data.access_token;
}

export const createPaypalOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = CreateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      return;
    }
    const { userId, amount = '4.99', currency = 'NZD' } = parsed.data;

    const accessToken = await getPayPalAccessToken();

    const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: currency,
              value: amount,
            },
            description: 'Kivity Premium — Lifetime Access',
            custom_id: userId || '',
          },
        ],
        application_context: {
          brand_name: 'Kivity',
          user_action: 'PAY_NOW',
        },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`PayPal create order failed: ${response.status} ${text}`);
    }

    const order = await response.json() as { id: string };
    res.json({ orderId: order.id });
  } catch (error) {
    console.error('createPaypalOrder error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to create PayPal order' });
  }
};

export const capturePaypalOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = CaptureOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      return;
    }
    const { orderId, userId } = parsed.data;

    // Idempotency: check if this order was already captured
    const { data: existingPayment } = await supabase
      .from('Payment')
      .select('id, status')
      .eq('paypalOrderId', orderId)
      .maybeSingle();

    if (existingPayment && existingPayment.status === 'completed') {
      res.json({ success: true, paymentId: existingPayment.id, status: 'COMPLETED', duplicate: true });
      return;
    }

    const accessToken = await getPayPalAccessToken();

    const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`PayPal capture failed: ${response.status} ${text}`);
    }

    const capture = await response.json() as {
      id: string;
      status: string;
      purchase_units: Array<{ payments: { captures: Array<{ id: string }> } }>;
    };

    if (capture.status === 'COMPLETED') {
      const captureId = capture.purchase_units?.[0]?.payments?.captures?.[0]?.id || orderId;

      // Mark user as premium in Supabase
      if (userId) {
        const { error: updateError } = await supabase
          .from('User')
          .update({ isPremium: true, premiumPurchaseDate: new Date().toISOString() })
          .eq('id', userId);

        if (updateError) {
          console.error('Failed to set isPremium on user:', updateError.message);
        }
      }

      // Record payment for idempotency
      await supabase.from('Payment').upsert({
        paypalOrderId: orderId,
        captureId,
        userId: userId || null,
        status: 'completed',
        amount: '4.99',
        currency: 'NZD',
        createdAt: new Date().toISOString(),
      }, { onConflict: 'paypalOrderId' }).throwOnError();

      res.json({ success: true, paymentId: captureId, status: 'COMPLETED' });
    } else {
      res.status(400).json({ success: false, status: capture.status });
    }
  } catch (error) {
    console.error('capturePaypalOrder error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to capture PayPal order' });
  }
};
