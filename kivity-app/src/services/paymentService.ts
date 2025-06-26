import { doc, updateDoc, addDoc, collection, serverTimestamp, query, where, orderBy, limit, getDocs, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { getUserProfile } from './userService';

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

/**
 * Create a payment record in Firestore
 */
export const createPaymentRecord = async (paymentData: Omit<PaymentData, 'createdAt'>): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'payments'), {
      ...paymentData,
      createdAt: serverTimestamp()
    });
    
    console.log('Payment record created:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error creating payment record:', error);
    throw error;
  }
};

/**
 * Update payment record status
 */
export const updatePaymentRecord = async (
  paymentId: string, 
  updates: Partial<PaymentData>
): Promise<void> => {
  try {
    const paymentRef = doc(db, 'payments', paymentId);
    await updateDoc(paymentRef, {
      ...updates,
      ...(updates.status === 'completed' && { completedAt: serverTimestamp() })
    });
    
    console.log('Payment record updated:', paymentId);
  } catch (error) {
    console.error('Error updating payment record:', error);
    throw error;
  }
};

/**
 * Upgrade user to premium after successful payment
 */
export const upgradeToPremium = async (upgradeData: PremiumUpgradeData): Promise<void> => {
  try {
    // Update user profile to premium
    const userRef = doc(db, 'users', upgradeData.userId);
    await updateDoc(userRef, {
      isPremium: true,
      premiumUpgradeDate: upgradeData.upgradeDate,
      updatedAt: serverTimestamp()
    });

    // Create premium upgrade record
    await addDoc(collection(db, 'premiumUpgrades'), upgradeData);
    
    console.log('User upgraded to premium:', upgradeData.userId);
  } catch (error) {
    console.error('Error upgrading user to premium:', error);
    throw error;
  }
};

/**
 * Create PayPal order data
 */
export const createPayPalOrderData = (amount: number, currency: string = 'NZD') => {
  return {
    intent: 'CAPTURE',
    purchase_units: [
      {
        amount: {
          currency_code: currency,
          value: amount.toFixed(2)
        },
        description: 'Kivity Premium Subscription - Unlimited children and co-parent features'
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

/**
 * Verify user's premium status
 */
export const verifyPremiumStatus = async (userId: string): Promise<boolean> => {
  try {
    const userProfile = await getUserProfile(userId);
    return userProfile?.isPremium || false;
  } catch (error) {
    console.error('Error verifying premium status:', error);
    return false;
  }
};

/**
 * Cancel premium subscription (for future use)
 */
export const cancelPremiumSubscription = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      isPremium: false,
      premiumCancelledDate: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log('Premium subscription cancelled for user:', userId);
  } catch (error) {
    console.error('Error cancelling premium subscription:', error);
    throw error;
  }
};

/**
 * Get user's payment history
 */
export const getUserPaymentHistory = async (userId: string): Promise<PaymentData[]> => {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50) // Limit to last 50 payments
    );
    
    const querySnapshot = await getDocs(paymentsQuery);
    const payments: PaymentData[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      payments.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        completedAt: data.completedAt?.toDate() || null,
      } as PaymentData);
    });
    
    console.log('Retrieved payment history for user:', userId, payments.length, 'payments');
    return payments;
  } catch (error) {
    console.error('Error retrieving payment history:', error);
    throw error;
  }
};

/**
 * Get specific payment details by payment ID
 */
export const getPaymentDetails = async (paymentId: string, userId: string): Promise<PaymentData | null> => {
  try {
    const paymentRef = doc(db, 'payments', paymentId);
    const paymentDoc = await getDoc(paymentRef);
    
    if (!paymentDoc.exists()) {
      console.log('Payment not found:', paymentId);
      return null;
    }
    
    const data = paymentDoc.data();
    
    // Verify the payment belongs to the user
    if (data.userId !== userId) {
      console.log('Payment does not belong to user:', paymentId, userId);
      return null;
    }
    
    return {
      id: paymentDoc.id,
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      completedAt: data.completedAt?.toDate() || null,
    } as PaymentData;
  } catch (error) {
    console.error('Error retrieving payment details:', error);
    throw error;
  }
};

/**
 * Get payment details by PayPal order ID
 */
export const getPaymentByOrderId = async (orderId: string, userId: string): Promise<PaymentData | null> => {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('paypalOrderId', '==', orderId),
      where('userId', '==', userId),
      limit(1)
    );
    
    const querySnapshot = await getDocs(paymentsQuery);
    
    if (querySnapshot.empty) {
      console.log('Payment not found for order ID:', orderId);
      return null;
    }
    
    const doc = querySnapshot.docs[0];
    const data = doc.data();
    
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      completedAt: data.completedAt?.toDate() || null,
    } as PaymentData;
  } catch (error) {
    console.error('Error retrieving payment by order ID:', error);
    throw error;
  }
};

/**
 * Generate invoice data from payment
 */
export const generateInvoiceData = (payment: PaymentData): InvoiceData => {
  const invoiceNumber = `KIV-${payment.createdAt.getFullYear()}-${String(payment.createdAt.getMonth() + 1).padStart(2, '0')}-${payment.paypalOrderId?.slice(-6) || 'XXXXXX'}`;
  
  return {
    paymentId: payment.id || '',
    userId: payment.userId,
    email: payment.email,
    amount: payment.amount,
    currency: payment.currency,
    description: payment.description || 'Kivity Premium Subscription - Unlimited children and co-parent features',
    paypalOrderId: payment.paypalOrderId,
    paypalPaymentId: payment.paypalPaymentId,
    status: payment.status,
    createdAt: payment.createdAt,
    completedAt: payment.completedAt,
    invoiceNumber,
  };
};

/**
 * Get user's completed payments (for billing history)
 */
export const getUserCompletedPayments = async (userId: string): Promise<PaymentData[]> => {
  try {
    const paymentsQuery = query(
      collection(db, 'payments'),
      where('userId', '==', userId),
      where('status', '==', 'completed'),
      orderBy('completedAt', 'desc'),
      limit(20)
    );
    
    const querySnapshot = await getDocs(paymentsQuery);
    const payments: PaymentData[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      payments.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        completedAt: data.completedAt?.toDate() || null,
      } as PaymentData);
    });
    
    return payments;
  } catch (error) {
    console.error('Error retrieving completed payments:', error);
    throw error;
  }
}; 