import { supabase } from '../config/supabase';
import { UserProfile } from '../types/user';

export interface AdminUserData {
    id: string;
    email: string;
    displayName?: string;
    firstName?: string;
    lastName?: string;
    role?: 'USER' | 'ADMIN';
    isPremium?: boolean;
    createdAt?: string;
    lastLoginAt?: string;
}

export interface AdminChildData {
    id: string;
    name: string;
    age?: number;
    parentId: string;
    parentEmail: string;
    createdAt: string;
}

export interface AdminPaymentData {
    id: string;
    userId: string;
    userEmail?: string;
    userDisplayName?: string;
    email: string;
    amount: number;
    currency: string;
    stripeCheckoutSessionId?: string;
    stripeSubscriptionId?: string;
    stripeCustomerId?: string;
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
    const { data, error } = await supabase
        .from('User')
        .select('id, email, displayName, firstName, lastName, role, isPremium, createdAt, lastLoginAt')
        .order('createdAt', { ascending: false });

    if (error) throw error;
    return (data || []) as AdminUserData[];
};

export const setUserRole = async (userId: string, role: 'USER' | 'ADMIN'): Promise<void> => {
    const { error } = await supabase
        .from('User')
        .update({ role })
        .eq('id', userId);

    if (error) throw error;
};

export const setUserPremium = async (userId: string, isPremium: boolean): Promise<void> => {
    const update: Record<string, unknown> = { isPremium };
    if (isPremium) {
        update.tier = 'family_plus';
    } else {
        update.tier = 'free';
    }

    const { error } = await supabase
        .from('User')
        .update(update)
        .eq('id', userId);

    if (error) throw error;
};

export const setUserTier = async (userId: string, tier: 'free' | 'family' | 'family_plus'): Promise<void> => {
    const update: Record<string, unknown> = { tier };
    // Keep isPremium in sync for backward compatibility
    if (tier === 'family_plus') {
        update.isPremium = true;
    } else {
        update.isPremium = false;
    }

    const { error } = await supabase
        .from('User')
        .update(update)
        .eq('id', userId);

    if (error) throw error;
};

export const getAllPayments = async (): Promise<AdminPaymentData[]> => {
    const { data, error } = await supabase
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
        stripeCheckoutSessionId: p.stripeCheckoutSessionId || p.stripeSessionId || '',
        stripeSubscriptionId: p.stripeSubscriptionId,
        stripeCustomerId: p.stripeCustomerId,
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
        supabase.from('User').select('id', { count: 'exact', head: true }),
        supabase.from('User').select('id', { count: 'exact', head: true }).eq('isPremium', true),
        supabase.from('Payment').select('amount').eq('status', 'completed'),
        supabase.from('User').select('id', { count: 'exact', head: true }).gte('createdAt', thisMonthStart.toISOString()),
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

export const getSystemSetting = async (key: string): Promise<string | null> => {
    const { data, error } = await supabase
        .from('SystemSetting')
        .select('value')
        .eq('key', key)
        .maybeSingle();

    if (error) throw error;
    return data?.value ?? null;
};

export const setSystemSetting = async (key: string, value: string, description?: string): Promise<void> => {
    const { error } = await supabase
        .from('SystemSetting')
        .upsert({ key, value, ...(description ? { description } : {}) }, { onConflict: 'key' });

    if (error) throw error;
};

export const getFeatureFlags = async (): Promise<Record<string, boolean>> => {
    const cached = sessionStorage.getItem('kivity_feature_flags');
    if (cached) {
        try {
            return JSON.parse(cached) as Record<string, boolean>;
        } catch {
            sessionStorage.removeItem('kivity_feature_flags');
        }
    }

    const { data, error } = await supabase
        .from('SystemSetting')
        .select('key, value')
        .like('key', 'feature.%');

    if (error) throw error;

    const flags: Record<string, boolean> = {};
    for (const row of data || []) {
        const shortKey = row.key.replace(/^feature\./, '');
        flags[shortKey] = row.value === 'true';
    }

    sessionStorage.setItem('kivity_feature_flags', JSON.stringify(flags));
    return flags;
};

export const setFeatureFlag = async (key: string, enabled: boolean): Promise<void> => {
    await setSystemSetting(`feature.${key}`, String(enabled));
    sessionStorage.removeItem('kivity_feature_flags');
};

export const getAllChildren = async (): Promise<AdminChildData[]> => {
    const { data: children, error } = await supabase
        .from('ChildProfile')
        .select('id, name, age, parentId, createdAt')
        .order('createdAt', { ascending: false });

    if (error) throw new Error('Failed to load children: ' + error.message);

    const parentIds = [...new Set((children || []).map(c => c.parentId).filter(Boolean))];
    let parentEmailMap: Record<string, string> = {};

    if (parentIds.length > 0) {
        const { data: parents } = await supabase
            .from('User')
            .select('id, email')
            .in('id', parentIds);
        (parents || []).forEach(p => { parentEmailMap[p.id] = p.email; });
    }

    return (children || []).map(c => ({
        id: c.id,
        name: c.name,
        age: c.age,
        parentId: c.parentId,
        parentEmail: parentEmailMap[c.parentId] || c.parentId,
        createdAt: c.createdAt,
    }));
};

export const adminDeleteChildProfile = async (childId: string): Promise<void> => {
    const { error: activityError } = await supabase
        .from('Activity')
        .delete()
        .eq('childId', childId);

    if (activityError) throw new Error('Failed to delete child activities: ' + activityError.message);

    const { error: childError } = await supabase
        .from('ChildProfile')
        .delete()
        .eq('id', childId);

    if (childError) throw new Error('Failed to delete child profile: ' + childError.message);
};

export const deleteUser = async (userId: string): Promise<void> => {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session?.access_token) {
        throw new Error('Not authenticated');
    }

    const response = await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ userId }),
    });

    if (!response.ok) {
        const data: { error?: string } = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(data.error || `Delete failed: ${response.status}`);
    }
};

/**
 * Repairs the co-parenting link between two users identified by their emails.
 * Uses direct Supabase SQL equivalent logic mapping from the original batch logic.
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
