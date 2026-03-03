export interface Child {
  id?: string;
  name: string;
  parentId: string;
  age?: number;
  gender: 'male' | 'female' | 'other';
  school?: string;
  grade?: string;
  interests?: string[];
  notes?: string;
  colorCode: string;
  color?: string;
  photoURL?: string; // Profile picture URL
  createdAt: string;
  updatedAt: string;
}

export interface ChildProfile extends Omit<Child, 'id'> {
  id?: string;
}

export interface CreateChildProfileData extends Omit<Child, 'id'> { }

export interface UpdateChildProfileData extends Partial<Omit<Child, 'id' | 'parentId' | 'createdAt'>> { }

// Helper types for child-related operations
export interface ChildFormData {
  name: string;
  age?: number;
  gender: 'male' | 'female' | 'other';
  school?: string;
  grade?: string;
  interests?: string[];
  notes?: string;
  colorCode: string;
  photoURL?: string; // Profile picture URL
} 