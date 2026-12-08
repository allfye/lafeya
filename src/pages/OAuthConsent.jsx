import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthLayout from "@/components/ui/AuthLayout";

// Halaman ini sebelumnya digunakan oleh integrasi MCP OAuth di platform Base44.
// Diarsipkan agar tidak ada lagi panggilan endpoint /api/apps Base44.
export default function OAuthConsent() {
    return (
        <AuthLayout
            icon={ShieldCheck}
            title="Otorisasi Tidak Aktif"
            subtitle="Aplikasi LAFEYA kini berjalan mandiri dengan Supabase"
        >
            <p className="text-sm text-muted-foreground text-center mb-6">
                Halaman persetujuan MCP OAuth bawaan Base44 sudah dinonaktifkan setelah migrasi ke Supabase.
            </p>
            <Button asChild className="w-full h-11">
                <Link to="/">Kembali ke Beranda</Link>
            </Button>
        </AuthLayout>
    );
}
