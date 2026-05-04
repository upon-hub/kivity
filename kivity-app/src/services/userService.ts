import { supabase } from '../config/supabase';
import { UserProfile } from '../types/user';

export type { UserProfile };

const TABLE_NAME = 'User';

/**
 * Core columns guaranteed to exist in the User table from the initial migration.
 * Extended columns (firstName, lastName, phone, lastLoginAt, preferences) are added
 * by the alter-user-table.sql migration script and handled in a separate non-blocking step.
 */

/**
 * Creates or upserts a user profile in Supabase.
 *
 * Two-phase approach:
 * 1. Upsert core columns only — always safe regardless of schema state.
 * 2. Update extended columns — non-throwing; succeeds once ALTER TABLE migration has run.
 *
 * This prevents silent auth failures caused by schema/code drift (42703 errors).
 */
export const createUserProfile = async (userId: string, userData: UserProfile): Promise<void> => {
  const displayName =
    userData.displayName ||
    `${userData.firstName || ''} ${userData.lastName || ''}`.trim() ||
    null;

  // Phase 1: core upsert — columns guaranteed to exist in the schema
  const corePayload = {
    id: userId,
    email: userData.email,
    displayName,
    photoURL: userData.photoURL || null,
    isPremium: false,
    createdAt: userData.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const { error: coreError } = await supabase
    .from(TABLE_NAME)
    .upsert(corePayload, { onConflict: 'id' });

  if (coreError) {
    throw new Error(`Failed to create user profile: ${coreError.message}`);
  }

  // Phase 2: extended columns — optional, non-throwing.
  // These columns are added by the alter-user-table.sql migration script.
  // Until that script runs, this update is a no-op and does not block auth.
  const extendedPayload: Record<string, unknown> = {
    lastLoginAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    preferences: {
      emailNotifications: true,
      pushNotifications: false,
      theme: 'system',
      ...(userData.preferences || {}),
    },
  };
  if (userData.firstName) extendedPayload.firstName = userData.firstName;
  if (userData.lastName) extendedPayload.lastName = userData.lastName;
  if (userData.phone) extendedPayload.phone = userData.phone;

  const { error: extendedError } = await supabase
    .from(TABLE_NAME)
    .update(extendedPayload)
    .eq('id', userId);

  if (extendedError) {
    // Log but do not throw — extended fields are non-critical.
    // They will populate correctly once the ALTER TABLE migration runs.
    console.error('userService: extended profile update failed (non-critical):', extendedError.message);
  }

  // Send welcome email if API is configured (fire-and-forget, non-blocking)
  if (import.meta.env.VITE_API_URL) {
    fetch(`${import.meta.env.VITE_API_URL}/api/users/welcome`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userData.email, name: userData.firstName }),
    }).catch((err: unknown) => {
      console.error('userService: welcome email failed (non-critical):', err);
    });
  }
};

/**
 * Retrieves a user profile from Supabase.
 * Returns null if the user does not exist.
 */
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Row not found
    throw new Error(`Failed to get user profile: ${error.message}`);
  }

  return data as UserProfile;
};

/**
 * Updates a user profile in Supabase.
 * When `preferences` is included in the update, merges with existing preferences
 * so partial updates don't clobber previously-saved preference fields.
 */
export const updateUserProfile = async (userId: string, updates: Partial<UserProfile>): Promise<void> => {
  let payload: Record<string, unknown> = { ...updates, updatedAt: new Date().toISOString() };

  if (updates.preferences) {
    const { data: existing } = await supabase
      .from(TABLE_NAME)
      .select('preferences')
      .eq('id', userId)
      .single();

    const existingPrefs = (existing?.preferences as Record<string, unknown>) || {};
    payload = {
      ...payload,
      preferences: { ...existingPrefs, ...updates.preferences },
    };
  }

  const { error } = await supabase
    .from(TABLE_NAME)
    .update(payload)
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to update user profile: ${error.message}`);
  }
};

/**
 * Updates the last login timestamp for a user.
 * Non-throwing — this is a non-critical telemetry operation.
 */
export const updateLastLogin = async (userId: string): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .update({ lastLoginAt: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    console.error('userService: updateLastLogin failed (non-critical):', error.message);
  }
};

/**
 * Grants a time-limited premium membership as a referral reward.
 * Sets isPremium and tier = 'family_plus' with a 30-day expiry date.
 */
export const grantReferralPremium = async (userId: string, expiryDate: Date): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .update({
      isPremium: true,
      tier: 'family_plus',
      premiumUpgradeDate: expiryDate.toISOString(),
      updatedAt: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to grant referral premium: ${error.message}`);
  }
};

/**
 * Upgrades a user to Family+ (legacy one-time lifetime payment path).
 * Sets both isPremium (backward compat) and tier = 'family_plus'.
 */
export const upgradeToPremium = async (userId: string, expiryDate: Date): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .update({
      isPremium: true,
      tier: 'family_plus',
      premiumUpgradeDate: expiryDate.toISOString(),
      updatedAt: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to upgrade to premium: ${error.message}`);
  }
};

/**
 * Activates the Family (yearly subscription) tier for a user.
 * Does NOT set isPremium — that remains false until they upgrade to Family+.
 */
export const upgradeToFamily = async (userId: string, subscriptionId: string): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .update({
      tier: 'family',
      subscriptionId,
      updatedAt: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to upgrade to Family tier: ${error.message}`);
  }
};

/**
 * Cancels the Family subscription — reverts user to free tier.
 * Called by the subscription-webhook when PayPal fires CANCELLED/SUSPENDED.
 */
export const cancelFamilySubscription = async (userId: string): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .update({
      tier: 'free',
      subscriptionId: null,
      nextBillingDate: null,
      updatedAt: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to cancel Family subscription: ${error.message}`);
  }
};

/**
 * Returns the user's referral code, generating and saving one if it doesn't exist yet.
 * Format: 'KIV' + first 7 chars of userId (no dashes, uppercase) — e.g. KIVA1B2C3D
 */
export const ensureReferralCode = async (userId: string): Promise<string> => {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('referralCode')
    .eq('id', userId)
    .single();

  if (error) {
    throw new Error(`Failed to get referral code: ${error.message}`);
  }

  const existing = data?.referralCode as string | null | undefined;
  if (existing) {
    return existing;
  }

  const generated = 'KIV' + userId.replace(/-/g, '').slice(0, 7).toUpperCase();

  const { error: updateError } = await supabase
    .from(TABLE_NAME)
    .update({ referralCode: generated, updatedAt: new Date().toISOString() })
    .eq('id', userId);

  if (updateError) {
    throw new Error(`Failed to save referral code: ${updateError.message}`);
  }

  return generated;
};

/**
 * Updates the next billing date for a Family subscription user.
 * Called by subscription-webhook on PAYMENT.SALE.COMPLETED.
 */
export const updateNextBillingDate = async (userId: string, nextBillingDate: string): Promise<void> => {
  const { error } = await supabase
    .from(TABLE_NAME)
    .update({
      nextBillingDate,
      updatedAt: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) {
    throw new Error(`Failed to update next billing date: ${error.message}`);
  }
};
