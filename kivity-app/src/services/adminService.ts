import { collection, query, where, getDocs, writeBatch, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { UserProfile } from '../types/user'; // Assuming you have a UserProfile type

/**
 * Repairs the co-parenting link between two users identified by their emails.
 * This will:
 * 1. Find both user profiles.
 * 2. Get all children parented by either user.
 * 3. Update each user's coParents array to include the other user and list all combined children as shared.
 * If a co-parent entry already exists, it will be overwritten with the new shared children list.
 */
export const adminRepairCoParentLinksByEmail = async (email1: string, email2: string): Promise<void> => {
  if (!email1 || !email2) {
    throw new Error('Both email addresses are required.');
  }
  if (email1 === email2) {
    throw new Error('Email addresses must be different.');
  }

  console.log(`[AdminRepair] Attempting to repair co-parent link between ${email1} and ${email2}`);

  const usersRef = collection(db, 'users');
  const childProfilesRef = collection(db, 'childProfiles');

  // 1. Find both users
  const user1Query = query(usersRef, where('email', '==', email1));
  const user1Snapshot = await getDocs(user1Query);
  if (user1Snapshot.empty) {
    throw new Error(`User with email ${email1} not found.`);
  }
  const user1Doc = user1Snapshot.docs[0];
  const user1Id = user1Doc.id;
  const user1Data = user1Doc.data() as UserProfile;

  const user2Query = query(usersRef, where('email', '==', email2));
  const user2Snapshot = await getDocs(user2Query);
  if (user2Snapshot.empty) {
    throw new Error(`User with email ${email2} not found.`);
  }
  const user2Doc = user2Snapshot.docs[0];
  const user2Id = user2Doc.id;
  const user2Data = user2Doc.data() as UserProfile;

  console.log(`[AdminRepair] Found users: ${user1Data.email} (ID: ${user1Id}) and ${user2Data.email} (ID: ${user2Id})`);

  // 2. Get children from both users
  const user1ChildrenQuery = query(childProfilesRef, where('parentId', '==', user1Id));
  const user1ChildrenSnapshot = await getDocs(user1ChildrenQuery);
  const user1ChildIds = user1ChildrenSnapshot.docs.map(doc => doc.id);
  console.log(`[AdminRepair] User ${email1} has ${user1ChildIds.length} children:`, user1ChildIds);

  const user2ChildrenQuery = query(childProfilesRef, where('parentId', '==', user2Id));
  const user2ChildrenSnapshot = await getDocs(user2ChildrenQuery);
  const user2ChildIds = user2ChildrenSnapshot.docs.map(doc => doc.id);
  console.log(`[AdminRepair] User ${email2} has ${user2ChildIds.length} children:`, user2ChildIds);

  const allChildIds = [...new Set([...user1ChildIds, ...user2ChildIds])];
  console.log(`[AdminRepair] Combined unique child IDs (${allChildIds.length}):`, allChildIds);

  // 3. Create/Update co-parent entries
  const timestamp = new Date().toISOString();
  const batch = writeBatch(db);

  // Entry for user2 in user1's profile
  const user2EntryForUser1 = {
    userId: user2Id,
    email: user2Data.email,
    name: user2Data.displayName || `${user2Data.firstName || ''} ${user2Data.lastName || ''}`.trim() || 'Co-Parent',
    sharedChildren: allChildIds,
    since: timestamp,
    status: 'accepted' // Assuming direct admin repair means accepted
  };

  // Entry for user1 in user2's profile
  const user1EntryForUser2 = {
    userId: user1Id,
    email: user1Data.email,
    name: user1Data.displayName || `${user1Data.firstName || ''} ${user1Data.lastName || ''}`.trim() || 'Co-Parent',
    sharedChildren: allChildIds,
    since: timestamp,
    status: 'accepted'
  };

  // Update user1's profile
  const user1Ref = doc(db, 'users', user1Id);
  let user1CoParents = Array.isArray(user1Data.coParents) ? [...user1Data.coParents] : [];
  const existingUser2EntryIndex = user1CoParents.findIndex(cp => cp.userId === user2Id);
  if (existingUser2EntryIndex > -1) {
    user1CoParents[existingUser2EntryIndex] = user2EntryForUser1;
  } else {
    user1CoParents.push(user2EntryForUser1);
  }
  batch.update(user1Ref, { coParents: user1CoParents });
  console.log(`[AdminRepair] Prepared update for ${email1}'s coParents array.`);

  // Update user2's profile
  const user2Ref = doc(db, 'users', user2Id);
  let user2CoParents = Array.isArray(user2Data.coParents) ? [...user2Data.coParents] : [];
  const existingUser1EntryIndex = user2CoParents.findIndex(cp => cp.userId === user1Id);
  if (existingUser1EntryIndex > -1) {
    user2CoParents[existingUser1EntryIndex] = user1EntryForUser2;
  } else {
    user2CoParents.push(user1EntryForUser2);
  }
  batch.update(user2Ref, { coParents: user2CoParents });
  console.log(`[AdminRepair] Prepared update for ${email2}'s coParents array.`);

  await batch.commit();
  console.log('[AdminRepair] Batch committed. Co-parent link repair successful.');
}; 