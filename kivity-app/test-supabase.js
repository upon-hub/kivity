const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://uobniiezkrclqauxfdra.supabase.co';
const supabaseAnonKey = 'sb_publishable_nALx1mgGzkCBmDc-G32m5w_pLELVzR5';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
    console.log('Fetching tables...');

    const { data: acts3, error: err3 } = await supabase.from('activities').select('*').limit(1);
    console.log('activities lowercase:', acts3, err3);
}

test();
