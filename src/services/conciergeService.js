import { requireSupabase } from '@/lib/supabase';

export async function sendConciergeEmail({ name, email, category, subject, message }) {
    const client = requireSupabase();
    const { data, error } = await client.functions.invoke('send-concierge-email', {
        body: {
            name: (name || '').trim(),
            email: (email || '').trim(),
            category: (category || '').trim(),
            subject: (subject || '').trim(),
            message: (message || '').trim(),
        },
    });

    if (error) {
        let parsedMessage = error.message || 'Gagal mengirim pesan Concierge.';
        try {
            if (error.context && typeof error.context.json === 'function') {
                const payload = await error.context.json();
                if (payload?.error) parsedMessage = payload.error;
            }
        } catch {
            // Keep default message if response body is not JSON
        }
        if (/404|not found|failed to send a request/i.test(parsedMessage)) {
            throw new Error(
                'Edge Function "send-concierge-email" belum di-deploy di Supabase atau layanan email admin belum aktif.'
            );
        }
        throw new Error(parsedMessage);
    }

    if (data?.error) {
        throw new Error(data.error);
    }

    return data;
}
