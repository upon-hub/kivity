import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  User, 
  UserCredential
} from 'firebase/auth';
import { auth } from '../config/firebase';
import mockAuth from '../mocks/AuthMock';

// Define the Auth context types
interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserCredential | void>;
  register: (email: string, password: string) => Promise<UserCredential | void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

// Create the Auth context
const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  resetPassword: async () => {},
});

// Export a hook to use the Auth context
export const useAuth = () => useContext(AuthContext);

// Auth Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize the auth state with our mock auth
  useEffect(() => {
    console.log('AuthProvider: Setting up auth state listener');
    
    // Set initial user from localStorage
    const currentUser = mockAuth.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
    
    // Set up a listener for changes to localStorage - custom event
    const handleAuthChange = () => {
      console.log('Auth state changed, updating user');
      const updatedUser = mockAuth.getCurrentUser();
      setUser(updatedUser);
    };
    
    window.addEventListener('kivity-auth-change', handleAuthChange);
    
    return () => {
      window.removeEventListener('kivity-auth-change', handleAuthChange);
    };
  }, []);

  // Login function - use our mock implementation
  const login = async (email: string, password: string): Promise<UserCredential | void> => {
    console.log(`Attempting to log in: ${email}`);
    try {
      const result = await mockAuth.signInWithEmailAndPassword(auth, email, password);
      console.log('Login successful:', result.user.email);
      setUser(result.user);
      // Dispatch custom event to notify of auth change
      window.dispatchEvent(new Event('kivity-auth-change'));
      return result;
    } catch (error: any) {
      console.error('Login error:', error.code, error.message);
      throw error;
    }
  };

  // Register function - use our mock implementation
  const register = async (email: string, password: string): Promise<UserCredential | void> => {
    console.log(`Attempting to register: ${email}`);
    try {
      const result = await mockAuth.createUserWithEmailAndPassword(auth, email, password);
      console.log('Registration successful:', result.user.email);
      setUser(result.user);
      // Dispatch custom event to notify of auth change
      window.dispatchEvent(new Event('kivity-auth-change'));
      return result;
    } catch (error: any) {
      console.error('Registration error:', error.code, error.message);
      throw error;
    }
  };

  // Logout function - use our mock implementation
  const logout = async () => {
    console.log('Attempting to log out');
    try {
      await mockAuth.signOut(auth);
      setUser(null);
      console.log('Logout successful');
      // Dispatch custom event to notify of auth change
      window.dispatchEvent(new Event('kivity-auth-change'));
    } catch (error: any) {
      console.error('Logout error:', error.code, error.message);
      throw error;
    }
  };

  // Reset password function - mock implementation (just console log in development)
  const resetPassword = async (email: string) => {
    console.log(`Mock: Reset password for: ${email}`);
    // In a real app, this would send a password reset email
    // For our mock, we'll just log it and consider it successful
    return Promise.resolve();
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

export default AuthProvider; 