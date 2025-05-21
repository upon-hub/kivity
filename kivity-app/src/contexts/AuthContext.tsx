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
import { UserProfile } from '../types/user';
import { db, doc, getDoc, setDoc } from '../config/firebase';

// Define the Auth context types
interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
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
  signup: (email: string, password: string, displayName: string) => Promise<any>;
  isAuthenticated: boolean;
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
  signup: async () => { throw new Error('Not implemented'); },
  isAuthenticated: false,
});

// Export a hook to use the Auth context
export const useAuth = () => useContext(AuthContext);

// Auth Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  // Load user profile when user changes
  useEffect(() => {
    const loadUserProfile = async () => {
      if (user) {
        try {
          console.log('Loading user profile for:', user.uid);
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            console.log('User profile exists');
            const userData = userDoc.data() as UserProfile;
            // Log the raw isPremium value from Firestore
            console.log('Raw isPremium from Firestore for user ' + user.uid + ':', userData.isPremium);
            setUserProfile(userData);
            console.log('User profile loaded:', {
              displayName: userData.displayName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
              isPremium: userData.isPremium || false,
              email: userData.email || 'No email',
              coParentsCount: userData.coParents?.length || 0
            });
          } else {
            console.log('No user profile found');
            setUserProfile(null);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
          setUserProfile(null);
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
    console.log('🔐 AuthContext: Setting up authentication listener');
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      console.log('🔐 AuthContext: Auth state changed:', currentUser ? `User ${currentUser.uid} (${currentUser.email})` : 'No user');
      
      setUser(currentUser);
      
      if (currentUser) {
        try {
          console.log('🔐 AuthContext: Fetching user profile for', currentUser.uid);
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            console.log('🔐 AuthContext: User profile exists');
            const userData = userDoc.data() as UserProfile;
            // Log the raw isPremium value from Firestore
            console.log('🔐 AuthContext: Raw isPremium from Firestore for user ' + currentUser.uid + ':', userData.isPremium);
            setUserProfile(userData);
            console.log('🔐 AuthContext: User profile loaded:', {
              displayName: userData.displayName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
              isPremium: userData.isPremium || false,
              email: userData.email || 'No email',
              coParentsCount: userData.coParents?.length || 0
            });
          } else {
            console.log('🔐 AuthContext: No user profile found');
            setUserProfile(null);
          }
        } catch (error) {
          console.error('🔐 AuthContext: Error fetching user profile:', error);
          setUserProfile(null);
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
  }, []);

  // Login function
  const login = async (email: string, password: string): Promise<UserCredential> => {
    console.log('🔐 AuthContext: Attempting login for', email);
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
    console.log('🔐 AuthContext: Creating account for', email);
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
    console.log('🔐 AuthContext: Attempting Google login');
    try {
      const provider = new GoogleAuthProvider();
      // Add additional scopes if needed
      provider.addScope('email');
      provider.addScope('profile');
      
      console.log('🔐 AuthContext: Google provider configured, attempting popup');
      
      try {
        const result = await signInWithPopup(auth, provider);
        console.log('🔐 Google sign-in successful:', {
          email: result.user.email,
          displayName: result.user.displayName,
          uid: result.user.uid,
          photoURL: result.user.photoURL,
          providerId: result.providerId
        });
        
        setUser(result.user);
        
        // Create/update user profile after Google sign in
        if (result.user) {
          const userRef = doc(db, 'users', result.user.uid);
          console.log('🔐 AuthContext: Checking if user profile exists');
          const userSnap = await getDoc(userRef);
          
          if (!userSnap.exists()) {
            console.log('🔐 AuthContext: Creating new user profile after Google sign-in');
            await setDoc(userRef, {
              email: result.user.email,
              displayName: result.user.displayName,
              photoURL: result.user.photoURL,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              isPremium: false
            });
            console.log('🔐 AuthContext: User profile created successfully');
          } else {
            console.log('🔐 AuthContext: User profile already exists, updating last login');
            await updateLastLogin(result.user.uid);
          }
        }
        
        return result;
      } catch (popupError: any) {
        console.error('🔐 AuthContext: Popup error during Google sign-in:', popupError.code, popupError.message);
        if (popupError.code === 'auth/popup-blocked') {
          console.log('🔐 AuthContext: Popup was blocked by browser, try using redirect method instead');
        }
        throw popupError;
      }
    } catch (error: any) {
      console.error('🔐 Google sign-in error:', error.code, error.message);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    console.log('🔐 AuthContext: Logging out');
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
    console.log('🔐 AuthContext: Sending password reset for', email);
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

  // Signup function
  const signup = async (email: string, password: string, displayName: string): Promise<any> => {
    console.log('🔐 AuthContext: Creating account for', email);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      console.log('Registration successful:', result.user.email);
      setUser(result.user);
      
      // Create user profile for new signup
      if (result.user) {
        console.log('🔐 AuthContext: Creating user profile after signup');
        const userRef = doc(db, 'users', result.user.uid);
        await setDoc(userRef, {
          email: email,
          displayName: displayName,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isPremium: false
        });
      }
      
      return result;
    } catch (error: any) {
      console.error('Registration error:', error.code, error.message);
      throw error;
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
    refreshUserData,
    signup,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}; 