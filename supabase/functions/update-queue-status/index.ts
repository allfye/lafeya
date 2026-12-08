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

        const booking_id = typeof body.booking_id === 'string' ? body.booking_id.trim() : '';
        const queue_status = typeof body.queue_status === 'string' ? body.queue_status.trim() : '';
        const status = typeof body.status === 'string' && body.status.trim() ? body.status.trim() : null;

        if (!booking_id || !queue_status) {
            return jsonResponse({ error: 'booking_id dan queue_status wajib diisi.' }, 400);
        }

        const { data, error } = await supabase.rpc('update_queue_status', {
            p_booking_id: booking_id,
            p_queue_status: queue_status,
            p_status: status,
        });

        if (error) {
            const msg = error.message || 'Gagal memperbarui status antrean.';
            const statusCode = /hanya admin|akses/i.test(msg)
                ? 403
                : /tidak ditemukan/i.test(msg)
                ? 404
                : 400;
            return jsonResponse({ error: msg }, statusCode);
        }

        return jsonResponse({ booking: data }, 200);
    } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Terjadi kesalahan server.' }, 500);
    }
});
