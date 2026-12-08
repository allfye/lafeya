import { requireSupabase } from '@/lib/supabase';
import { signInWithGoogle, signInWithPassword } from '@/services/authService';

export class MfaError extends Error {
    constructor(message, status, retryAfter) {
        super(message);
        this.status = status;
        this.retryAfter = retryAfter;
    }
    get mustSignInAgain() {
        return this.status === 401;
    }
}

export function mfaSession(challenge) {
    let activeFactorId = challenge?.factorId || null;
    let activeChallengeId = challenge?.challengeId || null;

    return {
        verify: async (code) => {
            const supabase = requireSupabase();
            if (!activeFactorId) throw new MfaError('Faktor MFA belum dipilih.', 400);
            const ch =
                activeChallengeId ||
                (await supabase.auth.mfa.challenge({ factorId: activeFactorId })).data?.id;
            const { data, error } = await supabase.auth.mfa.verify({
                factorId: activeFactorId,
                challengeId: ch,
                code,
            });
            if (error) throw new MfaError(error.message, 400);
            return data;
        },
        sendSignInCode: async () => ({}),
        setupAuthenticator: async () => {
            const supabase = requireSupabase();
            const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
            if (error) throw new MfaError(error.message, 400);
            activeFactorId = data.id;
            return {
                qr_code: data.totp?.qr_code,
                secret: data.totp?.secret,
                uri: data.totp?.uri,
            };
        },
        confirmAuthenticator: async (code) => {
            const supabase = requireSupabase();
            const { data: chData, error: chErr } = await supabase.auth.mfa.challenge({
                factorId: activeFactorId,
            });
            if (chErr) throw new MfaError(chErr.message, 400);
            activeChallengeId = chData.id;
            const { data, error } = await supabase.auth.mfa.verify({
                factorId: activeFactorId,
                challengeId: chData.id,
                code,
            });
            if (error) throw new MfaError(error.message, 400);
            return data;
        },
        status: async () => {
            const supabase = requireSupabase();
            const { data, error } = await supabase.auth.mfa.listFactors();
            if (error) throw new MfaError(error.message, 401);
            const methods = [];
            if (data?.totp?.some((f) => f.status === 'verified')) methods.push('totp');
            return { methods, factors: data?.totp || [] };
        },
        removeMethod: async () => {
            const supabase = requireSupabase();
            const { data } = await supabase.auth.mfa.listFactors();
            const totp = data?.totp?.[0];
            if (totp) {
                const { error } = await supabase.auth.mfa.unenroll({ factorId: totp.id });
                if (error) throw new MfaError(error.message, 400);
            }
            return { ok: true };
        },
    };
}

export async function signInToManageMfa(email, password) {
    const data = await signInWithPassword(email, password);
    const supabase = requireSupabase();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = factors?.totp?.find((f) => f.status === 'verified');
    if (verifiedTotp) {
        return {
            next_step: 'verify',
            mfa_methods: ['totp'],
            factorId: verifiedTotp.id,
            user: data.user,
        };
    }
    return { next_step: 'enroll', mfa_methods: ['totp'], user: data.user };
}

export async function resumeMfa() {
    return null;
}

export async function loadSignInOptions() {
    return {
        name: 'LAFEYA',
        auth_config: {
            enable_username_password: true,
            enable_google_login: true,
        },
    };
}

export async function signInWithProvider(provider, returnTo = '/') {
    if (provider === 'google') {
        return signInWithGoogle(returnTo);
    }
    throw new Error(`Provider ${provider} belum didukung.`);
}

export function finishSignIn(_accessToken, returnTo = '/') {
    window.location.href = returnTo;
}
