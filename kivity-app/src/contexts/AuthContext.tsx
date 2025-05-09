import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  User, 
  UserCredential,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  updatePassword as firebaseUpdatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { createUserProfile, updateLastLogin, getUserProfile, updateUserProfile as updateUserData } from '../services/userService';

// Define the Auth context types
interface AuthContextType {
  user: User | null;
  userProfile: any;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<UserCredential>;
  register: (email: string, password: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  updateUserDisplayName: (displayName: string) => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateUserProfile: (data: {firstName?: string, lastName?: string}) => Promise<void>;
  refreshUserData: () => Promise<void>;
}

// Create the Auth context
const AuthContext = createContext<AuthContextType>({
  user: null,
  userProfile: null,
  loading: true,
  isAdmin: false,
  login: async () => { throw new Error('Not implemented'); },
  register: async () => { throw new Error('Not implemented'); },
  logout: async () => { throw new Error('Not implemented'); },
  resetPassword: async () => { throw new Error('Not implemented'); },
  signInWithGoogle: async () => { throw new Error('Not implemented'); },
  updateUserDisplayName: async () => { throw new Error('Not implemented'); },
  updatePassword: async () => { throw new Error('Not implemented'); },
  updateUserProfile: async () => { throw new Error('Not implemented'); },
  refreshUserData: async () => { throw new Error('Not implemented'); },
});

// Export a hook to use the Auth context
export const useAuth = () => useContext(AuthContext);

// Auth Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  // Load user profile when user changes
  useEffect(() => {
    const loadUserProfile = async () => {
      if (user) {
        try {
          console.log('Loading user profile for:', user.uid);
          const profile = await getUserProfile(user.uid);
          setUserProfile(profile);
          
          // Update last login for returning users
          await updateLastLogin(user.uid);
        } catch (error) {
          console.error('Error loading user profile:', error);
        }
      } else {
        setUserProfile(null);
      }
    };
    
    loadUserProfile();
  }, [user]);

  // Function to check if user is admin
  const checkIfAdmin = useCallback((email: string | null, profile: any) => {
    // Check if admin flag is set in user profile
    if (profile && (profile.isAdmin === true || profile.isSiteAdmin === true)) {
      return true;
    }
    
    // Fallback to email check for legacy support
    if (!email) return false;
    
    // List of admin emails
    const adminEmails = ['admin@example.com', 'whm1919@hotmail.com', 'user@example.com']; // Replace with your admin emails
    return adminEmails.includes(email);
  }, []);

  // Initialize the auth state
  useEffect(() => {
    console.log('AuthProvider: Setting up auth state listener');
    
    // Use real Firebase auth
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        setUser(currentUser);
        
        // Load user profile
        try {
          const profile = await getUserProfile(currentUser.uid);
          setUserProfile(profile);
          
          // Check if admin based on profile and email
          setIsAdmin(checkIfAdmin(currentUser.email, profile));
        } catch (error) {
          console.error("Error loading user profile:", error);
          
          // Fallback to email-based admin check if profile loading fails
          setIsAdmin(checkIfAdmin(currentUser.email, null));
        }
      } else {
        setUser(null);
        setUserProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    
    // Cleanup subscription
    return () => unsubscribe();
  }, [checkIfAdmin]);

  // Login function
  const login = async (email: string, password: string): Promise<UserCredential> => {
    console.log(`Attempting to log in: ${email}`);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      console.log('Login successful:', result.user.email);
      setUser(result.user);
      
      // Update last login
      if (result.user) {
        await updateLastLogin(result.user.uid);
      }
      
      return result;
    } catch (error: any) {
      console.error('Login error:', error.code, error.message);
      throw error;
    }
  };

  // Register function
  const register = async (email: string, password: string): Promise<UserCredential> => {
    console.log(`Attempting to register: ${email}`);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      console.log('Registration successful:', result.user.email);
      setUser(result.user);
      
      // Note: User profile creation will be handled by the component after registration
      // to include additional details like first/last name
      
      return result;
    } catch (error: any) {
      console.error('Registration error:', error.code, error.message);
      throw error;
    }
  };

  // Google Sign-in function
  const signInWithGoogle = async (): Promise<UserCredential> => {
    console.log('Attempting to sign in with Google');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      console.log('Google sign-in successful:', result.user.email);
      setUser(result.user);
      
      // Check if this is a first-time sign-in
      const profile = await getUserProfile(result.user.uid);
      
      if (!profile) {
        // Create a user profile for first-time Google sign-ins
        const nameParts = result.user.displayName?.split(' ') || ['', ''];
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        await createUserProfile(result.user.uid, {
          firstName,
          lastName,
          email: result.user.email || '',
          photoURL: result.user.photoURL || '',
          createdAt: new Date().toISOString(),
        });
      } else {
        // Update last login for returning users
        await updateLastLogin(result.user.uid);
      }
      
      return result;
    } catch (error: any) {
      console.error('Google sign-in error:', error.code, error.message);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    console.log('Attempting to log out');
    try {
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      console.log('Logout successful');
    } catch (error: any) {
      console.error('Logout error:', error.code, error.message);
      throw error;
    }
  };

  // Reset password function
  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      console.log('Password reset email sent to:', email);
    } catch (error: any) {
      console.error('Reset password error:', error.code, error.message);
      throw error;
    }
  };

  // Update user display name
  const updateUserDisplayName = async (displayName: string) => {
    try {
      if (user) {
        await updateProfile(user, { displayName });
        // Force refresh the user
        setUser({ ...user, displayName });
        console.log('Display name updated to:', displayName);
      }
    } catch (error: any) {
      console.error('Update profile error:', error);
      throw error;
    }
  };
  
  // Update password
  const updatePassword = async (currentPassword: string, newPassword: string) => {
    try {
      if (user && user.email) {
        // Re-authenticate user first
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        
        // Then update password
        await firebaseUpdatePassword(user, newPassword);
        console.log('Password updated successfully');
      } else {
        throw new Error('User not logged in or missing email');
      }
    } catch (error: any) {
      console.error('Update password error:', error);
      if (error.code === 'auth/wrong-password') {
        throw new Error('Current password is incorrect');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('New password is too weak. It should be at least 6 characters');
      }
      throw error;
    }
  };
  
  // Update user profile data (first name, last name)
  const updateUserProfile = async (data: {firstName?: string, lastName?: string}) => {
    try {
      if (user) {
        // Check if profile exists
        if (!userProfile) {
          // Create initial profile if it doesn't exist
          console.log('Creating initial user profile for:', user.uid);
          await createUserProfile(user.uid, {
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            email: user.email || '',
            photoURL: user.photoURL || '',
            createdAt: new Date().toISOString(),
          });
        } else {
          // Update existing Firestore profile
          await updateUserData(user.uid, data);
        }
        
        // Update display name in Firebase Auth
        if (data.firstName || data.lastName) {
          const firstName = data.firstName || (userProfile?.firstName || '');
          const lastName = data.lastName || (userProfile?.lastName || '');
          const displayName = `${firstName} ${lastName}`.trim();
          
          if (displayName) {
            await updateUserDisplayName(displayName);
          }
        }
        
        // Update local state
        setUserProfile((prevProfile: any) => ({
          ...prevProfile,
          ...data
        }));
        
        console.log('User profile updated successfully');
      } else {
        throw new Error('User not logged in');
      }
    } catch (error: any) {
      console.error('Update user profile error:', error);
      throw error;
    }
  };

  // Function to refresh user data
  const refreshUserData = async (): Promise<void> => {
    if (user) {
      try {
        console.log('Refreshing user profile data for:', user.uid);
        const profile = await getUserProfile(user.uid);
        console.log('Refreshed profile data:', profile);
        setUserProfile(profile);
        
        // Check if admin based on profile and email
        setIsAdmin(checkIfAdmin(user.email, profile));
      } catch (error) {
        console.error('Error refreshing user profile:', error);
        throw error;
      }
    }
  };

  const value = {
    user,
    userProfile,
    loading,
    isAdmin,
    login,
    register,
    logout,
    resetPassword,
    signInWithGoogle,
    updateUserDisplayName,
    updatePassword,
    updateUserProfile,
    refreshUserData
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}; 