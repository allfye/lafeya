import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { getExplicitReturnTo } from '@/lib/authReturnTo';
import { resolvePostLoginRedirect } from '@/lib/roleRouting';

export default function AuthCallback() {
    const navigate = useNavigate();
    const { checkUserAuth } = useAuth();

    useEffect(() => {
        let active = true;
        const explicitReturnTo = getExplicitReturnTo();
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

        const oauthError =
            searchParams.get('error_description') ||
            hashParams.get('error_description') ||
            searchParams.get('error') ||
            hashParams.get('error');

        const goLoginWithError = (message) => {
            if (!active) return;
            const params = new URLSearchParams();
            if (message) params.set('error_description', message);
            if (explicitReturnTo && explicitReturnTo !== '/') params.set('returnTo', explicitReturnTo);
            const qs = params.toString();
            navigate(`/login${qs ? `?${qs}` : ''}`, { replace: true });
        };

        if (oauthError) {
            goLoginWithError(oauthError.replace(/\+/g, ' '));
            return () => {
                active = false;
            };
        }

        if (!supabase) {
            goLoginWithError('Konfigurasi Supabase belum tersedia.');
            return () => {
                active = false;
            };
        }

        (async () => {
            try {
                const authCode = searchParams.get('code');
                if (authCode) {
                    const { data: exchData, error: exchError } = await supabase.auth.exchangeCodeForSession(authCode);
                    if (exchError) {
                        goLoginWithError(exchError.message);
                        return;
                    }
                    if (exchData?.session) {
                        const authState = await checkUserAuth();
                        if (active) {
                            navigate(resolvePostLoginRedirect(authState?.role || 'user', explicitReturnTo), { replace: true });
                        }
                        return;
                    }
                }

                const { data, error } = await supabase.auth.getSession();
                if (error) {
                    goLoginWithError(error.message);
                    return;
                }
                if (data?.session) {
                    const authState = await checkUserAuth();
                    if (active) {
                        navigate(resolvePostLoginRedirect(authState?.role || 'user', explicitReturnTo), { replace: true });
                    }
                    return;
                }
                goLoginWithError('Sesi login tidak ditemukan. Silakan coba masuk kembali.');
            } catch (err) {
                goLoginWithError(err?.message || 'Gagal menyelesaikan login Google.');
            }
        })();

        return () => {
            active = false;
        };
    }, [navigate, checkUserAuth]);

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center max-w-md mx-auto">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl terracotta-gradient soft-shadow mb-5">
                <Sparkles className="w-7 h-7 text-white" strokeWidth={1.5} />
            </div>
            <Loader2 className="w-6 h-6 animate-spin text-primary mb-3" />
            <h1 className="font-display text-xl font-semibold text-foreground">Menyelesaikan Login</h1>
            <p className="text-sm text-muted-foreground mt-1">Mohon tunggu sebentar, kami sedang memverifikasi akun Anda...</p>
        </div>
    );
}
