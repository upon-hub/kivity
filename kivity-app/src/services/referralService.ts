import { supabase } from '../config/supabase';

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
