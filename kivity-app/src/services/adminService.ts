import { supabase } from '../config/supabase';
import { supabaseAdmin } from '../config/supabaseAdmin';
import { UserProfile } from '../types/user';

export interface AdminUserData {
    id: string;
    email: string;
    displayName?: string;
    firstName?: string;
    lastName?: string;
    role?: 'USER' | 'ADMIN';
    isPremium?: boolean;
    premiumUpgradeDate?: string | null;
    createdAt?: string;
    lastLoginAt?: string;
}

export interface AdminPaymentData {
    id: string;
    userId: string;
    userEmail?: string;
    userDisplayName?: string;
    email: string;
    amount: number;
    currency: string;
    paypalOrderId: string;
    paypalPaymentId?: string;
    status: 'pending' | 'completed' | 'failed' | 'cancelled';
    description?: string;
    createdAt: string;
    completedAt?: string | null;
}

export interface DashboardStats {
    totalUsers: number;
    premiumUsers: number;
    totalRevenue: number;
    newUsersThisMonth: number;
    systemHealth: string;
}

export const getAllUsers = async (): Promise<AdminUserData[]> => {
    const { data, error } = await supabaseAdmin
        .from('User')
        .select('id, email, displayName, firstName, lastName, role, isPremium, premiumUpgradeDate, createdAt, lastLoginAt')
        .order('createdAt', { ascending: false });

    if (error) throw error;
    return (data || []) as AdminUserData[];
};

export const setUserRole = async (userId: string, role: 'USER' | 'ADMIN'): Promise<void> => {
    const { error } = await supabaseAdmin
        .from('User')
        .update({ role })
        .eq('id', userId);

    if (error) throw error;
};

export const setUserPremium = async (userId: string, isPremium: boolean): Promise<void> => {
    const updates: Record<string, unknown> = { isPremium };
    if (isPremium) {
        updates.premiumUpgradeDate = new Date().toISOString();
    } else {
        updates.premiumUpgradeDate = null;
    }

    const { error } = await supabaseAdmin
        .from('User')
        .update(updates)
        .eq('id', userId);

    if (error) throw error;
};

export const getAllPayments = async (): Promise<AdminPaymentData[]> => {
    const { data, error } = await supabaseAdmin
        .from('Payment')
        .select('*, User(email, displayName)')
        .order('createdAt', { ascending: false });

    if (error) throw error;

    return (data || []).map((p: any) => ({
        id: p.id,
        userId: p.userId,
        userEmail: p.User?.email,
        userDisplayName: p.User?.displayName,
        email: p.email || p.User?.email || '',
        amount: p.amount,
        currency: p.currency || 'NZD',
        paypalOrderId: p.paypalOrderId || '',
        paypalPaymentId: p.paypalPaymentId,
        status: p.status,
        description: p.description,
        createdAt: p.createdAt,
        completedAt: p.completedAt || null,
    }));
};

export const getDashboardStats = async (): Promise<DashboardStats> => {
    const thisMonthStart = new Date();
    thisMonthStart.setDate(1);
    thisMonthStart.setHours(0, 0, 0, 0);

    const [
        { count: totalUsers, error: totalErr },
        { count: premiumUsers, error: premiumErr },
        { data: revenueData, error: revenueErr },
        { count: newUsers, error: newUsersErr },
    ] = await Promise.all([
        supabaseAdmin.from('User').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('User').select('id', { count: 'exact', head: true }).eq('isPremium', true),
        supabaseAdmin.from('Payment').select('amount').eq('status', 'completed'),
        supabaseAdmin.from('User').select('id', { count: 'exact', head: true }).gte('createdAt', thisMonthStart.toISOString()),
    ]);

    if (totalErr) throw totalErr;
    if (premiumErr) throw premiumErr;
    if (revenueErr) throw revenueErr;
    if (newUsersErr) throw newUsersErr;

    const totalRevenue = (revenueData || []).reduce(
        (sum: number, p: { amount: number }) => sum + (p.amount || 0),
        0
    );

    return {
        totalUsers: totalUsers || 0,
        premiumUsers: premiumUsers || 0,
        totalRevenue,
        newUsersThisMonth: newUsers || 0,
        systemHealth: 'Healthy',
    };
};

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

    const user2EntryFor1 = {
        userId: user2.id,
        email: user2.email,
        name: user2.displayName || `${user2.firstName || ''} ${user2.lastName || ''}`.trim() || 'Co-Parent',
        sharedChildren: allChildIds,
        since: timestamp,
        status: 'accepted',
    };

    const user1EntryFor2 = {
        userId: user1.id,
        email: user1.email,
        name: user1.displayName || `${user1.firstName || ''} ${user1.lastName || ''}`.trim() || 'Co-Parent',
        sharedChildren: allChildIds,
        since: timestamp,
        status: 'accepted',
    };

    let user1CoParents = (user1.coParents as any[]) || [];
    const idx1 = user1CoParents.findIndex(cp => cp.userId === user2.id);
    if (idx1 > -1) user1CoParents[idx1] = user2EntryFor1;
    else user1CoParents.push(user2EntryFor1);

    let user2CoParents = (user2.coParents as any[]) || [];
    const idx2 = user2CoParents.findIndex(cp => cp.userId === user1.id);
    if (idx2 > -1) user2CoParents[idx2] = user1EntryFor2;
    else user2CoParents.push(user1EntryFor2);

    const [upd1, upd2] = await Promise.all([
        supabase.from('User').update({ coParents: user1CoParents }).eq('id', user1.id),
        supabase.from('User').update({ coParents: user2CoParents }).eq('id', user2.id),
    ]);

    if (upd1.error) throw upd1.error;
    if (upd2.error) throw upd2.error;
};
