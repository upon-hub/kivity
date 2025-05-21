// Delete Test File
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, deleteDoc } from 'firebase/firestore';

// Initialize Firebase (using your existing config)
const app = initializeApp({
  // Your Firebase config from firebase.js
  apiKey: "your-api-key",
  authDomain: "kivity-anz.firebaseapp.com",
  projectId: "kivity-anz",
  storageBucket: "kivity-anz.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
});

const db = getFirestore(app);

// Function to directly delete a child profile
async function testDeleteChild(childId) {
  try {
    console.log(`Test: Deleting child with ID: ${childId}`);
    
    // Direct Firestore call to delete the document
    const childRef = doc(db, 'childProfiles', childId);
    await deleteDoc(childRef);
    
    console.log(`Test: Successfully deleted child with ID: ${childId}`);
    return true;
  } catch (error) {
    console.error('Test: Error deleting child:', error);
    return false;
  }
}

// Export for use in browser console
window.testDeleteChild = testDeleteChild; 