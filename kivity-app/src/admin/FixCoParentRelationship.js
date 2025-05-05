// This is an admin script to fix co-parent relationships
// Copy this code and run it in a Node.js environment with Firebase admin SDK

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json'); // Download from Firebase console

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

/**
 * This script fixes co-parent relationships by:
 * 1. Reading the invitation data
 * 2. Creating proper co-parent entries in both user profiles
 * 3. Ensuring correct permissions with shared children
 * 
 * Usage:
 * - Download serviceAccountKey.json from Firebase console
 * - Run this script with Node.js:
 *   node FixCoParentRelationship.js <originalParentEmail> <coParentEmail> <childId>
 */

async function fixCoParentRelationship(originalParentEmail, coParentEmail, childId) {
  console.log(`Fixing co-parent relationship between ${originalParentEmail} and ${coParentEmail} for child ${childId}`);

  try {
    // Find the original parent by email
    const originalParentSnapshot = await db.collection('users')
      .where('email', '==', originalParentEmail)
      .get();
    
    if (originalParentSnapshot.empty) {
      throw new Error(`Original parent with email ${originalParentEmail} not found`);
    }
    
    // Find the co-parent by email
    const coParentSnapshot = await db.collection('users')
      .where('email', '==', coParentEmail)
      .get();
    
    if (coParentSnapshot.empty) {
      throw new Error(`Co-parent with email ${coParentEmail} not found`);
    }

    // Find the child
    const childSnapshot = await db.collection('children')
      .where('id', '==', childId)
      .get();
    
    if (childSnapshot.empty) {
      throw new Error(`Child with ID ${childId} not found`);
    }
    
    const originalParentDoc = originalParentSnapshot.docs[0];
    const coParentDoc = coParentSnapshot.docs[0];
    const childDoc = childSnapshot.docs[0];
    
    const originalParentId = originalParentDoc.id;
    const coParentId = coParentDoc.id;
    const originalParentData = originalParentDoc.data();
    const coParentData = coParentDoc.data();
    const childData = childDoc.data();
    
    console.log('Original parent:', originalParentId, originalParentData.email);
    console.log('Co-parent:', coParentId, coParentData.email);
    console.log('Child:', childId, childData.name);

    // Create co-parent entries
    const now = new Date().toISOString();
    
    // Entry for original parent's profile
    const coParentEntry = {
      userId: coParentId,
      email: coParentData.email,
      name: `${coParentData.firstName || ''} ${coParentData.lastName || ''}`.trim() || 'Co-parent',
      sharedChildren: [childId],
      since: now
    };
    
    // Entry for co-parent's profile
    const originalParentEntry = {
      userId: originalParentId,
      email: originalParentData.email,
      name: `${originalParentData.firstName || ''} ${originalParentData.lastName || ''}`.trim() || 'Parent',
      sharedChildren: [childId],
      since: now
    };

    // Start a batch operation
    const batch = db.batch();
    
    // First, remove any existing co-parent entries
    const originalParentRef = db.collection('users').doc(originalParentId);
    const coParentRef = db.collection('users').doc(coParentId);
    
    // Get current co-parents array from original parent
    const currentOriginalParentCoParents = originalParentData.coParents || [];
    const existingCoParentEntry = currentOriginalParentCoParents.find(cp => cp.userId === coParentId);

    // Get current co-parents array from co-parent
    const currentCoParentCoParents = coParentData.coParents || [];
    const existingOriginalParentEntry = currentCoParentCoParents.find(cp => cp.userId === originalParentId);

    // Update original parent document
    if (existingCoParentEntry) {
      console.log('Removing existing co-parent entry from original parent');
      // Update by removing the old entry and adding the new one
      batch.update(originalParentRef, {
        coParents: admin.firestore.FieldValue.arrayRemove(existingCoParentEntry)
      });
    }
    
    batch.update(originalParentRef, {
      coParents: admin.firestore.FieldValue.arrayUnion(coParentEntry)
    });

    // Update co-parent document
    if (existingOriginalParentEntry) {
      console.log('Removing existing original parent entry from co-parent');
      // Update by removing the old entry and adding the new one
      batch.update(coParentRef, {
        coParents: admin.firestore.FieldValue.arrayRemove(existingOriginalParentEntry)
      });
    }
    
    batch.update(coParentRef, {
      coParents: admin.firestore.FieldValue.arrayUnion(originalParentEntry)
    });

    // Commit the batch
    await batch.commit();

    console.log('Co-parent relationship fixed successfully');
  } catch (error) {
    console.error('Error fixing co-parent relationship:', error);
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
if (args.length !== 3) {
  console.log('Usage: node FixCoParentRelationship.js <originalParentEmail> <coParentEmail> <childId>');
  process.exit(1);
}

const [originalParentEmail, coParentEmail, childId] = args;

// Execute the function
fixCoParentRelationship(originalParentEmail, coParentEmail, childId).then(() => {
  console.log('Script completed');
  process.exit(0);
}).catch(error => {
  console.error('Script failed:', error);
  process.exit(1);
}); 