import { User, UserCredential, IdTokenResult } from 'firebase/auth';

// Mock user data
const mockUsers: { [key: string]: User } = {};

// Mock auth implementation
export const mockAuth = {
  createUserWithEmailAndPassword: async (email: string, password: string): Promise<UserCredential> => {
    if (mockUsers[email]) {
      throw new Error('auth/email-already-in-use');
    }

    const user: User = {
      uid: Math.random().toString(36).substring(7),
      email,
      emailVerified: false,
      isAnonymous: false,
      metadata: {
        creationTime: new Date().toISOString(),
        lastSignInTime: new Date().toISOString()
      },
      providerData: [],
      refreshToken: '',
      tenantId: null,
      delete: async () => {},
      getIdToken: async () => '',
      getIdTokenResult: async (): Promise<IdTokenResult> => ({
        token: '',
        expirationTime: '',
        authTime: '',
        issuedAtTime: '',
        signInProvider: null,
        claims: {},
        signInSecondFactor: null
      }),
      reload: async () => {},
      toJSON: () => ({}),
      displayName: null,
      phoneNumber: null,
      photoURL: null,
      providerId: 'password'
    } as unknown as User;

    mockUsers[email] = user;

    return {
      user,
      providerId: 'password',
      operationType: 'signIn'
    };
  },

  signInWithEmailAndPassword: async (email: string, password: string): Promise<UserCredential> => {
    const user = mockUsers[email];
    if (!user) {
      throw new Error('auth/user-not-found');
    }

    return {
      user,
      providerId: 'password',
      operationType: 'signIn'
    };
  },

  signOut: async (): Promise<void> => {
    // No-op in mock implementation
  },

  getCurrentUser: (): User | null => {
    // Return the first user in the mock users object
    const users = Object.values(mockUsers);
    return users.length > 0 ? users[0] : null;
  },

  addTestUser: (email: string, password: string): Promise<UserCredential> => {
    return mockAuth.createUserWithEmailAndPassword(email, password);
  }
}; 