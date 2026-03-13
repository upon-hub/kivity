export interface CoParentInvitation {
  id?: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  recipientEmail: string;
  recipientId?: string;
  childId: string;
  childName: string;
  status: 'pending' | 'accepted' | 'rejected' | 'removed' | 'expired';
  createdAt: string;
  updatedAt: string;
}

export interface CoParentInvitationFormData {
  recipientEmail: string;
  childId: string;
}

export interface CoParentChild {
  id: string;
  name: string;
  parentId: string;
  coParentId?: string;
  coParentEmail?: string;
}

// 通用的共同父母条目类型定义
export interface CoParentEntry {
  userId: string;
  email: string;
  name: string;
  sharedChildren: string[];
  since: string;
}

// 共同父母类型别名，保持与旧代码兼容
export type CoParent = CoParentEntry; 