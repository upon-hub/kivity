import { supabase } from '../config/supabase';
import { grantReferralPremium } from './userService';

export interface ReferralStats {
  total: number;
  rewards: string[];
}

interface ReferralRow {
  id: string;
  rewardCode: string | null;
}

/**
 * Returns the number of completed referrals for a user and any earned reward codes.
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
 * Checks if the user has earned the referral premium reward (2 unique accepted co-parent invitations).
 * If so, grants 30 days of premium and records the reward in the Referral table.
 * Returns true if premium was granted this call, false otherwise (already rewarded or threshold not met).
 *
 * Safe to call on every login — idempotent via the completed Referral record check.
 */
export const checkAndGrantReferralPremium = async (userId: string): Promise<boolean> => {
  // Count unique recipients with accepted invitations sent by this user
  const { data: accepted, error: acceptedError } = await supabase
    .from('CoParentInvitation')
    .select('recipientEmail')
    .eq('senderId', userId)
    .eq('status', 'accepted');

  if (acceptedError) return false;

  const uniqueAccepted = new Set(
    (accepted ?? []).map((r: { recipientEmail: string }) => r.recipientEmail.toLowerCase())
  );
  if (uniqueAccepted.size < 2) return false;

  // Check if reward was already issued (idempotency guard)
  const { data: existing, error: existError } = await supabase
    .from('Referral')
    .select('id')
    .eq('referrerId', userId)
    .eq('status', 'completed')
    .limit(1);

  if (existError || (existing && existing.length > 0)) return false;

  // Grant 30 days of premium
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 30);
  await grantReferralPremium(userId, expiryDate);

  // Record the reward — RLS requires referrerId = auth.uid()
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
};
