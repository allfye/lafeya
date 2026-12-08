import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createUserSupabaseClient } from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    if (req.method !== 'GET' && req.method !== 'POST') {
        return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
    }

    try {
        const supabase = createUserSupabaseClient(req);
        let branch_id = '';
        let stylist_id: string | null = null;
        let booking_date = '';

        if (req.method === 'GET') {
            const url = new URL(req.url);
            branch_id = (url.searchParams.get('branch_id') ?? '').trim();
            const rawStylist = (url.searchParams.get('stylist_id') ?? '').trim();
            stylist_id = rawStylist || null;
            booking_date = (url.searchParams.get('booking_date') ?? '').trim();
        } else {
            let body: Record<string, unknown>;
            try {
                body = await req.json();
            } catch {
                return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
            }
            branch_id = typeof body.branch_id === 'string' ? body.branch_id.trim() : '';
            stylist_id =
                typeof body.stylist_id === 'string' && body.stylist_id.trim()
                    ? body.stylist_id.trim()
                    : null;
            booking_date = typeof body.booking_date === 'string' ? body.booking_date.trim() : '';
        }

        if (!branch_id || !booking_date) {
            return jsonResponse({ error: 'branch_id dan booking_date wajib diisi.' }, 400);
        }

        const { data, error } = await supabase.rpc('get_available_slots', {
            p_branch_id: branch_id,
            p_stylist_id: stylist_id,
            p_booking_date: booking_date,
        });

        if (error) {
            return jsonResponse({ error: error.message }, 400);
        }

        return jsonResponse(data, 200);
    } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Terjadi kesalahan server.' }, 500);
    }
});
