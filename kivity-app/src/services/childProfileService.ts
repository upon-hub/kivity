import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  getDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ChildProfile, CreateChildProfileData, UpdateChildProfileData } from '../types/child';

const COLLECTION_NAME = 'childProfiles';

export const childProfileService = {
  async createChild(userId: string, data: CreateChildProfileData): Promise<ChildProfile> {
    const now = Date.now();
    const childData = {
      ...data,
      parentId: userId,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(collection(db, COLLECTION_NAME), childData);
    return {
      id: docRef.id,
      ...childData,
    } as ChildProfile;
  },

  async updateChild(childId: string, data: UpdateChildProfileData): Promise<void> {
    const childRef = doc(db, COLLECTION_NAME, childId);
    await updateDoc(childRef, {
      ...data,
      updatedAt: Date.now(),
    });
  },

  async deleteChild(childId: string): Promise<void> {
    const childRef = doc(db, COLLECTION_NAME, childId);
    await deleteDoc(childRef);
  },

  async getChildrenByParent(userId: string): Promise<ChildProfile[]> {
    const childrenQuery = query(
      collection(db, COLLECTION_NAME),
      where('parentId', '==', userId)
    );

    const querySnapshot = await getDocs(childrenQuery);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    } as ChildProfile));
  },

  async getChild(childId: string): Promise<ChildProfile | null> {
    const childRef = doc(db, COLLECTION_NAME, childId);
    const childDoc = await getDoc(childRef);
    
    if (!childDoc.exists()) {
      return null;
    }

    return {
      id: childDoc.id,
      ...childDoc.data(),
    } as ChildProfile;
  },
};

// Wrapper functions for simpler API
export const getChildProfiles = (userId: string): Promise<ChildProfile[]> => {
  return childProfileService.getChildrenByParent(userId);
};

export const getChildProfile = (childId: string): Promise<ChildProfile | null> => {
  return childProfileService.getChild(childId);
};

export const addChildProfile = (
  userId: string,
  data: Omit<ChildProfile, 'id' | 'parentId' | 'createdAt' | 'updatedAt'>
): Promise<ChildProfile> => {
  return childProfileService.createChild(userId, data as CreateChildProfileData);
};

export const updateChildProfile = async (
  userId: string,
  childId: string,
  data: Omit<ChildProfile, 'id' | 'parentId' | 'createdAt' | 'updatedAt'>
): Promise<ChildProfile> => {
  await childProfileService.updateChild(childId, data as UpdateChildProfileData);
  const updatedChild = await childProfileService.getChild(childId);
  if (!updatedChild) {
    throw new Error('Failed to retrieve updated child profile');
  }
  return updatedChild;
};

export const deleteChildProfile = (userId: string, childId: string): Promise<void> => {
  return childProfileService.deleteChild(childId);
}; 