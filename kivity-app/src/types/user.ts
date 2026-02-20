export interface UserPreferences {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  theme?: string;
}

export interface UserProfile {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  photoURL?: string;
  role?: 'USER' | 'ADMIN';
  isPremium?: boolean;
  premiumUpgradeDate?: any; // Firebase Timestamp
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
  timezone?: string;
}

export type CreateUserProfileData = Omit<UserProfile, 'id' | 'createdAt' | 'lastLoginAt'>;
export type UpdateUserProfileData = Partial<CreateUserProfileData>; 