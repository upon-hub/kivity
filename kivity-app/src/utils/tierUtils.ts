/**
 * tierUtils.ts — Single source of truth for Kivity tier logic.
 *
 * Tier hierarchy:
 *   free < family < family_plus
 *
 * Backward-compat rule: any user with isPremium=true is treated as family_plus
 * regardless of their tier column value. This covers grandfathered $6.99 users.
 */

export type UserTier = 'free' | 'family' | 'family_plus';

/**
 * Returns true for Family or Family+ tier.
 * Grants: unlimited children, co-parent coordination.
 */
export function hasFamilyAccess(tier?: UserTier | string, isPremium?: boolean): boolean {
  if (isPremium === true) return true;
  return tier === 'family' || tier === 'family_plus';
}

/**
 * Returns true for Family+ tier only.
 * Grants: Chores, Messages, Grocery.
 */
export function hasFamilyPlusAccess(tier?: UserTier | string, isPremium?: boolean): boolean {
  if (isPremium === true) return true;
  return tier === 'family_plus';
}

/**
 * Returns a human-readable display label for the tier.
 */
export function tierLabel(tier?: UserTier | string, isPremium?: boolean): string {
  if (hasFamilyPlusAccess(tier, isPremium)) return 'Family+';
  if (hasFamilyAccess(tier, isPremium)) return 'Family';
  return 'Starter';
}

/**
 * Returns the effective tier string, accounting for isPremium legacy flag.
 */
export function effectiveTier(tier?: UserTier | string, isPremium?: boolean): UserTier {
  if (isPremium === true && (tier === 'free' || !tier)) return 'family_plus';
  if (tier === 'family_plus') return 'family_plus';
  if (tier === 'family') return 'family';
  return 'free';
}
