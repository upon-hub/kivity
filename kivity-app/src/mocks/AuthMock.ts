// AuthMock.ts
// This provides a mock implementation of Firebase authentication
// that works without requiring a real Firebase project

import { User, UserCredential } from 'firebase/auth';

// Local storage keys
const MOCK_USERS_KEY = 'kivity_mock_users';
const CURRENT_USER_KEY = 'kivity_current_user';

// Mock user structure
interface MockUser {
  uid: string;
  email: string;
  password: string;
  displayName?: string;
  photoURL?: string;
  phoneNumber?: string;
  createdAt: number;
}

// Extended User interface to include internal methods used by Firebase SDK
interface ExtendedUser extends User {
  _stopProactiveRefresh?: () => void;
}

// Get mock users from localStorage
const getMockUsers = (): Record<string, MockUser> => {
  const usersJson = localStorage.getItem(MOCK_USERS_KEY);
  return usersJson ? JSON.parse(usersJson) : {};
};

// Save mock users to localStorage
const saveMockUsers = (users: Record<string, MockUser>) => {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
};

// Create a mock User object from a MockUser
const createFirebaseUserFromMock = (mockUser: MockUser): ExtendedUser => {
  return {
    uid: mockUser.uid,
    email: mockUser.email,
    displayName: mockUser.displayName || null,
    photoURL: mockUser.photoURL || null,
    phoneNumber: mockUser.phoneNumber || null,
    emailVerified: true,
    isAnonymous: false,
    metadata: {
      creationTime: new Date(mockUser.createdAt).toISOString(),
      lastSignInTime: new Date().toISOString(),
    },
    providerData: [],
    refreshToken: '',
    tenantId: null,
    delete: () => Promise.resolve(),
    getIdToken: () => Promise.resolve('mock-token'),
    getIdTokenResult: () => Promise.resolve({
      token: 'mock-token',
      signInProvider: 'password',
      signInSecondFactor: null,
      expirationTime: new Date(Date.now() + 3600000).toISOString(),
      issuedAtTime: new Date().toISOString(),
      authTime: new Date().toISOString(),
      claims: {},
    }),
    reload: () => Promise.resolve(),
    toJSON: () => ({}),
    providerId: 'password',
    // Add internal Firebase methods that are used by the SDK
    _stopProactiveRefresh: () => {},
  };
};

// Mock Firebase Authentication functions
export const mockAuth = {
  // Create user with email and password
  createUserWithEmailAndPassword: async (
    auth: any,
    email: string,
    password: string
  ): Promise<UserCredential> => {
    console.log('Mock: Creating user with email and password', email);
    
    // Validate email and password
    if (!email || !email.includes('@')) {
      const error = new Error('The email address is invalid.');
      // @ts-ignore
      error.code = 'auth/invalid-email';
      throw error;
    }
    
    if (!password || password.length < 6) {
      const error = new Error('Password should be at least 6 characters.');
      // @ts-ignore
      error.code = 'auth/weak-password';
      throw error;
    }
    
    // Get existing users
    const users = getMockUsers();
    
    // Check if user already exists
    if (users[email]) {
      const error = new Error('The email address is already in use.');
      // @ts-ignore
      error.code = 'auth/email-already-in-use';
      throw error;
    }
    
    // Create new user
    const newUser: MockUser = {
      uid: 'mock-uid-' + Date.now().toString(),
      email,
      password,
      phoneNumber: '',
      createdAt: Date.now(),
    };
    
    // Save user
    users[email] = newUser;
    saveMockUsers(users);
    
    // Save as current user
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
    
    // Return mock user credential
    const firebaseUser = createFirebaseUserFromMock(newUser);
    
    return {
      user: firebaseUser as User,
      providerId: 'password',
      operationType: 'signIn',
    };
  },
  
  // Sign in with email and password
  signInWithEmailAndPassword: async (
    auth: any,
    email: string,
    password: string
  ): Promise<UserCredential> => {
    console.log('Mock: Signing in with email and password', email);
    
    // Get existing users
    const users = getMockUsers();
    
    // Check if user exists
    const user = users[email];
    if (!user) {
      const error = new Error('No user found with this email.');
      // @ts-ignore
      error.code = 'auth/user-not-found';
      throw error;
    }
    
    // Check password
    if (user.password !== password) {
      const error = new Error('Wrong password.');
      // @ts-ignore
      error.code = 'auth/wrong-password';
      throw error;
    }
    
    // Save as current user
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    
    // Return mock user credential
    const firebaseUser = createFirebaseUserFromMock(user);
    
    return {
      user: firebaseUser as User,
      providerId: 'password',
      operationType: 'signIn',
    };
  },
  
  // Sign out
  signOut: async (auth: any): Promise<void> => {
    console.log('Mock: Signing out');
    localStorage.removeItem(CURRENT_USER_KEY);
    return Promise.resolve();
  },
  
  // Get current user
  getCurrentUser: (): User | null => {
    const userJson = localStorage.getItem(CURRENT_USER_KEY);
    if (!userJson) return null;
    
    const mockUser: MockUser = JSON.parse(userJson);
    return createFirebaseUserFromMock(mockUser) as User;
  },
  
  // Add test user for convenience
  addTestUser: (email: string, password: string): void => {
    const users = getMockUsers();
    
    // Create test user if it doesn't exist
    if (!users[email]) {
      const testUser: MockUser = {
        uid: 'test-user-uid',
        email,
        password,
        displayName: 'Test User',
        phoneNumber: '',
        createdAt: Date.now(),
      };
      
      users[email] = testUser;
      saveMockUsers(users);
      console.log('Mock: Test user added', email);
    } else {
      console.log('Mock: Test user already exists', email);
    }
  }
};

// Initialize with test user
mockAuth.addTestUser('test@kivityapp.com', 'Test123456!');

export default mockAuth; 