export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  content: string;
  readAt: string | null;
  isDeleted: boolean;
  createdAt: string;
}

export interface ConversationSummary {
  conversationId: string;
  otherUserId: string;
  otherUserName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  avatar?: string;
}

export function getConversationId(userIdA: string, userIdB: string): string {
  return [userIdA, userIdB].sort().join('_');
}
