import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || '';
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
    console.log('Testing Activity...');
    const { data: acts, error: err1 } = await supabase.from('Activity').select('*').limit(1);
    console.log('Activity uppercase:', acts, err1);

    console.log('Testing activity...');
    const { data: acts2, error: err2 } = await supabase.from('activity').select('*').limit(1);
    console.log('activity lowercase:', acts2, err2);
}

test();
