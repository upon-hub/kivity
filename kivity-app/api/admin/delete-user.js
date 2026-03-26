const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    res.status(500).json({ error: 'Supabase credentials not configured' });
    return;
  }

  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: 'Missing authorization token' });
    return;
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verify caller JWT
  const { data: { user: caller }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !caller) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  // Verify caller is ADMIN in app User table
  const { data: callerProfile, error: profileError } = await supabase
    .from('User')
    .select('role')
    .eq('id', caller.id)
    .single();

  if (profileError || callerProfile?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Forbidden: admin access required' });
    return;
  }

  const { userId } = req.body || {};

  if (!userId || typeof userId !== 'string' || userId.trim() === '') {
    res.status(400).json({ error: 'userId is required' });
    return;
  }

  if (userId === caller.id) {
    res.status(403).json({ error: 'Cannot delete your own account' });
    return;
  }

  try {
    // Step 1: Get child IDs for this user
    const { data: children, error: childFetchError } = await supabase
      .from('ChildProfile')
      .select('id')
      .eq('parentId', userId);

    if (childFetchError) {
      console.error('[delete-user] Failed to fetch child profiles:', childFetchError.message);
      res.status(500).json({ error: 'Failed to fetch child profiles: ' + childFetchError.message });
      return;
    }

    const childIds = (children || []).map(c => c.id);

    // Step 2: Delete Activities linked to those children
    if (childIds.length > 0) {
      const { error: activityError } = await supabase
        .from('Activity')
        .delete()
        .in('childId', childIds);

      if (activityError) {
        console.error('[delete-user] Failed to delete child activities:', activityError.message);
        res.status(500).json({ error: 'Failed to delete child activities: ' + activityError.message });
        return;
      }
    }

    // Step 3: Delete ChildProfile records
    const { error: childDeleteError } = await supabase
      .from('ChildProfile')
      .delete()
      .eq('parentId', userId);

    if (childDeleteError) {
      console.error('[delete-user] Failed to delete child profiles:', childDeleteError.message);
      res.status(500).json({ error: 'Failed to delete child profiles: ' + childDeleteError.message });
      return;
    }

    // Step 4: Delete Referral records (as referrer or referred)
    const { error: referralError } = await supabase
      .from('Referral')
      .delete()
      .or(`referrerId.eq.${userId},referredId.eq.${userId}`);

    if (referralError) {
      console.error('[delete-user] Failed to delete referral records:', referralError.message);
      // Non-fatal — log and continue
    }

    // Step 5: Delete Payment records
    const { error: paymentError } = await supabase
      .from('Payment')
      .delete()
      .eq('userId', userId);

    if (paymentError) {
      console.error('[delete-user] Failed to delete payment records:', paymentError.message);
      // Non-fatal — log and continue
    }

    // Step 6: Delete app User record
    const { error: userDeleteError } = await supabase
      .from('User')
      .delete()
      .eq('id', userId);

    if (userDeleteError) {
      console.error('[delete-user] Failed to delete User record:', userDeleteError.message);
      res.status(500).json({ error: 'Failed to delete user record: ' + userDeleteError.message });
      return;
    }

    // Step 7: Delete from auth.users
    const { error: authDeleteError } = await supabase.auth.admin.deleteUser(userId);

    if (authDeleteError) {
      console.error('[delete-user] Failed to delete auth user:', authDeleteError.message);
      res.status(500).json({ error: 'User data deleted but auth record removal failed: ' + authDeleteError.message });
      return;
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error('[delete-user] Unexpected error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to delete user' });
  }
};
