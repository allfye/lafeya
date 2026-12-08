import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export function createUserSupabaseClient(req: Request) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Konfigurasi runtime Supabase Edge Function belum lengkap.');
    }

    return createClient(supabaseUrl, supabaseAnonKey, {
        global: {
            headers: authHeader ? { Authorization: authHeader } : {},
        },
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
}
