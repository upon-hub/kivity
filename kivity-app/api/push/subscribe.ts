import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return res.status(500).json({ error: 'Server configuration missing' });
  }

  const { userId, endpoint, keys } = req.body;

  if (!userId || !endpoint || !keys?.p256dh || !keys?.auth) {
    return res.status(400).json({ error: 'Missing required fields: userId, endpoint, keys.p256dh, keys.auth' });
  }

  // Validate the caller's JWT matches the userId
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (token) {
    const supabaseAnon = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: authError } = await supabaseAnon.auth.getUser(token);
    if (authError || !user || user.id !== userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  try {
    const { error } = await supabaseAdmin
      .from('push_subscriptions')
      .upsert(
        {
          user_id: userId,
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' }
      );

    if (error) throw error;

    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('[push/subscribe] Error saving subscription:', error);
    return res.status(500).json({ error: 'Failed to save subscription' });
  }
}
