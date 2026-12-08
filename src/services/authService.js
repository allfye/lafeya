import { requireSupabase } from '@/lib/supabase';
import { safeReturnTo } from '@/lib/authReturnTo';

function formatAuthError(error, fallback = 'Terjadi kesalahan autentikasi.') {
    const raw = error?.message || '';
    if (!raw) return new Error(fallback);
    if (/invalid login credentials/i.test(raw)) {
        return new Error('Email atau password salah. Silakan periksa kembali.');
    }
    if (/email not confirmed/i.test(raw)) {
        return new Error('Email belum terverifikasi. Silakan periksa kotak masuk email Anda.');
    }
    if (/user already registered/i.test(raw)) {
        return new Error('Email sudah terdaftar. Silakan masuk atau gunakan email lain.');
    }
    if (/rate limit|too many requests|over_email_send_rate_limit/i.test(raw)) {
        return new Error('Terlalu banyak permintaan. Mohon tunggu beberapa saat lalu coba lagi.');
    }
    return error instanceof Error ? error : new Error(raw);
}

export async function signInWithPassword(email, password) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
    });
    if (error) throw formatAuthError(error, 'Gagal masuk.');
    return data;
}

export async function signUp({ email, password, fullName }) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
            emailRedirectTo: `${window.location.origin}/login`,
            data: fullName ? { full_name: fullName.trim() } : undefined,
        },
    });
    if (error) throw error;
    return data;
}

export async function verifySignupOtp({ email, token }) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: 'signup',
    });
    if (error) throw error;
    return data;
}

export async function resendSignupOtp(email) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
            emailRedirectTo: `${window.location.origin}/login`,
        },
    });
    if (error) throw error;
    return data;
}

export async function signInWithGoogle(returnTo = '/') {
    const supabase = requireSupabase();
    const raw = returnTo || safeReturnTo();
    const safePath = raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\') ? raw : '/';
    const redirectTo = `${window.location.origin}/auth/callback?returnTo=${encodeURIComponent(safePath)}`;
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo,
            queryParams: {
                prompt: 'select_account',
            },
        },
    });
    if (error) throw error;
    return data;
}

export async function resetPasswordForEmail(email) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw formatAuthError(error, 'Gagal mengirim link reset password.');
    return data;
}

export async function updatePassword(newPassword) {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
    });
    if (error) throw formatAuthError(error, 'Gagal memperbarui password.');
    return data;
}

export async function getProfile(userId) {
    const supabase = requireSupabase();
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
    if (error) throw error;
    return data;
}

export async function updateProfile(userId, updates) {
    const supabase = requireSupabase();
    const payload = {};
    if (updates.full_name !== undefined) payload.full_name = updates.full_name;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url;
    if (updates.notification_prefs !== undefined) {
        payload.notification_prefs = updates.notification_prefs;
    }

    const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select()
        .single();
    if (error) throw error;
    return data;
}

export async function uploadAvatar(userId, file) {
    const supabase = requireSupabase();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true,
        });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
    return data.publicUrl;
}

export async function signOut() {
    const supabase = requireSupabase();
    try {
        const { error } = await supabase.auth.signOut();
        if (error) {
            await supabase.auth.signOut({ scope: 'local' });
        }
    } catch {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    }
}
