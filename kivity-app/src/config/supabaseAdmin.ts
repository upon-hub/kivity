import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const serviceKey = process.env.REACT_APP_SUPABASE_SERVICE_KEY;
const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
    throw new Error('Missing REACT_APP_SUPABASE_URL environment variable.');
}

if (!serviceKey) {
    // eslint-disable-next-line no-console
    console.warn(
        '[supabaseAdmin] REACT_APP_SUPABASE_SERVICE_KEY is not set. ' +
        'Admin queries will use the anon key and may fail due to RLS policies. ' +
        'Set this env var in Vercel for production admin functionality.'
    );
}

/** True when the service role key is configured — admin queries will bypass RLS. */
export const hasServiceKey = Boolean(serviceKey);

// Service role key bypasses Row Level Security on all tables.
// SECURITY: This key is intentionally only used in admin pages gated by AdminRoute (role === ADMIN).
// It is still bundled client-side — acceptable for an internal-only admin tool, but do NOT
// expose admin pages publicly or expand usage of this client outside src/services/adminService.ts.
export const supabaseAdmin: SupabaseClient = createClient(
    supabaseUrl,
    serviceKey || anonKey || '',
    {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    }
);
