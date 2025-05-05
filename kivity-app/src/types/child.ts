export interface Child {
  id?: string;
  name: string;
  age?: number;
  gender?: string;
  grade?: string;
  school?: string;
  interests?: string[];
  notes?: string;
  colorCode: string;
  color: string;
  parentId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChildProfile extends Omit<Child, 'id'> {
  id?: string;
}

export type CreateChildProfileData = Omit<Child, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateChildProfileData = Partial<CreateChildProfileData>; 