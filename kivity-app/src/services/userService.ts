import { supabase } from '../config/supabase';

const TABLE_NAME = 'User';

export interface UserProfile {
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  photoURL?: string;
  isPremium?: boolean;
  premiumExpiryDate?: string;
  createdAt?: string;
  lastLoginAt?: string;
  preferences?: {
    emailNotifications?: boolean;
    pushNotifications?: boolean;
    theme?: 'light' | 'dark' | 'system';
  };
  [key: string]: any;
}

/**
 * Creates a new user profile in Firestore
 */
export const createUserProfile = async (userId: string, userData: UserProfile): Promise<void> => {
  try {
    console.log('Creating user profile for:', userId);

    // Set default values for new users
    const userProfile = {
      id: userId,
      email: userData.email,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      phone: userData.phone || null,
      photoURL: userData.photoURL || null,
      displayName: userData.displayName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || null,
      isPremium: false,
      createdAt: userData.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      preferences: {
        emailNotifications: true,
        pushNotifications: false,
        theme: 'system',
        ...(userData.preferences || {})
      }
    };

    const { error } = await supabase
      .from(TABLE_NAME)
      .upsert(userProfile)
      .eq('id', userId);

    if (error) throw error;

    console.log('User profile created successfully');

    // Call backend to send welcome email if needed
    if (process.env.REACT_APP_API_URL) {
      try {
        console.log('Sending welcome email via API');
        const response = await fetch(`${process.env.REACT_APP_API_URL}/api/users/welcome`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: userData.email, name: userData.firstName }),
        });

        if (response.ok) {
          console.log('Welcome email queued successfully');
        }
      } catch (error) {
        console.error('Error triggering welcome email:', error);
      }
    }
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
};

/**
 * Gets a user profile from Firestore
 */
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 implies not found

    return data ? (data as UserProfile) : null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};

/**
 * Updates a user profile in Firestore
 */
export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>): Promise<void> => {
  try {
    const { error } = await supabase
      .from(TABLE_NAME)
      .update({
        ...updates,
        updatedAt: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

/**
 * Updates the last login timestamp for a user
 */
export const updateLastLogin = async (userId: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from(TABLE_NAME)
      .update({
        lastLoginAt: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;
  } catch (error) {
    console.error('Error updating last login:', error);
    // Don't throw error for this non-critical operation
  }
};

/**
 * Upgrades a user to premium
 */
export const upgradeToPremium = async (userId: string, expiryDate: Date): Promise<void> => {
  try {
    const { error } = await supabase
      .from(TABLE_NAME)
      .update({
        isPremium: true,
        premiumExpiryDate: expiryDate.toISOString(),
        updatedAt: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;
  } catch (error) {
    console.error('Error upgrading to premium:', error);
    throw error;
  }
}; 