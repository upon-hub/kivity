export interface ChildProfile {
  id: string;
  name: string;
  color: string;
  age?: number;
  school?: string;
  grade?: string;
  notes?: string;
  parentId: string;
  createdAt: number;
  updatedAt: number;
}

export interface CreateChildProfileData {
  name: string;
  color: string;
  age?: number;
  school?: string;
  grade?: string;
  notes?: string;
}

export interface UpdateChildProfileData {
  name?: string;
  color?: string;
  age?: number;
  school?: string;
  grade?: string;
  notes?: string;
} 