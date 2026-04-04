import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase Environment Variables. Please check your .env file or Vercel settings.');
}

// Use Supabase JS v2 defaults: PKCE flow + detectSessionInUrl: true.
// Do NOT override flowType — implicit flow causes Supabase auth server to return
// ?code= (PKCE-style) while the client expects #access_token=, so the callback
// is never processed and onAuthStateChange never fires SIGNED_IN.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
