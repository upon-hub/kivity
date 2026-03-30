import { supabase } from '../config/supabase';
import { ensureReferralCode, grantReferralPremium } from './userService';

export interface ReferralStats {
  total: number;
  rewards: string[];
}

interface ReferralRow {
  id: string;
  rewardCode: string | null;
}

/**
 * Returns the number of completed referral reward records for a user and any earned reward codes.
 * Note: this counts reward grants (one per threshold met), not individual referred users.
 */
export const getUserReferrals = async (userId: string): Promise<ReferralStats> => {
  const { data, error } = await supabase
    .from('Referral')
    .select('id, rewardCode')
    .eq('referrerId', userId)
    .eq('status', 'completed');

  if (error) {
    throw new Error(`Failed to get referrals: ${error.message}`);
  }

  const rows = (data ?? []) as ReferralRow[];
  const total = rows.length;
  const rewards = rows
    .map((r) => r.rewardCode)
    .filter((code): code is string => code !== null && code !== '');

  return { total, rewards };
};

/**
 * Returns how many unique users have signed up using this user's referral code.
 * Calls the count_my_referrals() Postgres RPC (SECURITY DEFINER) to bypass RLS.
 * Returns 0 on any error so the referral page degrades gracefully before the DB migration runs.
 */
export const countMyReferrals = async (userId: string): Promise<number> => {
  try {
    const myCode = await ensureReferralCode(userId);
    const { data, error } = await supabase.rpc('count_my_referrals', { p_referral_code: myCode });
    if (error) return 0;
    return (data as number) ?? 0;
  } catch {
    return 0;
  }
};

/**
 * Checks if the user has earned the referral premium reward (≥2 friends signed up via their code).
 * If so, grants 30 days of premium and records the reward in the Referral table.
 * Returns true if premium was granted this call, false otherwise.
 *
 * Idempotent — safe to call on every login. The completed Referral record acts as the guard.
 * Requires the count_my_referrals() RPC and "referredByCode" column to be deployed in Supabase.
 * Degrades gracefully if the migration has not been run yet.
 */
export const checkAndGrantReferralPremium = async (userId: string): Promise<boolean> => {
  try {
    const myCode = await ensureReferralCode(userId);

    const { data: count, error: countError } = await supabase.rpc('count_my_referrals', { p_referral_code: myCode });
    if (countError || ((count as number) ?? 0) < 2) return false;

    // Idempotency: check whether reward was already issued
    const { data: existing, error: existError } = await supabase
      .from('Referral')
      .select('id')
      .eq('referrerId', userId)
      .eq('status', 'completed')
      .limit(1);

    if (existError || (existing && existing.length > 0)) return false;

    // Grant 30 days of Family+ premium
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);
    await grantReferralPremium(userId, expiryDate);

    // Record the reward grant — RLS allows referrerId = auth.uid()
    const { error: insertError } = await supabase
      .from('Referral')
      .insert({
        referrerId: userId,
        status: 'completed',
        rewardCode: 'REFERRAL_1MONTH',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

    if (insertError) {
      throw new Error(`Failed to record referral reward: ${insertError.message}`);
    }

    return true;
  } catch {
    return false;
  }
};
