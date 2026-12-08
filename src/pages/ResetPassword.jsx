import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Loader2, AlertTriangle, Eye, EyeOff } from "lucide-react";
import AuthLayout from "@/components/ui/AuthLayout";
import { supabase } from "@/lib/supabase";
import { updatePassword, signOut } from "@/services/authService";
import { toast } from "@/components/ui/use-toast";

export default function ResetPassword() {
    const navigate = useNavigate();
    const [checking, setChecking] = useState(true);
    const [hasSession, setHasSession] = useState(false);
    const [linkError, setLinkError] = useState("");

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!supabase) {
            setChecking(false);
            return;
        }

        let mounted = true;
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const urlError =
            searchParams.get("error_description") ||
            hashParams.get("error_description") ||
            searchParams.get("error") ||
            hashParams.get("error");

        if (urlError) {
            setLinkError(urlError.replace(/\+/g, " "));
            setHasSession(false);
            setChecking(false);
            return () => {
                mounted = false;
            };
        }

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;
            if (event === "PASSWORD_RECOVERY" || Boolean(session)) {
                setHasSession(true);
                setChecking(false);
            }
        });

        (async () => {
            try {
                const code = searchParams.get("code");
                const tokenHash = searchParams.get("token_hash");
                const type = searchParams.get("type");

                if (code) {
                    const { data, error: exchErr } = await supabase.auth.exchangeCodeForSession(code);
                    if (exchErr) throw exchErr;
                    if (mounted && data?.session) {
                        setHasSession(true);
                        setChecking(false);
                        return;
                    }
                } else if (tokenHash && type === "recovery") {
                    const { data, error: otpErr } = await supabase.auth.verifyOtp({
                        token_hash: tokenHash,
                        type: "recovery",
                    });
                    if (otpErr) throw otpErr;
                    if (mounted && data?.session) {
                        setHasSession(true);
                        setChecking(false);
                        return;
                    }
                }

                const { data } = await supabase.auth.getSession();
                if (mounted) {
                    setHasSession(Boolean(data?.session));
                    setChecking(false);
                }
            } catch (err) {
                if (mounted) {
                    setLinkError(err?.message || "Tautan reset password tidak valid atau telah kedaluwarsa.");
                    setHasSession(false);
                    setChecking(false);
                }
            }
        })();

        return () => {
            mounted = false;
            subscription?.unsubscribe();
        };
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        if (newPassword.length < 6) {
            setError("Password minimal 6 karakter.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setError("Konfirmasi password tidak cocok.");
            return;
        }
        setLoading(true);
        try {
            await updatePassword(newPassword);
            await signOut();
            toast({
                title: "Password Diperbarui",
                description: "Password baru Anda telah aktif. Silakan masuk dengan password baru.",
            });
            navigate("/login?reset=success", { replace: true });
        } catch (err) {
            setError(err?.message || "Gagal mengatur ulang password.");
        } finally {
            setLoading(false);
        }
    };

    if (checking) {
        return (
            <AuthLayout icon={Lock} title="Memverifikasi Tautan">
                <div className="flex flex-col items-center justify-center py-6 gap-3">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <p className="text-xs text-muted-foreground">Memvalidasi sesi reset password...</p>
                </div>
            </AuthLayout>
        );
    }

    if (!hasSession) {
        return (
            <AuthLayout
                icon={AlertTriangle}
                title="Tautan Tidak Valid"
                subtitle="Tautan reset password ini hilang atau telah kedaluwarsa"
                footer={
                    <Link to="/forgot-password" className="text-primary font-medium hover:underline">
                        Minta link reset password baru
                    </Link>
                }
            >
                <p className="text-sm text-foreground text-center leading-relaxed">
                    {linkError || "Tautan yang Anda gunakan tampaknya tidak lengkap atau sudah kedaluwarsa. Silakan minta email reset password baru."}
                </p>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            icon={Lock}
            title="Buat Password Baru"
            subtitle="Masukkan dan konfirmasi password baru akun Anda"
        >
            {error && (
                <div className="mb-4 p-3.5 rounded-2xl bg-destructive/10 text-destructive text-sm text-center">
                    {error}
                </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="password">Password Baru</Label>
                    <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                        <Input
                            id="password"
                            type={showNewPassword ? "text" : "password"}
                            autoComplete="new-password"
                            autoFocus
                            placeholder="Minimal 6 karakter"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="pl-10 pr-11 h-12 rounded-2xl bg-muted/40 focus-visible:bg-card"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label="Tampilkan atau sembunyikan password baru"
                        >
                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="confirm">Konfirmasi Password Baru</Label>
                    <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                        <Input
                            id="confirm"
                            type={showConfirmPassword ? "text" : "password"}
                            autoComplete="new-password"
                            placeholder="Ulangi password baru"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="pl-10 pr-11 h-12 rounded-2xl bg-muted/40 focus-visible:bg-card"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label="Tampilkan atau sembunyikan konfirmasi password"
                        >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
                <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
                    {loading ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Menyimpan...
                        </>
                    ) : (
                        "Simpan Password Baru"
                    )}
                </Button>
            </form>
        </AuthLayout>
    );
}
