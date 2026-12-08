import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import AuthLayout from "@/components/ui/AuthLayout";
import { resetPasswordForEmail } from "@/services/authService";
import { toast } from "@/components/ui/use-toast";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        const trimmed = email.trim();
        if (!trimmed) {
            setError("Alamat email wajib diisi.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setError("Format email tidak valid.");
            return;
        }

        setLoading(true);
        try {
            await resetPasswordForEmail(trimmed);
            setSent(true);
            toast({
                title: "Permintaan Reset Terkirim",
                description: "Jika akun terdaftar, tautan reset password akan dikirim ke email Anda.",
            });
        } catch (err) {
            setError(err?.message || "Gagal mengirim link reset password. Silakan coba lagi.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            icon={Mail}
            title="Lupa Password"
            subtitle="Kami akan mengirim link untuk mengatur ulang password akun Anda"
            footer={
                <Link to="/login" className="text-primary font-medium hover:underline">
                    <ArrowLeft className="w-3 h-3 inline mr-1" />Kembali ke halaman masuk
                </Link>
            }
        >
            {sent ? (
                <div className="space-y-4 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto">
                        <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">
                        Jika akun dengan email <span className="font-semibold">{email.trim()}</span> terdaftar, link reset password telah dikirim. Periksa kotak masuk atau folder spam Anda.
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 rounded-2xl font-medium"
                        onClick={() => {
                            setSent(false);
                            setError("");
                        }}
                    >
                        Kirim Ulang / Ganti Email
                    </Button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {error && (
                        <div className="p-3.5 rounded-2xl bg-destructive/10 text-destructive text-sm text-center animate-fade-in">
                            {error}
                        </div>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="email">Alamat Email</Label>
                        <div className="relative">
                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                            <Input
                                id="email"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                placeholder="nama@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 h-12 rounded-2xl bg-muted/40 focus-visible:bg-card"
                                required
                            />
                        </div>
                    </div>
                    <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Mengirim...
                            </>
                        ) : (
                            "Kirim Link Reset Password"
                        )}
                    </Button>
                </form>
            )}
        </AuthLayout>
    );
}
