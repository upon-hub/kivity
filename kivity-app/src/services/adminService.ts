import { supabase } from '../config/supabase';
import { UserProfile } from '../types/user';
import { logger } from '../utils/logger';

/**
 * Repairs the co-parenting link between two users identified by their emails.
 * Uses direct Supabase SQL equivalent logic mapping from the original Firestore batch logic.
 */
export const adminRepairCoParentLinksByEmail = async (email1: string, email2: string): Promise<void> => {
  if (!email1 || !email2) {
    throw new Error('Both email addresses are required.');
  }
  if (email1 === email2) {
    throw new Error('Email addresses must be different.');
  }

  const normalizedE1 = email1.toLowerCase().trim();
  const normalizedE2 = email2.toLowerCase().trim();
  console.log(`[AdminRepair] Attempting to repair co-parent link between ${normalizedE1} and ${normalizedE2}`);

  // Fetch Users
  const { data: users, error: usersErr } = await supabase
    .from('User')
    .select('*')
    .in('email', [normalizedE1, normalizedE2]);

  if (usersErr || !users || users.length < 2) {
    throw new Error('Could not find one or both users.');
  }

  const user1 = users.find(u => u.email === normalizedE1);
  const user2 = users.find(u => u.email === normalizedE2);

  if (!user1 || !user2) {
    throw new Error('Could not find both users');
  }

  const { data: profiles, error: childErr } = await supabase
    .from('ChildProfile')
    .select('id, parentId')
    .in('parentId', [user1.id, user2.id]);

  if (childErr) throw childErr;

  const user1ChildIds = profiles.filter(p => p.parentId === user1.id).map(p => p.id);
  const user2ChildIds = profiles.filter(p => p.parentId === user2.id).map(p => p.id);
  const allChildIds = Array.from(new Set([...user1ChildIds, ...user2ChildIds]));

  const timestamp = new Date().toISOString();

  // Prepare CoParent Entries
  const user2EntryFor1 = {
    userId: user2.id,
    email: user2.email,
    name: user2.displayName || `${user2.firstName || ''} ${user2.lastName || ''}`.trim() || 'Co-Parent',
    sharedChildren: allChildIds,
    since: timestamp,
    status: 'accepted'
  };

  const user1EntryFor2 = {
    userId: user1.id,
    email: user1.email,
    name: user1.displayName || `${user1.firstName || ''} ${user1.lastName || ''}`.trim() || 'Co-Parent',
    sharedChildren: allChildIds,
    since: timestamp,
    status: 'accepted'
  };

  // Mutate User 1
  let user1CoParents = (user1.coParents as any[]) || [];
  const idx1 = user1CoParents.findIndex(cp => cp.userId === user2.id);
  if (idx1 > -1) user1CoParents[idx1] = user2EntryFor1;
  else user1CoParents.push(user2EntryFor1);

  // Mutate User 2
  let user2CoParents = (user2.coParents as any[]) || [];
  const idx2 = user2CoParents.findIndex(cp => cp.userId === user1.id);
  if (idx2 > -1) user2CoParents[idx2] = user1EntryFor2;
  else user2CoParents.push(user1EntryFor2);

  // Instead of writeBatch (not easily available via simple Postgrest without an RPC),
  // we do synchronous update promises or let them run in parallel. 
  // For admin tasks where resilience isn't heavily contested, it's fine.

  const [upd1, upd2] = await Promise.all([
    supabase.from('User').update({ coParents: user1CoParents }).eq('id', user1.id),
    supabase.from('User').update({ coParents: user2CoParents }).eq('id', user2.id)
  ]);

  if (upd1.error) throw upd1.error;
  if (upd2.error) throw upd2.error;

  console.log('[AdminRepair] Co-parent link repair successful via Supabase.');
};