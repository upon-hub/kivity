import { https } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as functions from 'firebase-functions';

// Initialize Firebase Admin if not already initialized
try {
  initializeApp();
} catch (error) {
  // App already initialized
}

const db = getFirestore();

interface PayPalAccessTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface PayPalOrderResponse {
  id: string;
  status: string;
  links: Array<{
    href: string;
    rel: string;
    method: string;
  }>;
}

interface PayPalCaptureResponse {
  id: string;
  status: string;
  purchase_units: Array<{
    payments: {
      captures: Array<{
        id: string;
        status: string;
        amount: {
          currency_code: string;
          value: string;
        };
      }>;
    };
  }>;
}

/**
 * Get PayPal access token
 */
async function getPayPalAccessToken(): Promise<string> {
  const config = functions.config();
  const clientId = config.paypal.client_id;
  const clientSecret = config.paypal.client_secret;
  const environment = config.paypal.environment || 'production';
  
  const baseUrl = environment === 'production' 
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials'
  });

  if (!response.ok) {
    throw new Error(`PayPal auth failed: ${response.statusText}`);
  }

  const data: PayPalAccessTokenResponse = await response.json();
  return data.access_token;
}

/**
 * Create PayPal order
 */
export const createPayPalOrder = https.onCall(async (data, context) => {
  try {
    // Verify user is authenticated
    if (!context.auth) {
      throw new https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    // Validate request size (prevent DoS)
    const requestSize = JSON.stringify(data).length;
    if (requestSize > 10000) { // 10KB limit
      throw new https.HttpsError('invalid-argument', 'Request too large');
    }

    const { amount, currency = 'NZD' } = data;
    
    if (!amount || amount <= 0) {
      throw new https.HttpsError('invalid-argument', 'Invalid amount');
    }

    const accessToken = await getPayPalAccessToken();
    const config = functions.config();
    const environment = config.paypal.environment || 'production';
    
    const baseUrl = environment === 'production' 
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    const orderData = {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: currency,
          value: amount.toFixed(2)
        },
        description: 'Kivity Premium Subscription - Unlimited children and co-parent features'
      }],
      application_context: {
        brand_name: 'Kivity',
        landing_page: 'NO_PREFERENCE',
        user_action: 'PAY_NOW'
      }
    };

    const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData)
    });

    if (!response.ok) {
      throw new Error(`PayPal order creation failed: ${response.statusText}`);
    }

    const order: PayPalOrderResponse = await response.json();

    // Store payment record in Firestore
    await db.collection('payments').add({
      userId: context.auth.uid,
      email: context.auth.token.email,
      amount: amount,
      currency: currency,
      paypalOrderId: order.id,
      status: 'pending',
      createdAt: new Date()
    });

    return {
      orderId: order.id,
      status: order.status,
      links: order.links
    };

  } catch (error) {
    console.error('Error creating PayPal order:', error);
    throw new https.HttpsError('internal', 'Failed to create PayPal order');
  }
});

/**
 * Capture PayPal payment
 */
export const capturePayPalPayment = https.onCall(async (data, context) => {
  try {
    // Verify user is authenticated
    if (!context.auth) {
      throw new https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    // Validate request size (prevent DoS)
    const requestSize = JSON.stringify(data).length;
    if (requestSize > 10000) { // 10KB limit
      throw new https.HttpsError('invalid-argument', 'Request too large');
    }

    const { orderId } = data;
    
    if (!orderId) {
      throw new https.HttpsError('invalid-argument', 'Order ID is required');
    }

    const accessToken = await getPayPalAccessToken();
    const config = functions.config();
    const environment = config.paypal.environment || 'production';
    
    const baseUrl = environment === 'production' 
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    const response = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`PayPal capture failed: ${response.statusText}`);
    }

    const captureData: PayPalCaptureResponse = await response.json();

    // Update payment record
    const paymentQuery = await db.collection('payments')
      .where('paypalOrderId', '==', orderId)
      .where('userId', '==', context.auth.uid)
      .limit(1)
      .get();

    if (paymentQuery.empty) {
      throw new https.HttpsError('not-found', 'Payment record not found');
    }

    const paymentDoc = paymentQuery.docs[0];
    const paymentData = paymentDoc.data();
    
    // Update payment status
    await paymentDoc.ref.update({
      status: captureData.status === 'COMPLETED' ? 'completed' : 'failed',
      paypalPaymentId: captureData.id,
      completedAt: new Date()
    });

    // If payment successful, upgrade user to premium
    if (captureData.status === 'COMPLETED') {
      // Update user profile
      await db.collection('users').doc(context.auth.uid).update({
        isPremium: true,
        premiumUpgradeDate: new Date(),
        updatedAt: new Date()
      });

      // Create premium upgrade record
      await db.collection('premiumUpgrades').add({
        userId: context.auth.uid,
        email: context.auth.token.email,
        upgradeDate: new Date(),
        paymentId: paymentDoc.id,
        amount: paymentData.amount,
        currency: paymentData.currency,
        paypalOrderId: orderId
      });

      console.log(`User ${context.auth.uid} upgraded to premium successfully`);
    }

    return {
      success: captureData.status === 'COMPLETED',
      paymentId: captureData.id,
      status: captureData.status
    };

  } catch (error) {
    console.error('Error capturing PayPal payment:', error);
    throw new https.HttpsError('internal', 'Failed to capture PayPal payment');
  }
});

/**
 * Verify payment status
 */
export const verifyPaymentStatus = https.onCall(async (data, context) => {
  try {
    // Verify user is authenticated
    if (!context.auth) {
      throw new https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { orderId } = data;
    
    if (!orderId) {
      throw new https.HttpsError('invalid-argument', 'Order ID is required');
    }

    // Check payment record in Firestore
    const paymentQuery = await db.collection('payments')
      .where('paypalOrderId', '==', orderId)
      .where('userId', '==', context.auth.uid)
      .limit(1)
      .get();

    if (paymentQuery.empty) {
      throw new https.HttpsError('not-found', 'Payment record not found');
    }

    const paymentData = paymentQuery.docs[0].data();
    
    return {
      status: paymentData.status,
      amount: paymentData.amount,
      currency: paymentData.currency,
      createdAt: paymentData.createdAt,
      completedAt: paymentData.completedAt
    };

  } catch (error) {
    console.error('Error verifying payment status:', error);
    throw new https.HttpsError('internal', 'Failed to verify payment status');
  }
}); 