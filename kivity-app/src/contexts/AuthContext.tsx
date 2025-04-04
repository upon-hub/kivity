import React, { createContext, useContext, useState, useEffect } from 'react';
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
  updateProfile
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { createUserProfile, updateLastLogin, getUserProfile } from '../services/userService';

// Define the Auth context types
interface AuthContextType {
  user: User | null;
  userProfile: any;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserCredential>;
  register: (email: string, password: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<UserCredential>;
  updateUserDisplayName: (displayName: string) => Promise<void>;
}

// Create the Auth context
const AuthContext = createContext<AuthContextType>({
  user: null,
  userProfile: null,
  loading: true,
  login: async () => { throw new Error('Not implemented'); },
  register: async () => { throw new Error('Not implemented'); },
  logout: async () => { throw new Error('Not implemented'); },
  resetPassword: async () => { throw new Error('Not implemented'); },
  signInWithGoogle: async () => { throw new Error('Not implemented'); },
  updateUserDisplayName: async () => { throw new Error('Not implemented'); },
});

// Export a hook to use the Auth context
export const useAuth = () => useContext(AuthContext);

// Auth Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

  // Initialize the auth state
  useEffect(() => {
    console.log('AuthProvider: Setting up auth state listener');
    
    // Use real Firebase auth
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      console.log('Firebase auth state changed', currentUser?.email);
    });
    
    // Cleanup subscription
    return () => unsubscribe();
  }, []);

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

  const value = {
    user,
    userProfile,
    loading,
    login,
    register,
    logout,
    resetPassword,
    signInWithGoogle,
    updateUserDisplayName,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}; 