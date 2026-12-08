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

        const branch_id = typeof body.branch_id === 'string' ? body.branch_id.trim() : '';
        const service_id = typeof body.service_id === 'string' ? body.service_id.trim() : '';
        const stylist_id = typeof body.stylist_id === 'string' ? body.stylist_id.trim() : '';
        const booking_date = typeof body.booking_date === 'string' ? body.booking_date.trim() : '';
        const booking_time = typeof body.booking_time === 'string' ? body.booking_time.trim() : '';
        const notes = typeof body.notes === 'string' ? body.notes : '';

        if (!branch_id || !service_id || !stylist_id || !booking_date || !booking_time) {
            return jsonResponse({ error: 'branch_id, service_id, stylist_id, booking_date, dan booking_time wajib diisi.' }, 400);
        }

        const { data, error } = await supabase.rpc('create_booking_atomic', {
            p_branch_id: branch_id,
            p_service_id: service_id,
            p_stylist_id: stylist_id,
            p_booking_date: booking_date,
            p_booking_time: booking_time,
            p_notes: notes,
        });

        if (error) {
            const msg = error.message || 'Gagal membuat reservasi.';
            const statusCode = /sudah terisi/i.test(msg)
                ? 409
                : /tidak ditemukan/i.test(msg)
                ? 404
                : 400;
            return jsonResponse({ error: msg }, statusCode);
        }

        return jsonResponse({ booking: data }, 201);
    } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Terjadi kesalahan server.' }, 500);
    }
});
