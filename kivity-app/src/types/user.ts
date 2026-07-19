export interface UserPreferences {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  theme?: 'light' | 'dark' | 'system';
  timezone?: string;
  onboardingCompleted?: boolean;
}

export interface UserProfile {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  displayName?: string;
  photoURL?: string;
  role?: 'USER' | 'ADMIN';
  isPremium?: boolean;
  tier?: 'free' | 'family' | 'family_plus';
  subscriptionId?: string;
  stripeSubscriptionId?: string | null;
  stripeCustomerId?: string | null;
  nextBillingDate?: string;
  premiumUpgradeDate?: any; // ISO date string
  isAdmin?: boolean;     // System administrator role
  isSiteAdmin?: boolean; // Site administrator role (highest level)
  createdAt?: string;
  lastLoginAt?: string;
  preferences?: UserPreferences;
  coParents?: Array<{
    userId: string;
    email: string;
    name: string;
    sharedChildren: string[];
    since: string;
  }>;
  updatedAt?: string;
  lastLogin?: string;
  bio?: string;
}

export type CreateUserProfileData = Omit<UserProfile, 'id' | 'createdAt' | 'lastLoginAt'>;
export type UpdateUserProfileData = Partial<CreateUserProfileData>; 