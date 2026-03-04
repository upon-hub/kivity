import { supabase } from '../config/supabase';
import { Message } from '../types/message';
import { logger } from '../utils/logger';

export async function sendMessage(
  senderId: string,
  recipientId: string,
  content: string
): Promise<Message> {
  const conversationId = [senderId, recipientId].sort().join('_');

  const { data, error } = await supabase
    .from('Message')
    .insert({
      conversationId,
      senderId,
      recipientId,
      content,
    })
    .select()
    .single();

  if (error) {
    logger.error('messageService.sendMessage failed', error);
    throw new Error(error.message);
  }

  return data as Message;
}

export async function getMessages(
  conversationId: string,
  limit = 50
): Promise<Message[]> {
  const { data, error } = await supabase
    .from('Message')
    .select('*')
    .eq('conversationId', conversationId)
    .eq('isDeleted', false)
    .order('createdAt', { ascending: true })
    .limit(limit);

  if (error) {
    logger.error('messageService.getMessages failed', error);
    return [];
  }

  return (data ?? []) as Message[];
}

export async function markAsRead(
  conversationId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('Message')
    .update({ readAt: new Date().toISOString() })
    .eq('conversationId', conversationId)
    .eq('recipientId', userId)
    .is('readAt', null);

  if (error) {
    logger.error('messageService.markAsRead failed', error);
    throw new Error(error.message);
  }
}

export function subscribeToMessages(
  conversationId: string,
  callback: (messages: Message[]) => void
): () => void {
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'Message',
        filter: `conversationId=eq.${conversationId}`,
      },
      () => {
        getMessages(conversationId).then(callback);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('Message')
    .select('*', { count: 'exact', head: true })
    .eq('recipientId', userId)
    .is('readAt', null)
    .eq('isDeleted', false);

  if (error) {
    logger.error('messageService.getUnreadCount failed', error);
    return 0;
  }

  return count ?? 0;
}
