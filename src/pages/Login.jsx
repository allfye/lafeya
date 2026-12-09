import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Headphones, Loader2, Sparkles } from 'lucide-react';
import { getExplicitReturnTo } from '@/lib/authReturnTo';
import { resolvePostLoginRedirect } from '@/lib/roleRouting';
import { useAuth } from '@/lib/AuthContext';
import { signInWithPassword, signInWithGoogle } from '@/services/authService';
import GoogleIcon from '@/components/ui/GoogleIcon';
import ConciergeDialog from '@/components/ui/ConciergeDialog';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [conciergeOpen, setConciergeOpen] = useState(false);
    const navigate = useNavigate();
    const { user, isAuthenticated, isLoadingAuth, syncSession } = useAuth();
    const explicitReturnTo = getExplicitReturnTo();

    useEffect(() => {
        if (!isLoadingAuth && isAuthenticated) {
            navigate(resolvePostLoginRedirect(user?.role || 'user', explicitReturnTo), { replace: true });
        }
    }, [isLoadingAuth, isAuthenticated, user?.role, navigate, explicitReturnTo]);

    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        if (searchParams.get('reset') === 'success') {
            setNotice('Password berhasil diperbarui. Silakan masuk menggunakan password baru Anda.');
            const cleanUrl = explicitReturnTo
                ? `/login?returnTo=${encodeURIComponent(explicitReturnTo)}`
                : '/login';
            window.history.replaceState(null, '', cleanUrl);
            return;
        }
        const oauthError =
            searchParams.get('error_description') ||
            hashParams.get('error_description') ||
            searchParams.get('error') ||
            hashParams.get('error');
        if (oauthError) {
            const decoded = oauthError.replace(/\+/g, ' ');
            setError(
                /provider is not enabled/i.test(decoded)
                    ? 'Login Google belum diaktifkan di Supabase Dashboard (Authentication → Providers → Google).'
                    : decoded
            );
            const cleanUrl = explicitReturnTo
                ? `/login?returnTo=${encodeURIComponent(explicitReturnTo)}`
                : '/login';
            window.history.replaceState(null, '', cleanUrl);
        }
    }, [explicitReturnTo]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!email.trim() || !password) {
            setError('Email dan password wajib diisi.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError('Format email tidak valid.');
            return;
        }
        setLoading(true);
        try {
            const data = await signInWithPassword(email, password);
            const authState = await syncSession(data?.session ?? null);
            navigate(resolvePostLoginRedirect(authState?.role || 'user', explicitReturnTo), { replace: true });
        } catch (err) {
            setError(err?.message || 'Email atau password salah. Silakan coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogle = async () => {
        setError('');
        setLoading(true);
        try {
            await signInWithGoogle(explicitReturnTo || '/');
        } catch (err) {
            const msg = err?.message || 'Gagal masuk dengan Google.';
            setError(
                /provider is not enabled/i.test(msg)
                    ? 'Login Google belum diaktifkan di Supabase Dashboard (Authentication → Providers → Google).'
                    : msg
            );
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background relative overflow-hidden flex flex-col justify-center w-full py-8 px-4 sm:px-6">
            <div className="pointer-events-none absolute -top-20 right-1/4 w-72 h-72 rounded-full bg-primary/8 blur-3xl" />
            <div className="pointer-events-none absolute bottom-10 left-1/4 w-64 h-64 rounded-full bg-accent/10 blur-3xl" />
            <div className="w-full max-w-md mx-auto relative">
                {/* Brand header */}
                <div className="pt-2 pb-7 text-center animate-fade-in">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl terracotta-gradient soft-shadow mb-4">
                        <Sparkles className="w-7 h-7 text-white" strokeWidth={1.5} />
                    </div>
                    <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground">LAFEYA</h1>
                    <div className="flex items-center justify-center gap-2 mt-2">
                        <span className="h-px w-8 bg-accent/50" />
                        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">Salon Reservation</p>
                        <span className="h-px w-8 bg-accent/50" />
                    </div>
                </div>

                {/* Form card */}
                <div className="pb-4">
                    <div className="bg-card rounded-3xl soft-shadow border border-border/40 p-6 sm:p-7 animate-slide-up">
                    <h2 className="font-display text-2xl font-semibold text-foreground text-center">Selamat Datang Kembali</h2>
                    <p className="text-sm text-muted-foreground mt-1 text-center">Masuk untuk mereservasi perawatan Anda</p>

                    <button
                        onClick={handleGoogle}
                        disabled={loading}
                        className="w-full h-12 mt-6 rounded-2xl border border-border bg-card flex items-center justify-center gap-2.5 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors disabled:opacity-50"
                    >
                        <GoogleIcon className="w-5 h-5" />
                        Masuk dengan Google
                    </button>

                    <div className="flex items-center gap-3 my-5">
                        <div className="h-px flex-1 bg-border" />
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">atau</span>
                        <div className="h-px flex-1 bg-border" />
                    </div>

                    {notice && (
                        <div className="mb-4 p-3.5 rounded-2xl bg-primary/10 text-primary text-sm text-center animate-fade-in">
                            {notice}
                        </div>
                    )}

                    {error && (
                        <div className="mb-4 p-3.5 rounded-2xl bg-destructive/10 text-destructive text-sm text-center animate-fade-in">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="text-xs font-semibold text-foreground mb-1.5 block">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type="email"
                                    autoComplete="email"
                                    placeholder="nama@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full h-12 pl-10 pr-4 rounded-2xl bg-muted/40 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:bg-card transition-all"
                                />
                            </div>
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-semibold text-foreground">Password</label>
                                <Link to="/forgot-password" className="text-xs text-primary font-medium hover:underline">Lupa Password?</Link>
                            </div>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full h-12 pl-10 pr-11 rounded-2xl bg-muted/40 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:bg-card transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    aria-label="Tampilkan password"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full h-12 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-60"
                        >
                            {loading ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Memproses...</>
                            ) : (
                                <>Masuk <ArrowRight className="w-4 h-4" /></>
                            )}
                        </button>
                    </form>

                    <div className="flex items-center justify-center mt-5 text-xs">
                        <Link
                            to={explicitReturnTo ? `/register?returnTo=${encodeURIComponent(explicitReturnTo)}` : '/register'}
                            className="text-muted-foreground font-medium hover:text-primary"
                        >
                            Belum punya akun? <span className="text-primary font-semibold">Daftar Sekarang</span>
                        </Link>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setConciergeOpen(true)}
                    className="w-full mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                    <Headphones className="w-4 h-4" />
                    Butuh bantuan? Hubungi Concierge kami
                </button>
                </div>
            </div>
            <ConciergeDialog open={conciergeOpen} onOpenChange={setConciergeOpen} />
        </div>
    );
}
