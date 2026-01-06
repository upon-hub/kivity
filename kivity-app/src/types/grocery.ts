export interface GroceryItem {
  id?: string;
  name: string;
  quantity?: string;
  category: 'produce' | 'dairy' | 'meat' | 'bakery' | 'frozen' | 'pantry' | 'beverages' | 'other';
  isPurchased: boolean;
  purchasedBy?: string;
  purchasedAt?: string;
  notes?: string;
  parentId: string;
  listId: string; // Reference to grocery list
  createdAt: string;
  updatedAt: string;
}

export interface GroceryList {
  id?: string;
  name: string;
  description?: string;
  parentId: string;
  sharedWith?: string[]; // Co-parent IDs
  items: GroceryItem[];
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface CreateGroceryListData extends Omit<GroceryList, 'id' | 'parentId' | 'createdAt' | 'updatedAt' | 'items'> {
  items?: Omit<GroceryItem, 'id' | 'parentId' | 'listId' | 'createdAt' | 'updatedAt'>[];
}

export interface UpdateGroceryListData extends Partial<Omit<GroceryList, 'id' | 'parentId' | 'createdAt' | 'items'>> {}

export interface CreateGroceryItemData extends Omit<GroceryItem, 'id' | 'parentId' | 'listId' | 'createdAt' | 'updatedAt' | 'isPurchased'> {
  isPurchased?: boolean;
}
