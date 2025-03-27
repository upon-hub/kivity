// FirestoreMock.ts
// This provides a mock implementation of Firebase Firestore
// that works without requiring a real Firebase project

import {
  Firestore,
  DocumentReference,
  DocumentSnapshot,
  QueryDocumentSnapshot,
  QuerySnapshot,
  CollectionReference,
  DocumentData,
  Query
} from 'firebase/firestore';

// Local storage keys for our collections
const CHILDREN_STORAGE_KEY = 'kivity_mock_children';
const ACTIVITIES_STORAGE_KEY = 'kivity_mock_activities';

// Event dispatcher for data changes
type DataChangeListener = () => void;
const listeners: DataChangeListener[] = [];

// Storage helper functions
const getCollection = (collectionName: string): Record<string, any> => {
  try {
    const storedData = localStorage.getItem(getStorageKey(collectionName));
    return storedData ? JSON.parse(storedData) : {};
  } catch (e) {
    console.error(`Error getting collection ${collectionName} from localStorage:`, e);
    return {};
  }
};

const saveCollection = (collectionName: string, data: Record<string, any>): void => {
  try {
    localStorage.setItem(getStorageKey(collectionName), JSON.stringify(data));
    // Notify listeners about data change
    notifyDataChange();
  } catch (e) {
    console.error(`Error saving collection ${collectionName} to localStorage:`, e);
  }
};

const getStorageKey = (collectionName: string): string => {
  switch (collectionName) {
    case 'childProfiles':
      return CHILDREN_STORAGE_KEY;
    case 'activities':
      return ACTIVITIES_STORAGE_KEY;
    default:
      return `kivity_mock_${collectionName}`;
  }
};

const notifyDataChange = (): void => {
  listeners.forEach(listener => listener());
};

const addChangeListener = (listener: DataChangeListener): void => {
  listeners.push(listener);
};

const removeChangeListener = (listener: DataChangeListener): void => {
  const index = listeners.indexOf(listener);
  if (index !== -1) {
    listeners.splice(index, 1);
  }
};

// Generate a random ID
const generateId = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Create a document reference
const createDocRef = (collectionName: string, id: string): DocumentReference<DocumentData> => {
  const docRef: DocumentReference<DocumentData> = {
    id,
    parent: {} as any,
    path: `${collectionName}/${id}`,
    type: 'document',
    firestore: {} as any,
    converter: null,
    withConverter: () => docRef,

    collection: () => {
      throw new Error('Not implemented');
    },

    isEqual: () => false,

    set: async (data: DocumentData) => {
      const collection = getCollection(collectionName);
      collection[id] = { ...data };
      saveCollection(collectionName, collection);
      return Promise.resolve();
    },

    update: async (data: DocumentData) => {
      const collection = getCollection(collectionName);
      collection[id] = { ...collection[id], ...data };
      saveCollection(collectionName, collection);
      return Promise.resolve();
    },

    delete: async () => {
      const collection = getCollection(collectionName);
      delete collection[id];
      saveCollection(collectionName, collection);
      return Promise.resolve();
    },

    get: async () => {
      const collection = getCollection(collectionName);
      const data = collection[id];
      
      // Fix the type predicate
      const exists = () => !!data;
      
      const docSnapshot = {
        id,
        ref: docRef,
        metadata: { hasPendingWrites: false, fromCache: true, isEqual: () => true },
        exists,
        data: () => data || null,
        get: (field: string) => data?.[field] || null
      } as unknown as DocumentSnapshot<DocumentData>;
      
      return Promise.resolve(docSnapshot);
    }
  } as unknown as DocumentReference<DocumentData>;

  return docRef;
};

// Create a collection reference
const createCollectionRef = (collectionName: string): CollectionReference<DocumentData> => {
  const colRef: CollectionReference<DocumentData> = {
    id: collectionName,
    path: collectionName,
    parent: null,
    type: 'collection',
    firestore: {} as any,
    converter: null,
    withConverter: () => colRef as any,

    doc: (docId?: string) => {
      const id = docId || generateId();
      return createDocRef(collectionName, id);
    },

    add: async (data: DocumentData) => {
      try {
        console.log(`Mock add to collection ${collectionName}:`, data);
        const id = generateId();
        const collection = getCollection(collectionName);
        
        // Create a new object with all the data and add the ID
        const docData = { ...data, id };
        collection[id] = docData;
        
        saveCollection(collectionName, collection);
        console.log(`Added document with ID ${id} to collection ${collectionName}`);
        
        const docRef = createDocRef(collectionName, id);
        return Promise.resolve(docRef);
      } catch (error) {
        console.error(`Error in mock add to collection ${collectionName}:`, error);
        throw error;
      }
    },

    get: async () => {
      const collection = getCollection(collectionName);
      const docs: QueryDocumentSnapshot<DocumentData>[] = Object.entries(collection).map(([id, data]) => {
        const docRef = createDocRef(collectionName, id);
        
        // Fix the type predicate
        const exists = () => true;
        
        const docSnapshot = {
          id,
          ref: docRef,
          metadata: { hasPendingWrites: false, fromCache: true, isEqual: () => true },
          exists,
          data: () => data,
          get: (field: string) => data[field] || null
        } as unknown as QueryDocumentSnapshot<DocumentData>;
        
        return docSnapshot;
      });
      
      const querySnapshot: QuerySnapshot<DocumentData> = {
        docs,
        size: docs.length,
        empty: docs.length === 0,
        query: {} as Query<DocumentData>,
        metadata: { hasPendingWrites: false, fromCache: true, isEqual: () => true },
        forEach: (callback) => docs.forEach(callback),
        docChanges: () => []
      } as QuerySnapshot<DocumentData>;
      
      return Promise.resolve(querySnapshot);
    },

    where: () => {
      // In our simple mock, we'll just return the same reference
      // Actual filtering will be done in JS after getting the data
      return colRef as any;
    },

    orderBy: () => {
      // In our simple mock, we'll just return the same reference
      // Actual ordering will be done in JS after getting the data
      return colRef as any;
    },

    limit: () => {
      // In our simple mock, we'll just return the same reference
      return colRef as any;
    }
  } as unknown as CollectionReference<DocumentData>;

  return colRef;
};

// Initialize test data if needed
const initializeTestData = (): void => {
  // Initialize children collection if empty
  const children = getCollection('childProfiles');
  if (Object.keys(children).length === 0) {
    const testChildren = {
      'child1': { 
        id: 'child1', 
        name: 'Emma', 
        parentId: 'user1', 
        age: 7, 
        gender: 'female',
        school: 'Springfield Elementary',
        grade: '2nd',
        interests: ['Swimming', 'Reading'],
        colorCode: '#FF5733',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      'child2': { 
        id: 'child2', 
        name: 'Noah', 
        parentId: 'user1', 
        age: 9, 
        gender: 'male',
        school: 'Springfield Elementary',
        grade: '4th',
        interests: ['Soccer', 'Lego'],
        colorCode: '#3498DB',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    };
    saveCollection('childProfiles', testChildren);
  }

  // Initialize activities collection if empty
  const activities = getCollection('activities');
  if (Object.keys(activities).length === 0) {
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    
    const testActivities = {
      'activity1': { 
        id: 'activity1', 
        title: 'Swimming Lesson', 
        description: 'Weekly swimming class',
        parentId: 'user1', 
        childId: 'child1', 
        date: today,
        startTime: '15:00',
        endTime: '16:00',
        status: 'scheduled',
        colorCode: '#FF5733',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      'activity2': { 
        id: 'activity2', 
        title: 'Soccer Practice', 
        description: 'Team practice at school field',
        parentId: 'user1', 
        childId: 'child2', 
        date: tomorrow,
        startTime: '16:00',
        endTime: '17:30',
        status: 'scheduled',
        colorCode: '#3498DB',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    };
    saveCollection('activities', testActivities);
  }
};

// Define custom interface for our mock Firestore
interface MockFirestore {
  collection: (collectionPath: string) => CollectionReference<DocumentData>;
  doc: (path: string) => DocumentReference<DocumentData>;
  app: any;
  type: "firestore";
  toJSON: () => {};
}

// The mock Firestore instance
export const initMockFirestore = (): MockFirestore => {
  console.log('Initializing mock Firestore');
  
  // Initialize test data when the mock is created
  initializeTestData();
  
  // Create a mock Firestore object
  const mockFirestore: MockFirestore = {
    collection: (collectionPath: string) => {
      console.log(`Mock Firestore: creating collection reference for ${collectionPath}`);
      return createCollectionRef(collectionPath);
    },
    doc: (path: string) => {
      console.log(`Mock Firestore: creating document reference for ${path}`);
      const parts = path.split('/');
      const collectionName = parts[0];
      const docId = parts[1];
      return createDocRef(collectionName, docId);
    },
    // Add other Firestore methods as needed
    app: {} as any,
    type: "firestore",
    toJSON: () => ({}),
  };

  return mockFirestore;
};

// Export helper functions for testing
export const _testing = {
  getCollection,
  saveCollection,
  addChangeListener,
  removeChangeListener
}; 