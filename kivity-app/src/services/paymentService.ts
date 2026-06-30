import { supabase } from '../config/supabase';
import { getUserProfile } from './userService';

const PAYMENTS_TABLE = 'Payment';

export interface PaymentData {
  id?: string;
  userId: string;
  email: string;
  amount: number;
  currency: string;
  type?: string; // 'subscription' | 'one_time'
  stripeCheckoutSessionId?: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  createdAt: any;
  completedAt?: any;
  cancelledAt?: any;
  description?: string;
}

export interface PremiumUpgradeData {
  userId: string;
  email: string;
  upgradeDate: any;
  paymentId: string;
  amount: number;
  currency: string;
  stripeCheckoutSessionId?: string;
}

export interface InvoiceData {
  paymentId: string;
  userId: string;
  email: string;
  amount: number;
  currency: string;
  description: string;
  stripeCheckoutSessionId?: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  status: string;
  createdAt: Date;
  completedAt?: Date;
  invoiceNumber: string;
}

const mapPayment = (data: any): PaymentData => ({
  id: data.id,
  userId: data.userId,
  email: data.email || '',
  amount: data.amount,
  currency: data.currency,
  type: data.type,
  stripeCheckoutSessionId: data.stripeCheckoutSessionId || data.stripeSessionId || '',
  stripeSubscriptionId: data.stripeSubscriptionId,
  stripeCustomerId: data.stripeCustomerId,
  status: data.status,
  description: data.description,
  createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
  completedAt: data.completedAt ? new Date(data.completedAt) : null,
  cancelledAt: data.cancelledAt ? new Date(data.cancelledAt) : null,
});

// ── Stripe checkout helpers ──────────────────────────────────────────────────

/**
 * Creates a Stripe Checkout Session by calling the Vercel serverless function.
 *
 * @param plan        - 'family' (annual subscription) or 'family_plus' (one-time lifetime)
 * @param userId      - The current user's ID (passed as metadata to Stripe)
 * @param promoCode   - Optional promo / referral code to apply at checkout
 * @param referralCode - Optional referral code for the referral program
 * @param successUrl  - Override the default success redirect URL
 * @param cancelUrl   - Override the default cancel redirect URL
 * @returns Object with the Stripe Checkout URL (and optionally sessionId)
 */
export const createCheckoutSession = async (
  plan: 'family' | 'family_plus',
  userId: string,
  opts?: {
    promoCode?: string;
    referralCode?: string;
    successUrl?: string;
    cancelUrl?: string;
  }
): Promise<{ url: string; sessionId?: string }> => {
  const { promoCode, referralCode, successUrl, cancelUrl } = opts || {};

  const response = await fetch('/api/payments/stripe-checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId,
      plan,
      promoCode: promoCode || '',
      referralCode: referralCode || '',
      ...(successUrl ? { successUrl } : {}),
      ...(cancelUrl ? { cancelUrl } : {}),
    }),
  });

  const data: { url?: string; sessionId?: string; error?: string } = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to create checkout session');
  }

  if (!data.url) {
    throw new Error('No checkout URL returned from server');
  }

  return { url: data.url, sessionId: data.sessionId };
};

export interface SubscriptionStatus {
  tier: string;
  isPremium: boolean;
  nextBillingDate?: string | null;
  stripeSubscriptionId?: string | null;
  stripeCustomerId?: string | null;
  status: 'active' | 'canceled' | 'past_due' | 'none';
}

/**
 * Fetches the current subscription / tier status from the serverless endpoint.
 */
export const getSubscriptionStatus = async (userId: string): Promise<SubscriptionStatus> => {
  try {
    const response = await fetch(`/api/payments/subscription-status?userId=${encodeURIComponent(userId)}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch subscription status: ${response.status}`);
    }
    const data = await response.json();
    return {
      tier: data.tier || 'free',
      isPremium: data.isPremium || false,
      nextBillingDate: data.nextBillingDate || null,
      stripeSubscriptionId: data.stripeSubscriptionId || null,
      stripeCustomerId: data.stripeCustomerId || null,
      status: data.status || 'none',
    };
  } catch (error) {
    console.error('Error fetching subscription status:', error);
    // Fall back to user profile lookup
    try {
      const profile = await getUserProfile(userId);
      return {
        tier: profile?.tier || 'free',
        isPremium: profile?.isPremium || false,
        nextBillingDate: profile?.nextBillingDate || null,
        stripeSubscriptionId: profile?.stripeSubscriptionId || null,
        stripeCustomerId: profile?.stripeCustomerId || null,
        status: profile?.isPremium ? 'active' : 'none',
      };
    } catch {
      return {
        tier: 'free',
        isPremium: false,
        status: 'none',
      };
    }
  }
};

// ── Payment record CRUD (Supabase) ───────────────────────────────────────────

export const createPaymentRecord = async (paymentData: Omit<PaymentData, 'createdAt'>): Promise<string> => {
  try {
    const { id: _id, ...cleanData } = paymentData as any;

    const { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .insert([{ id: crypto.randomUUID(), ...cleanData }])
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  } catch (error) {
    console.error('Error creating payment record:', error);
    throw error;
  }
};

export const updatePaymentRecord = async (
  paymentId: string,
  updates: Partial<PaymentData>
): Promise<void> => {
  try {
    const { id, createdAt, ...cleanUpdates } = updates as any;

    if (updates.status === 'completed') {
      cleanUpdates.completedAt = new Date().toISOString();
    }

    const { error } = await supabase
      .from(PAYMENTS_TABLE)
      .update(cleanUpdates)
      .eq('id', paymentId);

    if (error) throw error;
  } catch (error) {
    console.error('Error updating payment record:', error);
    throw error;
  }
};

export const verifyPremiumStatus = async (userId: string): Promise<boolean> => {
  try {
    const userProfile = await getUserProfile(userId);
    return userProfile?.isPremium || false;
  } catch (error) {
    console.error('Error verifying premium status:', error);
    return false;
  }
};

export const cancelPremiumSubscription = async (userId: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('User')
      .update({
        isPremium: false,
        tier: 'free',
        stripeSubscriptionId: null,
        nextBillingDate: null,
        updatedAt: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;
  } catch (error) {
    console.error('Error cancelling premium subscription:', error);
    throw error;
  }
};

export const getUserPaymentHistory = async (userId: string): Promise<PaymentData[]> => {
  try {
    const { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('userId', userId)
      .order('createdAt', { ascending: false })
      .limit(50);

    if (error) throw error;

    return (data || []).map(mapPayment);
  } catch (error) {
    console.error('Error retrieving payment history:', error);
    throw error;
  }
};

export const getUserCompletedPayments = async (userId: string): Promise<PaymentData[]> => {
  try {
    const { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('userId', userId)
      .eq('status', 'completed')
      .order('completedAt', { ascending: false })
      .limit(20);

    if (error) throw error;

    return (data || []).map(mapPayment);
  } catch (error) {
    console.error('Error retrieving completed payments:', error);
    throw error;
  }
};

export const getPaymentDetails = async (paymentId: string, userId: string): Promise<PaymentData | null> => {
  try {
    const { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('id', paymentId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    if (data.userId !== userId) {
      return null;
    }

    return mapPayment(data);
  } catch (error) {
    console.error('Error retrieving payment details:', error);
    throw error;
  }
};

export const getPaymentByOrderId = async (orderId: string, userId: string): Promise<PaymentData | null> => {
  try {
    // Try the canonical column name first
    let { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('stripeCheckoutSessionId', orderId)
      .eq('userId', userId)
      .limit(1)
      .single();

    // Fallback to legacy column name if not found
    if (error && error.code === 'PGRST116') {
      const fallback = await supabase
        .from(PAYMENTS_TABLE)
        .select('*')
        .eq('stripeSessionId', orderId)
        .eq('userId', userId)
        .limit(1)
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return mapPayment(data);
  } catch (error) {
    console.error('Error retrieving payment by session ID:', error);
    throw error;
  }
};

export const generateInvoiceData = (payment: PaymentData): InvoiceData => {
  const sessionSuffix = payment.stripeCheckoutSessionId?.slice(-6) || 'XXXXXX';
  const invoiceNumber = `KIV-${payment.createdAt.getFullYear()}-${String(payment.createdAt.getMonth() + 1).padStart(2, '0')}-${sessionSuffix}`;

  return {
    paymentId: payment.id || '',
    userId: payment.userId,
    email: payment.email,
    amount: payment.amount,
    currency: payment.currency,
    description: payment.description || 'Kivity Premium - Lifetime Access',
    stripeCheckoutSessionId: payment.stripeCheckoutSessionId,
    stripeSubscriptionId: payment.stripeSubscriptionId,
    stripeCustomerId: payment.stripeCustomerId,
    status: payment.status,
    createdAt: payment.createdAt,
    completedAt: payment.completedAt,
    invoiceNumber,
  };
};
