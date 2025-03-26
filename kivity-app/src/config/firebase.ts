import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Mock Firebase configuration for development
// In production, use environment variables
const firebaseConfig = {
  apiKey: "AIzaSyDevelopmentMockKey123456789",
  authDomain: "kivity-app-dev.firebaseapp.com",
  projectId: "kivity-app-dev",
  storageBucket: "kivity-app-dev.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890",
  measurementId: "G-DEVMEASUREMENT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app; 