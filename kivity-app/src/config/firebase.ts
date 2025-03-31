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
  limit
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyB-m4Q2QVkvikY3cxAWMQY-Yri4vtqw5D8",
  authDomain: "kivity-anz.firebaseapp.com",
  projectId: "kivity-anz",
  storageBucket: "kivity-anz.appspot.com", // Fixed storage bucket URL
  messagingSenderId: "757038939292",
  appId: "1:757038939292:web:bb8e5c9af72bb61ffd4159",
  measurementId: "G-Z0HQ4J1C68"
};

// Initialize the Firebase application
export const app = initializeApp(firebaseConfig);

// Initialize Analytics
export const analytics = getAnalytics(app);

// Initialize Firebase Authentication
export const auth = getAuth(app);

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
console.log('Firebase initialized with real authentication');

export default app; 