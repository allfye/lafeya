import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createUserSupabaseClient } from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    if (req.method !== 'POST') {
        return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
    }

    try {
        const supabase = createUserSupabaseClient(req);
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return jsonResponse({ error: 'Autentikasi diperlukan.' }, 401);
        }

        let body: Record<string, unknown>;
        try {
            body = await req.json();
        } catch {
            return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
        }

        const action = typeof body.action === 'string' ? body.action.trim() : '';
        const booking_id = typeof body.booking_id === 'string' ? body.booking_id.trim() : '';
        const new_date = typeof body.new_date === 'string' ? body.new_date.trim() : '';
        const new_time = typeof body.new_time === 'string' ? body.new_time.trim() : '';

        if (!booking_id || !action) {
            return jsonResponse({ error: 'action dan booking_id wajib diisi.' }, 400);
        }

        const rpcErrorStatus = (msg = '') =>
            /tidak memiliki akses|hanya admin|petugas salon/i.test(msg)
                ? 403
                : /tidak ditemukan/i.test(msg)
                ? 404
                : /sudah terisi/i.test(msg)
                ? 409
                : 400;

        if (action === 'cancel') {
            const { data, error } = await supabase.rpc('cancel_my_booking', {
                p_booking_id: booking_id,
            });
            if (error) return jsonResponse({ error: error.message }, rpcErrorStatus(error.message));
            return jsonResponse({ booking: data }, 200);
        }

        if (action === 'reschedule') {
            if (!new_date || !new_time) {
                return jsonResponse({ error: 'new_date dan new_time wajib diisi.' }, 400);
            }
            const { data, error } = await supabase.rpc('reschedule_my_booking', {
                p_booking_id: booking_id,
                p_new_date: new_date,
                p_new_time: new_time,
            });
            if (error) return jsonResponse({ error: error.message }, rpcErrorStatus(error.message));
            return jsonResponse({ booking: data }, 200);
        }

        return jsonResponse({ error: 'Aksi tidak dikenal.' }, 400);
    } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Terjadi kesalahan server.' }, 500);
    }
});
