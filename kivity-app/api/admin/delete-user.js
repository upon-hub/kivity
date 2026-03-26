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

  // Prevent self-deletion
  if (userId === caller.id) {
    res.status(403).json({ error: 'Cannot delete your own account' });
    return;
  }

  try {
    // Delete app data first
    const { error: deleteAppError } = await supabase
      .from('User')
      .delete()
      .eq('id', userId);

    if (deleteAppError) {
      console.error('[delete-user] Failed to delete app User record:', deleteAppError.message);
      res.status(500).json({ error: 'Failed to delete user data: ' + deleteAppError.message });
      return;
    }

    // Delete from auth.users
    const { error: deleteAuthError } = await supabase.auth.admin.deleteUser(userId);

    if (deleteAuthError) {
      console.error('[delete-user] Failed to delete auth user:', deleteAuthError.message);
      res.status(500).json({ error: 'User data deleted but auth record removal failed: ' + deleteAuthError.message });
      return;
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error('[delete-user] Unexpected error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to delete user' });
  }
};
