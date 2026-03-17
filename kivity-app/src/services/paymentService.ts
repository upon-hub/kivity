import { supabase } from '../config/supabase';
import {
  getUserProfile,
  upgradeToPremium as userServiceUpgradeToPremium,
  upgradeToFamily as userServiceUpgradeToFamily,
} from './userService';

const PAYMENTS_TABLE = 'Payment';

export interface PaymentData {
  id?: string;
  userId: string;
  email: string;
  amount: number;
  currency: string;
  paypalOrderId: string;
  paypalPaymentId?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  createdAt: any;
  completedAt?: any;
  description?: string;
}

export interface PremiumUpgradeData {
  userId: string;
  email: string;
  upgradeDate: any;
  paymentId: string;
  amount: number;
  currency: string;
  paypalOrderId: string;
}

export interface InvoiceData {
  paymentId: string;
  userId: string;
  email: string;
  amount: number;
  currency: string;
  description: string;
  paypalOrderId: string;
  paypalPaymentId?: string;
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
  paypalOrderId: data.paypalOrderId || '',
  paypalPaymentId: data.paypalPaymentId,
  status: data.status,
  description: data.description,
  createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
  completedAt: data.completedAt ? new Date(data.completedAt) : null,
});

export const createPaymentRecord = async (paymentData: Omit<PaymentData, 'createdAt'>): Promise<string> => {
  try {
    const { id: _id, ...cleanData } = paymentData as any;

    const { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .insert([{ id: crypto.randomUUID(), ...cleanData }])
      .select('id')
      .single();

    if (error) throw error;
    console.log('Payment record created:', data.id);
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
    console.log('Payment record updated:', paymentId);
  } catch (error) {
    console.error('Error updating payment record:', error);
    throw error;
  }
};

export const upgradeToPremium = async (upgradeData: PremiumUpgradeData): Promise<void> => {
  try {
    const upgradeDate = upgradeData.upgradeDate instanceof Date
      ? upgradeData.upgradeDate
      : new Date(upgradeData.upgradeDate || new Date());

    await userServiceUpgradeToPremium(upgradeData.userId, new Date(upgradeDate.getTime() + (100 * 365 * 24 * 60 * 60 * 1000))); // lifetime
  } catch (error) {
    console.error('Error upgrading user to premium:', error);
    throw error;
  }
};

/**
 * Activates the Family (yearly subscription) tier after PayPal subscription approval.
 */
export const activateFamilySubscription = async (userId: string, subscriptionId: string): Promise<void> => {
  try {
    await userServiceUpgradeToFamily(userId, subscriptionId);
  } catch (error) {
    console.error('Error activating Family subscription:', error);
    throw error;
  }
};

export const createPayPalOrderData = (amount: number, currency: string = 'NZD') => {
  return {
    intent: 'CAPTURE',
    purchase_units: [
      {
        amount: {
          currency_code: currency,
          value: amount.toFixed(2)
        },
        description: 'Kivity Premium - Lifetime Access'
      }
    ],
    application_context: {
      brand_name: 'Kivity',
      landing_page: 'NO_PREFERENCE',
      user_action: 'PAY_NOW',
      return_url: `${window.location.origin}/premium-success`,
      cancel_url: `${window.location.origin}/premium-upgrade`
    }
  };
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
        updatedAt: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;
    console.log('Premium subscription cancelled for user:', userId);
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

    console.log('Retrieved payment history for user:', userId, (data || []).length, 'payments');
    return (data || []).map(mapPayment);
  } catch (error) {
    console.error('Error retrieving payment history:', error);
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
      console.log('Payment does not belong to user:', paymentId, userId);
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
    const { data, error } = await supabase
      .from(PAYMENTS_TABLE)
      .select('*')
      .eq('paypalOrderId', orderId)
      .eq('userId', userId)
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return mapPayment(data);
  } catch (error) {
    console.error('Error retrieving payment by order ID:', error);
    throw error;
  }
};

export const generateInvoiceData = (payment: PaymentData): InvoiceData => {
  const invoiceNumber = `KIV-${payment.createdAt.getFullYear()}-${String(payment.createdAt.getMonth() + 1).padStart(2, '0')}-${payment.paypalOrderId?.slice(-6) || 'XXXXXX'}`;

  return {
    paymentId: payment.id || '',
    userId: payment.userId,
    email: payment.email,
    amount: payment.amount,
    currency: payment.currency,
    description: payment.description || 'Kivity Premium - Lifetime Access',
    paypalOrderId: payment.paypalOrderId,
    paypalPaymentId: payment.paypalPaymentId,
    status: payment.status,
    createdAt: payment.createdAt,
    completedAt: payment.completedAt,
    invoiceNumber,
  };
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