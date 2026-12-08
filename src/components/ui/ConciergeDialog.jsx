import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { sendConciergeEmail } from '@/services/conciergeService';
import { logAndFormatError } from '@/lib/errorUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { toast, dismissErrorToasts } from '@/components/ui/use-toast';
import { Headphones, Loader2, Send, AlertCircle, CheckCircle2 } from 'lucide-react';

const issueCategories = [
    'Reservasi & Jadwal',
    'Check-in & Antrean',
    'Layanan & Stylist',
    'Akun & Login',
    'Saran & Masukan',
    'Lainnya',
];

export default function ConciergeDialog({ open, onOpenChange }) {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [category, setCategory] = useState(issueCategories[0]);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setName((prev) => prev || user?.full_name || '');
            setEmail((prev) => prev || user?.email || '');
            setError('');
            setSent(false);
        }
    }, [open, user?.full_name, user?.email]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!name.trim() || !email.trim() || !category || !subject.trim() || !message.trim()) {
            setError('Semua kolom wajib diisi.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setError('Format email tidak valid.');
            return;
        }
        if (message.trim().length < 5) {
            setError('Pesan minimal 5 karakter.');
            return;
        }

        setSending(true);
        try {
            await sendConciergeEmail({ name, email, category, subject, message });
            dismissErrorToasts();
            setSent(true);
            setSubject('');
            setMessage('');
            toast({
                key: 'concierge-sent',
                title: 'Pesan Terkirim ke Admin LAFEYA',
                description: 'Tim Concierge akan membalas melalui email Anda.',
            });
        } catch (err) {
            const msg = logAndFormatError('Concierge', err, 'Gagal mengirim pesan Concierge.');
            setError(msg);
            toast({
                key: 'concierge-error',
                title: 'Gagal Mengirim Pesan',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setSending(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg rounded-3xl">
                <DialogHeader>
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                            <Headphones className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                            <DialogTitle className="font-display text-xl text-foreground">Bantuan Concierge</DialogTitle>
                            <p className="text-xs text-muted-foreground mt-0.5">Kirim pesan langsung ke tim admin LAFEYA via email</p>
                        </div>
                    </div>
                </DialogHeader>

                {sent ? (
                    <div className="py-6 text-center space-y-3">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary">
                            <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h3 className="font-display text-lg font-semibold text-foreground">Pesan Anda Sudah Terkirim</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            Terima kasih, tim admin LAFEYA telah menerima pesan Anda dan akan menghubungi kembali ke <span className="font-semibold text-foreground">{email}</span>.
                        </p>
                        <div className="flex gap-2.5 pt-3">
                            <Button
                                type="button"
                                variant="outline"
                                className="flex-1 rounded-full"
                                onClick={() => setSent(false)}
                            >
                                Kirim Pesan Lain
                            </Button>
                            <Button
                                type="button"
                                className="flex-1 rounded-full"
                                onClick={() => onOpenChange(false)}
                            >
                                Tutup
                            </Button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3.5 pt-1" noValidate>
                        {error && (
                            <div className="flex items-start gap-2 p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label className="text-xs font-semibold">Nama Pelanggan *</Label>
                                <Input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Nama lengkap Anda"
                                    className="mt-1.5"
                                    required
                                />
                            </div>
                            <div>
                                <Label className="text-xs font-semibold">Email Pelanggan *</Label>
                                <Input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="nama@email.com"
                                    className="mt-1.5"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <Label className="text-xs font-semibold">Kategori Masalah *</Label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full h-11 mt-1.5 px-4 rounded-2xl bg-background border border-border/60 text-sm text-foreground focus:outline-none focus:border-primary"
                            >
                                {issueCategories.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <Label className="text-xs font-semibold">Subjek *</Label>
                            <Input
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                placeholder="Ringkasan kendala atau pertanyaan Anda"
                                className="mt-1.5"
                                required
                            />
                        </div>

                        <div>
                            <Label className="text-xs font-semibold">Pesan *</Label>
                            <textarea
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Tuliskan detail kebutuhan atau kendala Anda..."
                                rows={4}
                                className="w-full mt-1.5 px-4 py-2.5 rounded-2xl bg-background border border-border/60 text-sm resize-none focus:outline-none focus:border-primary"
                                required
                            />
                        </div>

                        <DialogFooter className="flex-row gap-2.5 pt-2 border-t border-border/40">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={sending}
                                className="flex-1 rounded-full"
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={sending}
                                className="flex-1 rounded-full"
                            >
                                {sending ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Mengirim...</span>
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4" />
                                        <span>Kirim</span>
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
