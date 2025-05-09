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

// Firebase Configuration
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
};

// Initialize the Firebase application
const app = initializeApp(firebaseConfig);

// Initialize Analytics
const analytics = getAnalytics(app);

// Initialize Firebase Authentication
const auth = getAuth(app);

// Initialize Firestore
const db = getFirestore(app);

// Initialize Firebase Functions
const functions = getFunctions(app);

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