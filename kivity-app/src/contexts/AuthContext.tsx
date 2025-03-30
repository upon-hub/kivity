import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User, 
  UserCredential,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged
} from 'firebase/auth';
import { auth, useMocks, createUserWithEmailAndPassword as mockCreateUser, signInWithEmailAndPassword as mockSignIn, signOut as mockSignOut } from '../config/firebase';
import mockAuth from '../mocks/AuthMock';

// Define the Auth context types
interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserCredential>;
  register: (email: string, password: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

// Create the Auth context
const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => { throw new Error('Not implemented'); },
  register: async () => { throw new Error('Not implemented'); },
  logout: async () => { throw new Error('Not implemented'); },
  resetPassword: async () => { throw new Error('Not implemented'); },
});

// Export a hook to use the Auth context
export const useAuth = () => useContext(AuthContext);

// Auth Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize the auth state
  useEffect(() => {
    console.log('AuthProvider: Setting up auth state listener');
    
    if (useMocks) {
      // Use mock auth
      const currentUser = mockAuth.getCurrentUser();
      setUser(currentUser);
      setLoading(false);
      console.log('Mock auth state initialized', currentUser?.email);
      
      return () => {};
    } else {
      // Use real Firebase auth
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(false);
        console.log('Firebase auth state changed', currentUser?.email);
      });
      
      // Cleanup subscription
      return () => unsubscribe();
    }
  }, []);

  // Login function
  const login = async (email: string, password: string): Promise<UserCredential> => {
    console.log(`Attempting to log in: ${email}`);
    try {
      let result;
      if (useMocks) {
        result = await mockSignIn(auth, email, password);
      } else {
        result = await signInWithEmailAndPassword(auth, email, password);
      }
      console.log('Login successful:', result.user.email);
      setUser(result.user);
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
      let result;
      if (useMocks) {
        result = await mockCreateUser(auth, email, password);
      } else {
        result = await createUserWithEmailAndPassword(auth, email, password);
      }
      console.log('Registration successful:', result.user.email);
      setUser(result.user);
      return result;
    } catch (error: any) {
      console.error('Registration error:', error.code, error.message);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    console.log('Attempting to log out');
    try {
      if (useMocks) {
        await mockSignOut(auth);
      } else {
        await signOut(auth);
      }
      setUser(null);
      console.log('Logout successful');
    } catch (error: any) {
      console.error('Logout error:', error.code, error.message);
      throw error;
    }
  };

  // Reset password function
  const resetPassword = async (email: string) => {
    try {
      if (useMocks) {
        console.log('Mock password reset for:', email);
        // Mock just logs the request but doesn't do anything
      } else {
        await sendPasswordResetEmail(auth, email);
      }
      console.log('Password reset email sent to:', email);
    } catch (error: any) {
      console.error('Reset password error:', error.code, error.message);
      throw error;
    }
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}; 