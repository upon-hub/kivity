import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase Environment Variables. Please check your .env file or Vercel settings.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Implicit flow avoids PKCE code-verifier localStorage dependency.
    // PKCE breaks when the OAuth callback returns on a different origin
    // (e.g. www.kivity.app vs kivity.app) because localStorage is not shared.
    flowType: 'implicit',
    detectSessionInUrl: true,
  },
});
