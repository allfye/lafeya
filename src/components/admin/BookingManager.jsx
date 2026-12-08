import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { isStaffOrAdminRole } from '@/lib/roleRouting';
import { logAndFormatError } from '@/lib/errorUtils';
import {
    fetchAllBookings,
    updateQueueStatus,
    checkInBooking,
    completeTreatment,
    cancelBooking,
    subscribeBookings,
} from '@/services/bookingService';
import { formatDateLong, formatRupiah } from '@/data/salonData';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast, dismissErrorToasts } from '@/components/ui/use-toast';
import {
    Loader2,
    Clock,
    CheckCircle2,
    XCircle,
    Play,
    UserCheck,
    Search,
    X,
    QrCode,
    Sparkles,
    Calendar,
    MapPin,
    User,
    Scissors,
    AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const queueSteps = [
    { key: 'waiting', label: 'Menunggu' },
    { key: 'in_progress', label: 'Dipanggil' },
    { key: 'ready', label: 'Check-in' },
    { key: 'completed', label: 'Selesai' },
];

function formatTimeStamp(ts) {
    if (!ts) return '';
    try {
        return new Date(ts).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    } catch {
        return '';
    }
}

export default function BookingManager() {
    const { user } = useAuth();
    const canManageBookings = isStaffOrAdminRole(user?.role);

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [filterStatus, setFilterStatus] = useState('active');
    const [searchQuery, setSearchQuery] = useState('');
    const [busyId, setBusyId] = useState(null);

    // QR Check-in state
    const [qrOpen, setQrOpen] = useState(false);
    const [qrInput, setQrInput] = useState('');
    const [qrBusy, setQrBusy] = useState(false);
    const [qrError, setQrError] = useState('');

    // Check-in result summary modal
    const [checkedInSummary, setCheckedInSummary] = useState(null);

    // Complete Treatment confirmation modal
    const [confirmCompleteBooking, setConfirmCompleteBooking] = useState(null);

    const load = useCallback(async () => {
        try {
            setLoadError('');
            const data = await fetchAllBookings({ status: filterStatus });
            setBookings(data);
            dismissErrorToasts();
        } catch (err) {
            const msg = logAndFormatError('AdminBookingsLoad', err, 'Gagal memuat antrean reservasi.');
            setLoadError(msg);
            setBookings([]);
            toast({
                key: 'admin-bookings-error',
                title: 'Gagal Memuat Antrean',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    }, [filterStatus]);

    useEffect(() => {
        setLoading(true);
        load();
        return subscribeBookings(null, load);
    }, [load]);

    const handleQueueChange = async (booking, nextQueueStatus) => {
        if (!canManageBookings) return;
        setBusyId(booking.id);
        try {
            await updateQueueStatus(booking.id, nextQueueStatus);
            dismissErrorToasts();
            toast({
                key: `queue-updated-${booking.id}`,
                title: `Antrean ${booking.queue_number} diperbarui`,
            });
            load();
        } catch (err) {
            const msg = logAndFormatError('QueueUpdate', err, 'Gagal mengubah status antrean.');
            toast({
                key: `queue-error-${booking.id}`,
                title: 'Gagal Mengubah Status',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setBusyId(null);
        }
    };

    const handleCheckIn = async (booking) => {
        if (!canManageBookings) return;
        if (booking.status === 'cancelled') {
            toast({ key: 'checkin-invalid', title: 'Tidak Dapat Check-in', description: 'Reservasi sudah dibatalkan.', variant: 'destructive' });
            return;
        }
        if (booking.queue_status === 'ready') {
            toast({ key: 'checkin-already', title: 'Sudah Check-in', description: `Antrean ${booking.queue_number} sudah melakukan check-in.`, variant: 'destructive' });
            return;
        }
        if (booking.status === 'completed' || booking.queue_status === 'completed') {
            toast({ key: 'checkin-done', title: 'Sudah Selesai', description: 'Treatment untuk reservasi ini sudah selesai.', variant: 'destructive' });
            return;
        }

        setBusyId(booking.id);
        try {
            const updated = await checkInBooking({ bookingId: booking.id });
            dismissErrorToasts();
            const summary = {
                ...booking,
                ...updated,
                customer_name: booking.profiles?.full_name || booking.profiles?.email || 'Pelanggan',
            };
            setCheckedInSummary(summary);
            toast({
                key: `checkin-ok-${booking.id}`,
                title: 'Check-in Berhasil',
                description: `Antrean ${summary.queue_number} (${summary.customer_name}) telah check-in.`,
            });
            load();
        } catch (err) {
            const msg = logAndFormatError('CheckIn', err, 'Gagal melakukan check-in.');
            toast({
                key: 'checkin-error',
                title: 'Gagal Check-in',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setBusyId(null);
        }
    };

    const handleQrCheckInSubmit = async (e) => {
        e.preventDefault();
        if (!canManageBookings) return;
        const payload = qrInput.trim();
        if (!payload) {
            setQrError('Masukkan kode QR atau nomor antrean (misal: LAFEYA-CHECKIN-A-001-... atau A-001).');
            return;
        }

        setQrError('');
        setQrBusy(true);
        try {
            const updated = await checkInBooking({ qrPayload: payload });
            dismissErrorToasts();
            // Match customer info from loaded bookings if available
            const matched = bookings.find((b) => b.id === updated?.id);
            const summary = {
                ...(matched || {}),
                ...updated,
                customer_name: matched?.profiles?.full_name || matched?.profiles?.email || 'Pelanggan LAFEYA',
            };
            setQrOpen(false);
            setQrInput('');
            setCheckedInSummary(summary);
            toast({
                key: `qr-checkin-ok-${updated?.id || 'latest'}`,
                title: 'Check-in QR Berhasil',
                description: `Antrean ${summary.queue_number} berhasil check-in.`,
            });
            load();
        } catch (err) {
            const msg = logAndFormatError('QrCheckIn', err, 'Kode QR tidak valid atau check-in gagal.');
            setQrError(msg);
        } finally {
            setQrBusy(false);
        }
    };

    const handleConfirmCompleteTreatment = async () => {
        if (!canManageBookings || !confirmCompleteBooking) return;
        const booking = confirmCompleteBooking;
        setBusyId(booking.id);
        try {
            await completeTreatment(booking.id);
            dismissErrorToasts();
            setConfirmCompleteBooking(null);
            toast({
                key: `complete-ok-${booking.id}`,
                title: 'Treatment Selesai',
                description: `Reservasi ${booking.queue_number} ditandai selesai dan masuk ke riwayat perawatan pelanggan.`,
            });
            load();
        } catch (err) {
            const msg = logAndFormatError('CompleteTreatment', err, 'Gagal menyelesaikan treatment.');
            toast({
                key: 'complete-error',
                title: 'Gagal Menyelesaikan Treatment',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setBusyId(null);
        }
    };

    const handleCancel = async (booking) => {
        if (!canManageBookings) return;
        if (!confirm(`Batalkan reservasi ${booking.queue_number}?`)) return;
        setBusyId(booking.id);
        try {
            await cancelBooking(booking.id);
            dismissErrorToasts();
            toast({ key: `cancel-ok-${booking.id}`, title: `Reservasi ${booking.queue_number} dibatalkan` });
            load();
        } catch (err) {
            const msg = logAndFormatError('CancelBooking', err, 'Gagal membatalkan reservasi.');
            toast({ key: 'cancel-error', title: 'Gagal Membatalkan', description: msg, variant: 'destructive' });
        } finally {
            setBusyId(null);
        }
    };

    const visibleBookings = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return bookings;
        return bookings.filter((b) => {
            const customer = (b.profiles?.full_name || b.profiles?.email || '').toLowerCase();
            return (
                (b.queue_number || '').toLowerCase().includes(q) ||
                customer.includes(q) ||
                (b.service_name || '').toLowerCase().includes(q) ||
                (b.branch_name || '').toLowerCase().includes(q) ||
                (b.stylist_name || '').toLowerCase().includes(q)
            );
        });
    }, [bookings, searchQuery]);

    if (!canManageBookings) {
        return (
            <div className="bg-destructive/10 border border-destructive/25 rounded-3xl p-6 text-center text-sm text-destructive">
                Anda tidak memiliki izin untuk mengelola antrean reservasi.
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {[
                        { id: 'active', label: 'Aktif' },
                        { id: 'completed', label: 'Selesai' },
                        { id: 'cancelled', label: 'Batal' },
                        { id: 'all', label: 'Semua' },
                    ].map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFilterStatus(opt.id)}
                            className={cn(
                                'px-4 py-2 rounded-full text-xs font-semibold border transition-all',
                                filterStatus === opt.id
                                    ? 'bg-primary text-primary-foreground border-primary soft-shadow'
                                    : 'bg-card text-muted-foreground border-border/50 hover:border-primary/40'
                            )}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="relative flex-1 sm:w-64">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari antrean / nama / layanan..."
                            className="w-full h-11 pl-10 pr-9 rounded-2xl bg-card border border-border/60 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary transition-all"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setQrError('');
                            setQrOpen(true);
                        }}
                        className="h-11 px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center justify-center gap-2 soft-shadow hover:bg-primary/90 transition-colors shrink-0"
                    >
                        <QrCode className="w-4 h-4" />
                        <span>Check-in QR</span>
                    </button>
                </div>
            </div>

            {loadError ? (
                <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-destructive/10 border border-destructive/25 text-xs sm:text-sm text-destructive">
                    <span className="inline-flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{loadError}</span>
                    </span>
                    <button type="button" onClick={load} className="font-semibold underline hover:opacity-80">
                        Coba Lagi
                    </button>
                </div>
            ) : loading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : visibleBookings.length === 0 ? (
                <div className="bg-card rounded-3xl border border-border/50 p-10 text-center text-sm text-muted-foreground">
                    {bookings.length === 0 ? 'Belum ada data reservasi untuk filter ini.' : 'Tidak ada reservasi yang sesuai dengan pencarian.'}
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {visibleBookings.map((b) => {
                        const customerName = b.profiles?.full_name || b.profiles?.email || 'Pelanggan';
                        const isCheckedIn = b.queue_status === 'ready';
                        const isCompleted = b.status === 'completed' || b.queue_status === 'completed';
                        const isCancelled = b.status === 'cancelled';

                        return (
                            <div key={b.id} className="p-4 sm:p-5 bg-card rounded-3xl border border-border/50 soft-shadow space-y-3.5 flex flex-col justify-between">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
                                                {b.queue_number}
                                            </span>
                                            <span className="text-xs font-semibold text-foreground truncate">{customerName}</span>
                                            {isCheckedIn && b.status === 'active' && (
                                                <span className="px-2 py-0.5 rounded-full bg-accent/15 text-accent text-[10px] font-bold">
                                                    Sudah Check-in
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="font-display text-base font-semibold text-foreground mt-1.5 leading-snug">{b.service_name}</h3>
                                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{b.branch_name} · {b.stylist_name}</p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="font-display text-sm font-semibold text-primary">{formatRupiah(b.total_price)}</p>
                                        <p className="text-[11px] text-muted-foreground mt-1 flex items-center justify-end gap-1">
                                            <Clock className="w-3 h-3" /> {formatDateLong(b.booking_date).split(',')[0]} · {b.booking_time}
                                        </p>
                                    </div>
                                </div>

                                {(b.checked_in_at || b.completed_at) && (
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground bg-background/70 rounded-2xl px-3 py-2 border border-border/40">
                                        {b.checked_in_at && (
                                            <span>Check-in: {formatTimeStamp(b.checked_in_at)}</span>
                                        )}
                                        {b.completed_at && (
                                            <span>Selesai: {formatTimeStamp(b.completed_at)}</span>
                                        )}
                                    </div>
                                )}

                                {b.status === 'active' ? (
                                    <div className="space-y-2.5 pt-3 border-t border-border/40">
                                        {/* Status progress pills */}
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {queueSteps
                                                .filter((s) => s.key === 'waiting' || s.key === 'in_progress')
                                                .map((step) => (
                                                    <button
                                                        key={step.key}
                                                        type="button"
                                                        disabled={busyId === b.id || b.queue_status === step.key || isCheckedIn}
                                                        onClick={() => handleQueueChange(b, step.key)}
                                                        className={cn(
                                                            'px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all inline-flex items-center gap-1 disabled:opacity-50',
                                                            b.queue_status === step.key
                                                                ? 'bg-primary/15 text-primary border-primary/40'
                                                                : 'bg-background text-foreground/80 border-border/60 hover:border-primary/50'
                                                        )}
                                                    >
                                                        {step.key === 'in_progress' && <Play className="w-3 h-3" />}
                                                        {step.label}
                                                    </button>
                                                ))}
                                            <button
                                                type="button"
                                                disabled={busyId === b.id}
                                                onClick={() => handleCancel(b)}
                                                className="ml-auto px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-destructive/10 text-destructive hover:bg-destructive/20 inline-flex items-center gap-1"
                                            >
                                                <XCircle className="w-3 h-3" /> Batal
                                            </button>
                                        </div>

                                        {/* Explicit Check-in & Complete Treatment Action Buttons */}
                                        <div className="flex flex-wrap gap-2">
                                            {!isCheckedIn ? (
                                                <button
                                                    type="button"
                                                    disabled={busyId === b.id}
                                                    onClick={() => handleCheckIn(b)}
                                                    className="flex-1 h-10 px-4 rounded-2xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary/90 transition-all disabled:opacity-50"
                                                >
                                                    {busyId === b.id ? (
                                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    ) : (
                                                        <UserCheck className="w-3.5 h-3.5" />
                                                    )}
                                                    <span>Check-in</span>
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={busyId === b.id}
                                                    onClick={() => setConfirmCompleteBooking(b)}
                                                    className="flex-1 h-10 px-4 rounded-2xl bg-accent text-accent-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-accent/90 transition-all disabled:opacity-50 soft-shadow"
                                                >
                                                    {busyId === b.id ? (
                                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    ) : (
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                    )}
                                                    <span>Selesaikan Treatment</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <p className={cn('text-xs font-semibold pt-3 border-t border-border/40', isCompleted ? 'text-primary' : isCancelled ? 'text-destructive' : 'text-muted-foreground')}>
                                        Status: {isCompleted ? 'Treatment Selesai' : 'Dibatalkan'}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* QR Check-in Modal */}
            <Dialog open={qrOpen} onOpenChange={setQrOpen}>
                <DialogContent className="max-w-md rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="font-display text-xl">Check-in via QR Code</DialogTitle>
                        <p className="text-xs text-muted-foreground">
                            Masukkan atau tempel hasil scan QR tiket pelanggan (contoh: <span className="font-mono">LAFEYA-CHECKIN-A-001-...</span> atau <span className="font-mono">A-001</span>).
                        </p>
                    </DialogHeader>
                    <form onSubmit={handleQrCheckInSubmit} className="space-y-4 pt-1">
                        {qrError && (
                            <div className="p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{qrError}</span>
                            </div>
                        )}
                        <input
                            type="text"
                            autoFocus
                            value={qrInput}
                            onChange={(e) => setQrInput(e.target.value)}
                            placeholder="Tempel kode QR atau ketik nomor antrean (A-001)"
                            className="w-full h-11 px-4 rounded-2xl bg-background border border-border/60 text-sm focus:outline-none focus:border-primary"
                        />
                        <DialogFooter className="flex-row gap-2.5">
                            <Button type="button" variant="outline" onClick={() => setQrOpen(false)} className="flex-1 rounded-full">
                                Batal
                            </Button>
                            <Button type="submit" disabled={qrBusy} className="flex-1 rounded-full">
                                {qrBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verifikasi & Check-in'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Check-in Success Summary Modal */}
            <Dialog open={Boolean(checkedInSummary)} onOpenChange={(open) => { if (!open) setCheckedInSummary(null); }}>
                <DialogContent className="max-w-md rounded-3xl">
                    {checkedInSummary && (
                        <>
                            <DialogHeader>
                                <div className="flex items-center gap-2.5">
                                    <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                                        <UserCheck className="w-5 h-5 text-primary" />
                                    </div>
                                    <div>
                                        <DialogTitle className="font-display text-xl">Check-in Berhasil</DialogTitle>
                                        <p className="text-xs text-muted-foreground">Pelanggan telah terverifikasi di salon</p>
                                    </div>
                                </div>
                            </DialogHeader>
                            <div className="rounded-2xl border border-border/50 bg-background/80 p-4 space-y-2.5 text-xs">
                                <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                                    <span className="text-muted-foreground">Nomor Antrean</span>
                                    <span className="px-3 py-1 rounded-full bg-primary/10 text-primary font-display text-sm font-bold">
                                        {checkedInSummary.queue_number}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <User className="w-4 h-4 text-primary shrink-0" />
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Nama Pelanggan</p>
                                        <p className="font-semibold text-foreground">{checkedInSummary.customer_name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <Scissors className="w-4 h-4 text-primary shrink-0" />
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Layanan / Treatment</p>
                                        <p className="font-semibold text-foreground">{checkedInSummary.service_name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <MapPin className="w-4 h-4 text-primary shrink-0" />
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Cabang</p>
                                        <p className="font-semibold text-foreground">{checkedInSummary.branch_name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Tanggal &amp; Jam Reservasi</p>
                                        <p className="font-semibold text-foreground">
                                            {formatDateLong(checkedInSummary.booking_date)} · {checkedInSummary.booking_time}
                                        </p>
                                    </div>
                                </div>
                                {checkedInSummary.stylist_name && (
                                    <div className="flex items-center gap-2.5">
                                        <Sparkles className="w-4 h-4 text-primary shrink-0" />
                                        <div>
                                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Stylist</p>
                                            <p className="font-semibold text-foreground">{checkedInSummary.stylist_name}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                <Button type="button" onClick={() => setCheckedInSummary(null)} className="w-full rounded-full">
                                    Tutup
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Complete Treatment Confirmation Modal */}
            <Dialog open={Boolean(confirmCompleteBooking)} onOpenChange={(open) => { if (!open) setConfirmCompleteBooking(null); }}>
                <DialogContent className="max-w-md rounded-3xl">
                    {confirmCompleteBooking && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="font-display text-xl">Konfirmasi Selesaikan Treatment</DialogTitle>
                                <p className="text-xs text-muted-foreground">
                                    Tindakan ini akan menandai perawatan selesai dan memperbarui riwayat serta statistik pelanggan.
                                </p>
                            </DialogHeader>
                            <div className="rounded-2xl border border-border/50 bg-background/80 p-4 space-y-1.5 text-xs">
                                <p className="font-semibold text-foreground">
                                    {confirmCompleteBooking.queue_number} · {confirmCompleteBooking.profiles?.full_name || confirmCompleteBooking.profiles?.email || 'Pelanggan'}
                                </p>
                                <p className="text-muted-foreground">{confirmCompleteBooking.service_name}</p>
                                <p className="text-muted-foreground">
                                    {confirmCompleteBooking.branch_name} · {confirmCompleteBooking.stylist_name}
                                </p>
                            </div>
                            <DialogFooter className="flex-row gap-2.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setConfirmCompleteBooking(null)}
                                    disabled={busyId === confirmCompleteBooking.id}
                                    className="flex-1 rounded-full"
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="button"
                                    onClick={handleConfirmCompleteTreatment}
                                    disabled={busyId === confirmCompleteBooking.id}
                                    className="flex-1 rounded-full"
                                >
                                    {busyId === confirmCompleteBooking.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        'Ya, Selesaikan'
                                    )}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
