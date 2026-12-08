import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import {
    fetchMyBookings,
    subscribeBookings,
    getAvailableSlots,
    rescheduleBooking,
    cancelBooking,
} from '@/services/bookingService';
import { timeSlots, formatRupiah, formatDateLong } from '@/data/salonData';
import { Image } from '@/components/ui/image';
import { toast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import SalonDatePicker from '@/components/ui/SalonDatePicker';
import ConciergeDialog from '@/components/ui/ConciergeDialog';
import {
    Ticket as TicketIcon,
    MapPin,
    Navigation,
    RefreshCw,
    Headphones,
    Loader2,
    Calendar,
    Clock,
    CheckCircle2,
    QrCode,
    ArrowRight,
    AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const queueSteps = [
    { key: 'waiting', label: 'Menunggu' },
    { key: 'in_progress', label: 'Dipanggil' },
    { key: 'ready', label: 'Check-in' },
    { key: 'completed', label: 'Selesai' },
];

export default function Ticket() {
    const navigate = useNavigate();
    const { user, isAuthenticated, isSupabaseConfigured } = useAuth();
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [rescheduleOpen, setRescheduleOpen] = useState(false);
    const [newDate, setNewDate] = useState(null);
    const [newTime, setNewTime] = useState(null);
    const [slotInfo, setSlotInfo] = useState({ is_closed: false, close_reason: '', unavailable_slots: [] });
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [rescheduleError, setRescheduleError] = useState('');
    const [conciergeOpen, setConciergeOpen] = useState(false);
    const [busy, setBusy] = useState(false);

    const loadTicket = useCallback(async () => {
        if (!isSupabaseConfigured || !isAuthenticated || !user?.id) {
            setBooking(null);
            setError(null);
            setLoading(false);
            return;
        }
        try {
            setError(null);
            const all = await fetchMyBookings(user.id);
            const active = all.find((b) => b.status === 'active' && b.queue_status !== 'completed') || null;
            setBooking(active);
        } catch (e) {
            console.error('Gagal memuat tiket:', e);
            setBooking(null);
            setError(e?.message || 'Gagal memuat tiket antrean dari Supabase.');
        } finally {
            setLoading(false);
        }
    }, [isSupabaseConfigured, isAuthenticated, user?.id]);

    useEffect(() => {
        loadTicket();
        if (!isAuthenticated || !user?.id) return;
        return subscribeBookings(user.id, loadTicket);
    }, [loadTicket, isAuthenticated, user?.id]);

    useEffect(() => {
        if (!rescheduleOpen || !booking?.branch_id || !newDate) {
            setSlotInfo({ is_closed: false, close_reason: '', unavailable_slots: [] });
            return;
        }
        let cancelled = false;
        setLoadingSlots(true);
        getAvailableSlots({
            branchId: booking.branch_id,
            stylistId: booking.stylist_id || null,
            bookingDate: newDate,
        })
            .then((info) => {
                if (!cancelled) {
                    setSlotInfo(info || { is_closed: false, close_reason: '', unavailable_slots: [] });
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setSlotInfo({ is_closed: false, close_reason: '', unavailable_slots: [] });
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingSlots(false);
            });
        return () => {
            cancelled = true;
        };
    }, [rescheduleOpen, booking?.branch_id, booking?.stylist_id, newDate]);

    const handleNavigate = () => {
        if (!booking) return;
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.branch_name + ' ' + booking.branch_address)}`, '_blank');
    };

    const openReschedule = () => {
        setNewDate(booking?.booking_date || null);
        setNewTime(null);
        setRescheduleError('');
        setRescheduleOpen(true);
    };

    const handleRescheduleSubmit = async () => {
        if (!booking || !newDate || !newTime) return;
        setRescheduleError('');
        setBusy(true);
        try {
            const updated = await rescheduleBooking(booking.id, newDate, newTime);
            setBooking(updated);
            setRescheduleOpen(false);
            toast({ title: 'Jadwal Berhasil Diperbarui', description: `Nomor antrean Anda: ${updated.queue_number}.` });
        } catch (err) {
            const msg = err?.message || 'Slot tidak tersedia.';
            setRescheduleError(msg);
            toast({ title: 'Gagal Reschedule', description: msg, variant: 'destructive' });
        } finally {
            setBusy(false);
        }
    };

    const handleCancelBooking = async () => {
        if (!booking || !confirm('Batalkan reservasi aktif ini?')) return;
        setRescheduleError('');
        setBusy(true);
        try {
            await cancelBooking(booking.id);
            toast({ title: 'Reservasi Dibatalkan', description: 'Antrean Anda telah dibatalkan.' });
            setRescheduleOpen(false);
            loadTicket();
        } catch (err) {
            const msg = err?.message || 'Terjadi kesalahan saat membatalkan reservasi.';
            setRescheduleError(msg);
            toast({ title: 'Gagal Membatalkan', description: msg, variant: 'destructive' });
        } finally {
            setBusy(false);
        }
    };

    const handleConcierge = () => {
        setConciergeOpen(true);
    };

    if (loading) {
        return (
            <div className="px-4 sm:px-6 pt-12 flex items-center justify-center" style={{ minHeight: '70vh' }}>
                <Loader2 className="w-7 h-7 animate-spin text-primary" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="px-4 sm:px-6 pt-10 md:pt-2">
                <header className="mb-5 animate-fade-in">
                    <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Tiket Antrean</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Pantau antrean reservasi Anda</p>
                </header>
                <div className="p-5 rounded-3xl bg-destructive/10 border border-destructive/30 text-destructive text-sm text-center max-w-lg">
                    Gagal memuat daftar antrean: {error}
                </div>
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="px-4 sm:px-6 pt-10 md:pt-2">
                <header className="mb-5 animate-fade-in">
                    <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Tiket Antrean</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Pantau antrean reservasi Anda</p>
                </header>
                <div className="bg-card rounded-3xl border border-border/40 soft-shadow flex flex-col items-center justify-center text-center py-16 px-6 animate-fade-in max-w-xl mx-auto mt-6">
                    <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-5">
                        <TicketIcon className="w-9 h-9 text-muted-foreground" strokeWidth={1.5} />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-foreground">Belum Ada Antrean Aktif</h3>
                    <p className="text-sm text-muted-foreground mt-1.5 max-w-xs">
                        {isAuthenticated
                            ? 'Reservasi layanan untuk mendapatkan nomor antrean digital & QR check-in.'
                            : 'Masuk dan buat reservasi untuk mendapatkan nomor antrean digital.'}
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate(isAuthenticated ? '/booking' : '/login?returnTo=/tiket')}
                        className="mt-6 bg-primary text-primary-foreground text-sm font-semibold px-6 py-3 rounded-full hover:bg-primary/90 active:scale-95 transition-all"
                    >
                        {isAuthenticated ? 'Buat Reservasi' : 'Masuk Sekarang'}
                    </button>
                </div>
            </div>
        );
    }

    const currentStepIdx = Math.max(0, queueSteps.findIndex((s) => s.key === booking.queue_status));
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=0&color=2D2322&bgcolor=FFF8F5&data=LAFEYA-CHECKIN-${booking.queue_number}-${booking.id}`;
    const unavailable = slotInfo.unavailable_slots || [];
    const isSameSchedule = newDate === booking.booking_date && newTime === booking.booking_time;

    return (
        <div className="px-4 sm:px-6 pt-10 md:pt-2 pb-4">
            <header className="mb-5 animate-fade-in">
                <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Tiket Antrean</h1>
                <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse-soft" /> Pembaruan langsung
                </p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Queue Banner + Progress + Actions */}
                <div className="lg:col-span-7 space-y-4">
                    {/* Queue number card */}
                    <div className="relative rounded-3xl overflow-hidden animate-fade-in-scale">
                        <div className="absolute inset-0 terracotta-gradient" />
                        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                        <div className="relative p-6 sm:p-8 text-white text-center">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">Nomor Antrean</p>
                            <p className="font-display text-6xl font-bold tracking-tight mt-1 mb-1">{booking.queue_number}</p>
                            <div className="inline-flex items-center gap-4 bg-white/15 backdrop-blur rounded-full px-5 py-2 mt-2">
                                <div className="text-center">
                                    <p className="text-[10px] uppercase tracking-wider text-white/70">Posisi</p>
                                    <p className="font-display text-lg font-semibold">#{booking.queue_position}</p>
                                </div>
                                <div className="w-px h-8 bg-white/25" />
                                <div className="text-center">
                                    <p className="text-[10px] uppercase tracking-wider text-white/70">Estimasi</p>
                                    <p className="font-display text-lg font-semibold">{booking.estimated_wait_minutes} menit</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Progress timeline */}
                    <div className="bg-card rounded-3xl border border-border/40 soft-shadow p-5 animate-slide-up">
                        <p className="text-xs font-semibold text-foreground mb-4">Status Antrean</p>
                        <div className="flex items-center justify-between relative">
                            <div className="absolute top-4 left-[12.5%] right-[12.5%] h-0.5 bg-border -z-0 overflow-hidden">
                                <div
                                    className="h-full bg-primary transition-all duration-500"
                                    style={{ width: `${(currentStepIdx / (queueSteps.length - 1)) * 100}%` }}
                                />
                            </div>
                            {queueSteps.map((s, i) => (
                                <div key={s.key} className="relative z-10 flex flex-col items-center gap-1.5 flex-1 text-center">
                                    <span className={cn('w-8 h-8 rounded-full flex items-center justify-center transition-all',
                                        i <= currentStepIdx ? 'bg-primary text-primary-foreground' : 'bg-card border-2 border-border text-muted-foreground')}>
                                        {i < currentStepIdx ? <CheckCircle2 className="w-4 h-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
                                    </span>
                                    <span className={cn('text-[10px] sm:text-xs font-medium', i <= currentStepIdx ? 'text-foreground' : 'text-muted-foreground')}>{s.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-3 gap-3 animate-slide-up">
                        <button type="button" onClick={handleNavigate} className="flex flex-col items-center gap-2 bg-card border border-border/40 rounded-2xl py-4 hover:border-primary/40 transition-all active:scale-95">
                            <Navigation className="w-5 h-5 text-primary" />
                            <span className="text-xs font-semibold text-foreground">Navigasi</span>
                        </button>
                        <button type="button" onClick={openReschedule} className="flex flex-col items-center gap-2 bg-card border border-border/40 rounded-2xl py-4 hover:border-primary/40 transition-all active:scale-95">
                            <RefreshCw className="w-5 h-5 text-primary" />
                            <span className="text-xs font-semibold text-foreground">Reschedule</span>
                        </button>
                        <button type="button" onClick={handleConcierge} className="flex flex-col items-center gap-2 bg-card border border-border/40 rounded-2xl py-4 hover:border-primary/40 transition-all active:scale-95">
                            <Headphones className="w-5 h-5 text-primary" />
                            <span className="text-xs font-semibold text-foreground">Concierge</span>
                        </button>
                    </div>
                </div>

                {/* Right Column: Details + QR Code */}
                <div className="lg:col-span-5 space-y-4">
                    {/* Details */}
                    <div className="bg-card rounded-3xl border border-border/40 soft-shadow overflow-hidden animate-slide-up">
                        <div className="flex gap-3.5 p-4 border-b border-border/40">
                            <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                                <Image src={booking.service_image} alt={booking.service_name} fittingType="fill" className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary/70">{booking.service_category}</p>
                                <h3 className="font-display text-base font-semibold text-foreground leading-snug">{booking.service_name}</h3>
                                <p className="text-xs text-muted-foreground mt-0.5">dengan {booking.stylist_name}</p>
                            </div>
                        </div>
                        <div className="divide-y divide-border/40">
                            <div className="flex items-center gap-3 px-4 py-3">
                                <Calendar className="w-4 h-4 text-primary shrink-0" />
                                <p className="text-sm text-foreground">{formatDateLong(booking.booking_date)} · {booking.booking_time}</p>
                            </div>
                            <div className="flex items-start gap-3 px-4 py-3">
                                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                <div><p className="text-sm font-medium text-foreground">{booking.branch_name}</p><p className="text-xs text-muted-foreground">{booking.branch_address}</p></div>
                            </div>
                            <div className="flex items-center justify-between px-4 py-3">
                                <span className="text-sm text-muted-foreground">Total</span>
                                <span className="font-display text-base font-semibold text-primary">{formatRupiah(booking.total_price)}</span>
                            </div>
                        </div>
                    </div>

                    {/* QR Code */}
                    <div className="bg-card rounded-3xl border border-border/40 soft-shadow p-6 text-center animate-slide-up">
                        <p className="text-xs font-semibold text-foreground mb-1 flex items-center justify-center gap-1.5"><QrCode className="w-4 h-4" /> QR Check-in</p>
                        <p className="text-[11px] text-muted-foreground mb-4">
                            {booking.queue_status === 'ready'
                                ? 'Anda sudah berhasil melakukan check-in di salon.'
                                : 'Tunjukkan kode ini kepada petugas saat tiba di salon'}
                        </p>
                        <div className="inline-block p-3 bg-background rounded-2xl border border-border/50">
                            <img src={qrUrl} alt="QR Code" width="200" height="200" className="w-44 h-44" />
                        </div>
                        <p className="mt-3 text-[10px] font-mono text-muted-foreground break-all select-all">
                            LAFEYA-CHECKIN-{booking.queue_number}-{booking.id}
                        </p>
                    </div>
                </div>
            </div>

            {/* Reschedule Dialog */}
            <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
                <DialogContent className="w-[calc(100%-1.5rem)] max-w-lg rounded-3xl p-5 sm:p-6">
                    <DialogHeader>
                        <DialogTitle className="font-display text-xl text-foreground">Ubah Jadwal Reservasi</DialogTitle>
                        <p className="text-xs text-muted-foreground">
                            Pilih tanggal dan jam baru yang tersedia untuk reservasi Anda.
                        </p>
                    </DialogHeader>

                    <div className="space-y-4 py-1">
                        {/* Info Cabang, Layanan, Stylist & Jadwal Lama */}
                        <div className="rounded-2xl border border-border/60 bg-background/80 p-3.5 space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Cabang</p>
                                    <p className="font-semibold text-foreground truncate">{booking.branch_name}</p>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Layanan</p>
                                    <p className="font-semibold text-foreground truncate">{booking.service_name}</p>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Stylist</p>
                                    <p className="font-semibold text-foreground truncate">{booking.stylist_name}</p>
                                </div>
                            </div>

                            <div className="pt-2.5 border-t border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                <div>
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">Jadwal Lama</span>
                                    <span className="font-semibold text-foreground">
                                        {formatDateLong(booking.booking_date)} · {booking.booking_time}
                                    </span>
                                </div>
                                {newDate && newTime && (
                                    <div className="sm:text-right">
                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-primary flex sm:justify-end items-center gap-1">
                                            <ArrowRight className="w-3 h-3" /> Jadwal Baru
                                        </span>
                                        <span className="font-semibold text-primary">
                                            {formatDateLong(newDate)} · {newTime}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {rescheduleError && (
                            <div className="flex items-start gap-2 p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{rescheduleError}</span>
                            </div>
                        )}

                        {/* Pilihan Tanggal (lebar 100%, kalender tepat di bawah kolom) */}
                        <div className="space-y-2 w-full">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                                Tanggal Baru
                            </label>
                            <SalonDatePicker
                                value={newDate}
                                onChange={(nextDate) => {
                                    setNewDate(nextDate);
                                    setNewTime(null);
                                    setRescheduleError('');
                                }}
                            />
                        </div>

                        {/* Pilihan Jam */}
                        <div className="space-y-2 w-full">
                            <div className="flex items-center justify-between gap-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                                    Jam Baru
                                </label>
                                {newDate && (
                                    <span className="text-[11px] font-medium text-primary truncate">
                                        {formatDateLong(newDate)}
                                    </span>
                                )}
                            </div>

                            {!newDate ? (
                                <div className="rounded-2xl border border-dashed border-border/70 bg-background/60 p-4 text-center text-xs text-muted-foreground">
                                    Pilih tanggal baru terlebih dahulu.
                                </div>
                            ) : loadingSlots ? (
                                <div className="rounded-2xl border border-border/50 bg-background/60 p-6 flex justify-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                </div>
                            ) : slotInfo.is_closed ? (
                                <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs text-center">
                                    {slotInfo.close_reason || 'Tanggal yang dipilih sedang libur. Silakan pilih tanggal lain.'}
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-border/60 bg-background/60 p-3.5 space-y-2.5">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {timeSlots.map((t) => {
                                            const disabled = unavailable.includes(t);
                                            const selected = newTime === t;
                                            return (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    disabled={disabled}
                                                    onClick={() => {
                                                        setNewTime(t);
                                                        setRescheduleError('');
                                                    }}
                                                    className={cn(
                                                        'h-11 w-full rounded-2xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5',
                                                        selected
                                                            ? 'bg-primary text-primary-foreground border-primary soft-shadow'
                                                            : disabled
                                                            ? 'bg-muted/60 text-muted-foreground/45 border-border/40 line-through cursor-not-allowed'
                                                            : 'bg-card text-foreground border-border/60 hover:border-primary/50 hover:bg-primary/[0.04]'
                                                    )}
                                                >
                                                    <Clock className="w-3.5 h-3.5 opacity-70" />
                                                    <span>{t}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                                        <span>Waktu WIB (Asia/Jakarta)</span>
                                        <div className="flex items-center gap-3">
                                            <span className="inline-flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-primary" /> Dipilih
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <span className="w-2 h-2 rounded-full bg-muted-foreground/35" /> Terisi / Lewat
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2 border-t border-border/40">
                        <button
                            type="button"
                            onClick={handleCancelBooking}
                            disabled={busy}
                            className="h-11 px-4 rounded-full border border-destructive/40 text-destructive text-xs font-semibold hover:bg-destructive/5 transition-colors disabled:opacity-50"
                        >
                            Batalkan Reservasi
                        </button>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => setRescheduleOpen(false)}
                                disabled={busy}
                                className="flex-1 sm:flex-initial h-11 px-5 rounded-full border border-border text-xs font-semibold text-foreground hover:bg-muted/50 transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleRescheduleSubmit}
                                disabled={busy || !newDate || !newTime || isSameSchedule || slotInfo.is_closed}
                                className="flex-1 sm:flex-initial h-11 px-6 rounded-full bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-45 hover:bg-primary/90 flex items-center justify-center gap-2 transition-all"
                            >
                                {busy ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Menyimpan...</span>
                                    </>
                                ) : (
                                    'Simpan Perubahan'
                                )}
                            </button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <ConciergeDialog open={conciergeOpen} onOpenChange={setConciergeOpen} />
        </div>
    );
}
