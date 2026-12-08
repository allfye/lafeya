import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createUserSupabaseClient } from '../_shared/supabase.ts';

function isValidEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(text: string) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    if (req.method !== 'POST') {
        return jsonResponse({ error: 'Metode HTTP tidak diizinkan.' }, 405);
    }

    try {
        const adminEmail = (Deno.env.get('CONCIERGE_ADMIN_EMAIL') ?? '').trim();
        const resendApiKey = (Deno.env.get('RESEND_API_KEY') ?? '').trim();
        const fromEmail = (Deno.env.get('CONCIERGE_FROM_EMAIL') ?? 'LAFEYA Concierge <onboarding@resend.dev>').trim();

        if (!adminEmail || !resendApiKey) {
            return jsonResponse(
                {
                    error: 'Layanan email Concierge belum dikonfigurasi di Supabase Edge Functions Secrets (CONCIERGE_ADMIN_EMAIL dan RESEND_API_KEY).',
                    code: 'CONCIERGE_CONFIG_MISSING',
                },
                503
            );
        }

        let body: Record<string, unknown>;
        try {
            body = await req.json();
        } catch {
            return jsonResponse({ error: 'Body JSON tidak valid.' }, 400);
        }

        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim() : '';
        const category = typeof body.category === 'string' ? body.category.trim() : '';
        const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
        const message = typeof body.message === 'string' ? body.message.trim() : '';

        if (!name || !email || !category || !subject || !message) {
            return jsonResponse({ error: 'Semua kolom formulir Concierge wajib diisi.' }, 400);
        }

        if (!isValidEmail(email)) {
            return jsonResponse({ error: 'Format email pelanggan tidak valid.' }, 400);
        }

        if (message.length < 5 || message.length > 4000) {
            return jsonResponse({ error: 'Panjang pesan harus antara 5 hingga 4000 karakter.' }, 400);
        }

        const supabase = createUserSupabaseClient(req);
        let userId: string | null = null;
        try {
            const { data } = await supabase.auth.getUser();
            userId = data?.user?.id ?? null;
        } catch {
            userId = null;
        }

        const htmlBody = `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2D2322; max-width: 600px;">
                <h2 style="color: #A65D57; margin-bottom: 12px;">Pesan Bantuan Concierge LAFEYA</h2>
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
                    <tr><td style="padding: 6px 0; font-weight: bold; width: 140px;">Nama Pelanggan</td><td>${escapeHtml(name)}</td></tr>
                    <tr><td style="padding: 6px 0; font-weight: bold;">Email Pelanggan</td><td>${escapeHtml(email)}</td></tr>
                    <tr><td style="padding: 6px 0; font-weight: bold;">Kategori</td><td>${escapeHtml(category)}</td></tr>
                    <tr><td style="padding: 6px 0; font-weight: bold;">Subjek</td><td>${escapeHtml(subject)}</td></tr>
                </table>
                <div style="background: #FFF8F5; border: 1px solid #EBDCD7; border-radius: 12px; padding: 16px;">
                    <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(message)}</p>
                </div>
            </div>
        `;

        const emailResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${resendApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: fromEmail,
                to: [adminEmail],
                reply_to: email,
                subject: `[LAFEYA Concierge · ${category}] ${subject}`,
                html: htmlBody,
            }),
        });

        const emailResult = await emailResponse.json().catch(() => ({}));
        if (!emailResponse.ok) {
            const errMsg = emailResult?.message || emailResult?.error || 'Gagal mengirim email melalui penyedia email.';
            if (userId) {
                await supabase
                    .from('concierge_messages')
                    .insert({
                        user_id: userId,
                        customer_name: name,
                        customer_email: email,
                        category,
                        subject,
                        message,
                        delivery_status: 'failed',
                        error_detail: String(errMsg),
                    })
                    .catch(() => {});
            }
            return jsonResponse({ error: errMsg }, 502);
        }

        if (userId) {
            await supabase
                .from('concierge_messages')
                .insert({
                    user_id: userId,
                    customer_name: name,
                    customer_email: email,
                    category,
                    subject,
                    message,
                    delivery_status: 'sent',
                })
                .catch(() => {});
        }

        return jsonResponse({ ok: true, id: emailResult?.id || null }, 200);
    } catch (err) {
        return jsonResponse({ error: err instanceof Error ? err.message : 'Terjadi kesalahan server.' }, 500);
    }
});
