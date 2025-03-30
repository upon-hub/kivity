import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getAnalytics } from 'firebase/analytics';
import { 
  getFirestore, 
  Firestore, 
  DocumentData,
  CollectionReference,
  Query,
  DocumentReference,
  connectFirestoreEmulator,
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit
} from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import mockAuth from '../mocks/AuthMock';

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyB-m4Q2QVkvikY3cxAWMQY-Yri4vtqw5D8",
  authDomain: "kivity-anz.firebaseapp.com",
  projectId: "kivity-anz",
  storageBucket: "kivity-anz.firebasestorage.app",
  messagingSenderId: "757038939292",
  appId: "1:757038939292:web:bb8e5c9af72bb61ffd4159",
  measurementId: "G-Z0HQ4J1C68"
};

// Flag to use mocks instead of real Firebase - Setting to true to use mock auth
export const useMocks = false;

// Initialize the Firebase application
export const app = initializeApp(firebaseConfig);

// Initialize Analytics
export const analytics = getAnalytics(app);

// Initialize Firebase Authentication - Using mock auth for authentication
export const auth = useMocks ? {} as any : getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

// Export Firestore functions for v9 modular API
export {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit
};

// Export Firestore types for type checking
export type { 
  DocumentData,
  CollectionReference,
  Query,
  DocumentReference,
  Firestore 
};

// Export Firebase services for use in application
export const storage = getStorage(app);

// Log Firebase connection status
console.log('Firebase initialized in MOCK mode');

/* Comment out emulator connections since Java is not installed
try {
  // Connect to Firebase emulators - adding { disableWarnings: true } to auth emulator
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectStorageEmulator(storage, 'localhost', 9199);
  console.log('Connected to Firebase emulators');
} catch (error) {
  console.error('Error connecting to Firebase emulators:', error);
}
*/

// Export mock auth functions if using mocks
export const { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, addTestUser } = useMocks ? mockAuth : {} as any;

export default app; 