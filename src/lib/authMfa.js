import { signInWithGoogle, signInWithPassword } from '@/services/authService';

export async function loginWithMfa(email, password) {
    return signInWithPassword(email, password);
}

export async function continueMfa(_result, returnTo = '/') {
    window.location.assign(returnTo);
}

export function loginWithSocial(provider, returnTo = '/') {
    if (provider === 'google') {
        return signInWithGoogle(returnTo);
    }
    throw new Error(`Provider ${provider} belum dikonfigurasi.`);
}

export function loginWithGoogle(returnTo = '/') {
    return loginWithSocial('google', returnTo);
}
