export interface Child {
  id: string;
  name: string;
  parentId: string; // Used to associate child with parent/user
  age?: number;
  gender?: string;
  school?: string;
  grade?: string;
  interests?: string[];
  notes?: string;
  colorCode: string;
  color: string; // Color for UI elements
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CreateChildProfileData = Omit<Child, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateChildProfileData = Partial<CreateChildProfileData>; 