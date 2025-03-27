import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { 
  getFirestore, 
  Firestore, 
  DocumentData,
  CollectionReference,
  Query,
  DocumentReference,
  connectFirestoreEmulator
} from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import mockAuth from '../mocks/AuthMock';
import { initMockFirestore } from '../mocks/FirestoreMock';
import { mockStorage } from '../mocks/StorageMock';

// Firebase Configuration
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || ""
};

// Flag to use mocks or not
export const useMocks = true; // Hardcode to true for now to ensure we use mocks

// Initialize the Firebase application
export const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = useMocks ? mockAuth : getAuth(app);

// Initialize Firestore
const firestore = getFirestore(app);

// Initialize and get the mock Firestore
const mockFirestore = initMockFirestore();

// Export the Firestore instance based on the mock flag
export const db: any = useMocks ? mockFirestore : firestore;

// Export Firestore types for type checking
export type { 
  DocumentData,
  CollectionReference,
  Query,
  DocumentReference,
  Firestore 
};

// Export Firebase services for use in application
export const storage = useMocks ? mockStorage : getStorage(app);

// Log Firebase connection status
console.log(`Firebase initialized in ${useMocks ? 'MOCK' : 'REAL'} mode`);

// If in development mode and using real services, connect to emulators if available
if (process.env.NODE_ENV === 'development' && !useMocks) {
  try {
    // Connect to Firebase emulators if available
    connectAuthEmulator(getAuth(app), 'http://localhost:9099');
    connectFirestoreEmulator(getFirestore(app), 'localhost', 8080);
    connectStorageEmulator(getStorage(app), 'localhost', 9199);
    console.log('Connected to Firebase emulators');
  } catch (error) {
    console.error('Error connecting to Firebase emulators:', error);
  }
}

export default app; 