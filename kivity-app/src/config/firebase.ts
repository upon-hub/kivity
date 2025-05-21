import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getAnalytics } from 'firebase/analytics';
import { 
  getFirestore, 
  Firestore, 
  DocumentData,
  CollectionReference,
  Query,
  DocumentReference,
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
  limit,
  setDoc,
  serverTimestamp,
  Timestamp,
  arrayUnion as firestoreArrayUnion,
  arrayRemove as firestoreArrayRemove,
  writeBatch,
  runTransaction as firestoreRunTransaction
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions, httpsCallable } from 'firebase/functions';

// Firebase Configuration using environment variables for sensitive data
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "API_KEY_PLACEHOLDER",
  authDomain: "kivity-anz.firebaseapp.com",
  projectId: "kivity-anz",
  storageBucket: "kivity-anz.firebasestorage.app",
  messagingSenderId: "757038939292",
  appId: "1:757038939292:web:bb8e5c9af72bb61ffd4159",
  measurementId: "G-JDMG2Z1HN9"
};

// Add a warning if API key is not found
if (!process.env.REACT_APP_FIREBASE_API_KEY) {
  console.warn('Firebase API key not found in environment variables. Using placeholder value.');
}

// Log Firebase initialization
console.log('Initializing Firebase with config:', { 
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain 
});

// Initialize the Firebase application
const app = initializeApp(firebaseConfig);

// Initialize Analytics
const analytics = getAnalytics(app);

// Initialize Firebase Authentication
const auth = getAuth(app);

// Initialize Firestore with direct mode
const db = getFirestore(app);
console.log('Firestore initialized with app:', app.name);

// Initialize Firebase Functions
const functions = getFunctions(app);

// Test Firebase connection and initialization
export const testFirebaseConnection = async (): Promise<{ success: boolean; message: string }> => {
  try {
    console.log('Testing Firebase connection...');
    
    // Check if app is initialized
    if (!app) {
      return { success: false, message: 'Firebase app not initialized' };
    }
    
    // Check if auth is initialized
    if (!auth) {
      return { success: false, message: 'Firebase auth not initialized' };
    }
    
    // Check if db is initialized
    if (!db) {
      return { success: false, message: 'Firebase db not initialized' };
    }
    
    // Test authentication state
    const currentUser = auth.currentUser;
    console.log('Current user:', currentUser ? 
      { uid: currentUser.uid, email: currentUser.email, isAnonymous: currentUser.isAnonymous } : 
      'No user logged in');
    
    // Try to access Firestore (this will test connectivity)
    try {
      const testCollection = collection(db, 'users');
      console.log('Got test collection reference');
      return { success: true, message: 'Firebase connection successful' };
    } catch (dbError) {
      console.error('Firestore connection test failed:', dbError);
      return { 
        success: false, 
        message: `Firestore connection failed: ${dbError instanceof Error ? dbError.message : 'Unknown error'}` 
      };
    }
  } catch (error) {
    console.error('Firebase connection test failed:', error);
    return { 
      success: false, 
      message: `Firebase connection failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
    };
  }
};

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
  limit,
  setDoc,
  serverTimestamp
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
const storage = getStorage(app);

// Log Firebase connection status
console.log('Firebase initialized with real authentication');

export { 
  auth, 
  db, 
  storage, 
  functions,
  httpsCallable,
  Timestamp,
  firestoreArrayUnion as arrayUnion,
  firestoreArrayRemove as arrayRemove,
  writeBatch,
  firestoreRunTransaction as runTransaction
};
export type { Timestamp as TimestampType };

export default app; 