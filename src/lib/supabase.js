import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function isForbiddenSecretKey(key) {
    if (!key) return false;
    if (key.startsWith('sb_secret_')) return true;
    if (key.startsWith('eyJ') && key.split('.').length === 3) {
        try {
            const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
            if (payload?.role === 'service_role') return true;
        } catch {
            return false;
        }
    }
    return false;
}

const hasValidUrl =
    /^https?:\/\/.+/i.test(supabaseUrl) &&
    !supabaseUrl.includes('YOUR_PROJECT_ID');

const hasForbiddenKey = isForbiddenSecretKey(supabaseAnonKey);

const hasValidKey =
    Boolean(supabaseAnonKey) &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_') &&
    !hasForbiddenKey;

export const isSecretKeyDetected = hasForbiddenKey;
export const isSupabaseConfigured = hasValidUrl && hasValidKey;

if (hasForbiddenKey) {
    console.error(
        'KEAMANAN: Secret/service_role key terdeteksi di VITE_SUPABASE_ANON_KEY dan ditolak oleh frontend. Gunakan Publishable Key (sb_publishable_...) atau Anon Key.'
    );
}

export const supabase = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseAnonKey, {
          auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
          },
      })
    : null;

export function requireSupabase() {
    if (hasForbiddenKey) {
        throw new Error(
            'Konfigurasi ditolak: Secret Key (sb_secret_ / service_role) tidak boleh digunakan di frontend. Ganti dengan Publishable Key.'
        );
    }
    if (!supabase) {
        throw new Error(
            'Konfigurasi Supabase belum diisi. Lengkapi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.'
        );
    }
    return supabase;
}
