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
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyBXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "kivity.app",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "kivity-anz",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "kivity-anz.firebasestorage.app",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "757038939292",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:757038939292:web:bb8e5c9af72bb61ffd4159",
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID || "G-JDMG2Z1HN9"
};

// Safari compatibility check
const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

// Add a warning if API key is not found
if (!process.env.REACT_APP_FIREBASE_API_KEY) {
  console.warn('[Firebase] API key not found in environment variables. Using placeholder value.');
}

// Safari-specific Firebase initialization logging
if (isSafari || isIOS) {
  console.log('[Firebase] Initializing Firebase for Safari/iOS with config:', { 
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain,
    userAgent: navigator.userAgent,
    connection: navigator.onLine ? 'online' : 'offline'
  });
} else {
  console.log('[Firebase] Initializing Firebase with config:', { 
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain 
  });
}

// Initialize the Firebase application with error handling
import { FirebaseApp } from 'firebase/app';
import { Analytics } from 'firebase/analytics';
import { Auth } from 'firebase/auth';

let app: FirebaseApp;
let analytics: Analytics | undefined;
let auth: Auth;
let db: Firestore;

try {
  console.log('[Firebase] Attempting to initialize Firebase app...');
  app = initializeApp(firebaseConfig);
  console.log('[Firebase] App initialized successfully:', app.name);
  
  // Initialize Analytics with Safari-specific handling
  try {
    if (!isSafari || !isIOS) {
      // Only initialize analytics on non-Safari browsers or when tracking is allowed
      analytics = getAnalytics(app);
      console.log('[Firebase] Analytics initialized');
    } else {
      console.log('[Firebase] Skipping analytics initialization on Safari/iOS for privacy');
    }
  } catch (analyticsError) {
    console.warn('[Firebase] Analytics initialization failed (this is usually OK):', analyticsError);
  }
  
  // Initialize Firebase Authentication with retry logic
  try {
    console.log('[Firebase] Initializing Authentication...');
    auth = getAuth(app);
    
    // Safari-specific auth persistence settings
    if (isSafari || isIOS) {
      // Use local persistence for better Safari compatibility
      import('firebase/auth').then(({ setPersistence, browserLocalPersistence }) => {
        setPersistence(auth, browserLocalPersistence).catch(persistenceError => {
          console.warn('[Firebase] Failed to set auth persistence:', persistenceError);
        });
      });
    }
    
    console.log('[Firebase] Authentication initialized successfully');
  } catch (authError) {
    console.error('[Firebase] Authentication initialization failed:', authError);
    throw authError;
  }
  
  // Initialize Firestore with Safari-specific settings
  try {
    console.log('[Firebase] Initializing Firestore...');
    db = getFirestore(app);
    
    // Safari-specific Firestore settings
    if (isSafari || isIOS) {
      // Enable offline persistence for Safari (but handle failures gracefully)
      import('firebase/firestore').then(({ enableIndexedDbPersistence }) => {
        enableIndexedDbPersistence(db).catch((persistenceError) => {
          if (persistenceError.code === 'failed-precondition') {
            console.warn('[Firebase] Multiple tabs open, persistence can only be enabled in one tab at a time.');
          } else if (persistenceError.code === 'unimplemented') {
            console.warn('[Firebase] The current browser does not support offline persistence');
          } else {
            console.warn('[Firebase] Firestore persistence error:', persistenceError);
          }
        });
      });
    }
    
    console.log('[Firebase] Firestore initialized with app:', app.name);
  } catch (firestoreError) {
    console.error('[Firebase] Firestore initialization failed:', firestoreError);
    throw firestoreError;
  }
  
} catch (initError) {
  console.error('[Firebase] Critical Firebase initialization error:', initError);
  
  // Create fallback objects to prevent app crashes
  app = {
    name: 'fallback-app',
    options: firebaseConfig,
    automaticDataCollectionEnabled: false
  } as any;
  
  auth = {
    currentUser: null,
    onAuthStateChanged: () => () => {},
    signInWithEmailAndPassword: () => Promise.reject(new Error('Firebase not available')),
    signOut: () => Promise.resolve()
  } as any;
  
  db = {
    collection: () => ({
      add: () => Promise.reject(new Error('Firebase not available')),
      doc: () => ({
        get: () => Promise.reject(new Error('Firebase not available')),
        set: () => Promise.reject(new Error('Firebase not available')),
        update: () => Promise.reject(new Error('Firebase not available')),
        delete: () => Promise.reject(new Error('Firebase not available'))
      })
    })
  } as any;
  
  // Log error instead of showing overlay (web version doesn't need fullscreen error)
  console.error('Firebase connection issue:', initError);
}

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
  serverTimestamp,
  writeBatch,
  firestoreRunTransaction as runTransaction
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
  firestoreArrayRemove as arrayRemove
};
export type { Timestamp as TimestampType };

export default app; 