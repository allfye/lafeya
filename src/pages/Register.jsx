import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { toast } from '@/components/ui/use-toast';
import { getExplicitReturnTo } from '@/lib/authReturnTo';
import { resolvePostLoginRedirect } from '@/lib/roleRouting';
import { useAuth } from '@/lib/AuthContext';
import { signUp, verifySignupOtp, resendSignupOtp, signInWithGoogle } from '@/services/authService';
import GoogleIcon from '@/components/ui/GoogleIcon';

export default function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showOtp, setShowOtp] = useState(false);
    const [otp, setOtp] = useState('');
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
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!email.trim() || !password || !confirm) {
            setError('Semua kolom wajib diisi.'); return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError('Format email tidak valid.'); return;
        }
        if (password.length < 6) {
            setError('Password minimal 6 karakter.'); return;
        }
        if (password !== confirm) {
            setError('Konfirmasi password tidak cocok.'); return;
        }
        setLoading(true);
        try {
            const result = await signUp({ email, password });
            if (result?.session) {
                toast({ title: 'Pendaftaran Berhasil', description: 'Selamat datang di LAFEYA!' });
                const authState = await syncSession(result.session);
                navigate(resolvePostLoginRedirect(authState?.role || 'user', explicitReturnTo), { replace: true });
            } else {
                setShowOtp(true);
            }
        } catch (err) {
            setError(err?.message || 'Pendaftaran gagal. Email mungkin sudah terdaftar.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async () => {
        setError('');
        setLoading(true);
        try {
            const result = await verifySignupOtp({ email, token: otp });
            const authState = await syncSession(result?.session ?? null);
            navigate(resolvePostLoginRedirect(authState?.role || 'user', explicitReturnTo), { replace: true });
        } catch (err) {
            setError(err?.message || 'Kode verifikasi tidak valid.');
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        try {
            await resendSignupOtp(email);
            toast({ title: 'Kode terkirim', description: 'Periksa email Anda untuk kode baru.' });
        } catch (err) {
            setError(err?.message || 'Gagal mengirim ulang kode.');
        }
    };

    const handleGoogle = async () => {
        setError('');
        setLoading(true);
        try {
            await signInWithGoogle(explicitReturnTo || '/');
        } catch (err) {
            const msg = err?.message || 'Gagal mendaftar dengan Google.';
            setError(
                /provider is not enabled/i.test(msg)
                    ? 'Login Google belum diaktifkan di Supabase Dashboard (Authentication → Providers → Google).'
                    : msg
            );
            setLoading(false);
        }
    };

    if (showOtp) {
        return (
            <div className="min-h-screen bg-background flex flex-col justify-center w-full max-w-md mx-auto px-4 sm:px-6 py-10">
                <div className="text-center mb-7 animate-fade-in">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl terracotta-gradient soft-shadow mb-4">
                        <Mail className="w-7 h-7 text-white" strokeWidth={1.5} />
                    </div>
                    <h1 className="font-display text-2xl font-semibold text-foreground">Verifikasi Email</h1>
                    <p className="text-sm text-muted-foreground mt-1.5">Kode verifikasi telah dikirim ke<br /><span className="font-semibold text-foreground">{email}</span></p>
                </div>
                <div className="bg-card rounded-3xl soft-shadow border border-border/40 p-6 sm:p-7 animate-slide-up">
                    {error && <div className="mb-4 p-3.5 rounded-2xl bg-destructive/10 text-destructive text-sm text-center">{error}</div>}
                    <div className="flex justify-center mb-6">
                        <InputOTP maxLength={6} value={otp} onChange={setOtp} autoFocus>
                            <InputOTPGroup>
                                <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} />
                                <InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} />
                            </InputOTPGroup>
                        </InputOTP>
                    </div>
                    <button onClick={handleVerify} disabled={loading || otp.length < 6}
                        className="w-full h-12 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-50">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verifikasi & Masuk'}
                    </button>
                    <p className="text-center text-sm text-muted-foreground mt-4">
                        Tidak menerima kode?{' '}
                        <button onClick={handleResend} className="text-primary font-semibold hover:underline">Kirim Ulang</button>
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background relative overflow-hidden flex flex-col justify-center w-full py-8 px-4 sm:px-6">
            <div className="pointer-events-none absolute -top-20 left-1/4 w-72 h-72 rounded-full bg-accent/10 blur-3xl" />
            <div className="pointer-events-none absolute bottom-10 right-1/4 w-64 h-64 rounded-full bg-primary/8 blur-3xl" />
            <div className="w-full max-w-md mx-auto relative">
                <div className="pt-2 pb-6 text-center animate-fade-in">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl terracotta-gradient soft-shadow mb-4">
                        <Sparkles className="w-7 h-7 text-white" strokeWidth={1.5} />
                    </div>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">Buat Akun Baru</h1>
                    <p className="text-sm text-muted-foreground mt-1.5">Bergabung &amp; rasakan pengalaman salon premium</p>
                </div>

                <div className="pb-4">
                    <div className="bg-card rounded-3xl soft-shadow border border-border/40 p-6 sm:p-7 animate-slide-up">
                        <button onClick={handleGoogle} disabled={loading}
                            className="w-full h-12 rounded-2xl border border-border bg-card flex items-center justify-center gap-2.5 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors disabled:opacity-50">
                            <GoogleIcon className="w-5 h-5" /> Daftar dengan Google
                        </button>
                        <div className="flex items-center gap-3 my-5">
                            <div className="h-px flex-1 bg-border" />
                            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">atau</span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        {error && <div className="mb-4 p-3.5 rounded-2xl bg-destructive/10 text-destructive text-sm text-center">{error}</div>}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="text-xs font-semibold text-foreground mb-1.5 block">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input type="email" autoComplete="email" placeholder="nama@email.com" value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full h-12 pl-10 pr-4 rounded-2xl bg-muted/40 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:bg-card transition-all" />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-foreground mb-1.5 block">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Minimal 6 karakter" value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full h-12 pl-10 pr-11 rounded-2xl bg-muted/40 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:bg-card transition-all" />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-foreground mb-1.5 block">Konfirmasi Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Ulangi password" value={confirm}
                                    onChange={(e) => setConfirm(e.target.value)}
                                    className="w-full h-12 pl-10 pr-4 rounded-2xl bg-muted/40 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:bg-card transition-all" />
                            </div>
                        </div>
                        <button type="submit" disabled={loading}
                            className="w-full h-12 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-60">
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Daftar Sekarang <ArrowRight className="w-4 h-4" /></>}
                        </button>
                    </form>

                    <p className="text-center text-sm text-muted-foreground mt-5">
                        Sudah punya akun?{' '}
                        <Link
                            to={explicitReturnTo ? `/login?returnTo=${encodeURIComponent(explicitReturnTo)}` : '/login'}
                            className="text-primary font-semibold hover:underline"
                        >
                            Masuk
                        </Link>
                    </p>
                </div>
                </div>
            </div>
        </div>
    );
}
