import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { isStaffOrAdminRole } from '@/lib/roleRouting';
import { formatRupiah, formatDateLong } from '@/data/salonData';
import { useSalonData } from '@/hooks/useSalonData';
import { fetchMyBookings, subscribeBookings } from '@/services/bookingService';
import { fetchFavoriteIds } from '@/services/favoriteService';
import { updateProfile, uploadAvatar } from '@/services/authService';
import { logAndFormatError } from '@/lib/errorUtils';
import { Image } from '@/components/ui/image';
import { toast, dismissErrorToasts } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import ConciergeDialog from '@/components/ui/ConciergeDialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
    LogOut,
    Pencil,
    ChevronRight,
    Heart,
    Bell,
    Headphones,
    Shield,
    Loader2,
    Clock,
    CheckCircle2,
    Settings,
    Camera,
    Phone,
    Mail,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Profile() {
    const { user, profileError, isAuthenticated, refreshProfile, logout } = useAuth();
    const { services } = useSalonData();
    const navigate = useNavigate();
    const avatarInputRef = useRef(null);

    const [bookings, setBookings] = useState([]);
    const [favoriteIds, setFavoriteIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [editOpen, setEditOpen] = useState(false);
    const [conciergeOpen, setConciergeOpen] = useState(false);
    const [editName, setEditName] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [notifs, setNotifs] = useState({ reservation: true, queue: true, promo: false });
    const [historyFilter, setHistoryFilter] = useState('all');
    const [showAllHistory, setShowAllHistory] = useState(false);

    const loadData = useCallback(async () => {
        if (!isAuthenticated || !user?.id) {
            setBookings([]);
            setFavoriteIds([]);
            setLoadError(null);
            setLoading(false);
            return;
        }
        setLoading(true);
        setLoadError(null);
        try {
            const [bookingsRes, favsRes] = await Promise.allSettled([
                fetchMyBookings(user.id),
                fetchFavoriteIds(user.id),
            ]);

            const nextBookings = bookingsRes.status === 'fulfilled' ? bookingsRes.value : [];
            const nextFavs = favsRes.status === 'fulfilled' ? favsRes.value : [];
            setBookings(nextBookings);
            setFavoriteIds(nextFavs);

            const errors = [];
            if (bookingsRes.status === 'rejected') {
                errors.push(logAndFormatError('ProfileBookings', bookingsRes.reason, 'Gagal memuat riwayat reservasi.'));
            }
            if (favsRes.status === 'rejected') {
                errors.push(logAndFormatError('ProfileFavorites', favsRes.reason, 'Gagal memuat layanan favorit.'));
            }

            if (errors.length > 0) {
                const combined = [...new Set(errors)].join(' ');
                setLoadError(combined);
                toast({
                    key: 'profile-data-error',
                    title: 'Sebagian Data Profil Gagal Dimuat',
                    description: combined,
                    variant: 'destructive',
                });
            } else {
                dismissErrorToasts();
            }
        } finally {
            setLoading(false);
        }
    }, [isAuthenticated, user?.id]);

    useEffect(() => {
        loadData();
        if (user) {
            setEditName(user.full_name || '');
            setEditPhone(user.phone || '');
            if (user.notification_prefs) {
                setNotifs({
                    reservation: user.notification_prefs.reservation ?? true,
                    queue: user.notification_prefs.queue ?? true,
                    promo: user.notification_prefs.promo ?? false,
                });
            }
        }
        if (!isAuthenticated || !user?.id) return;
        return subscribeBookings(user.id, loadData);
    }, [user, loadData, isAuthenticated]);

    const name = user?.full_name || (user?.email ? user.email.split('@')[0].replace(/[._]/g, ' ') : 'Tamu');
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);
    const favServices = services.filter((s) => favoriteIds.includes(s.id));

    const handleSaveProfile = async () => {
        if (!user?.id) return;
        setSaving(true);
        try {
            await updateProfile(user.id, { full_name: editName, phone: editPhone });
            await refreshProfile();
            toast({ title: 'Profil Diperbarui', description: 'Perubahan berhasil disimpan.' });
            setEditOpen(false);
        } catch (err) {
            toast({ title: 'Gagal menyimpan', description: err?.message || 'Terjadi kesalahan.', variant: 'destructive' });
        } finally {
            setSaving(false);
        }
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !user?.id) return;
        setUploadingAvatar(true);
        try {
            const url = await uploadAvatar(user.id, file);
            await updateProfile(user.id, { avatar_url: url });
            await refreshProfile();
            toast({ title: 'Foto Profil Diperbarui' });
        } catch (err) {
            toast({ title: 'Gagal upload foto', description: err?.message || 'Terjadi kesalahan.', variant: 'destructive' });
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleNotifToggle = async (key, val) => {
        const next = { ...notifs, [key]: val };
        setNotifs(next);
        if (!user?.id) return;
        try {
            await updateProfile(user.id, { notification_prefs: next });
        } catch (err) {
            toast({ title: 'Gagal menyimpan preferensi', description: err?.message, variant: 'destructive' });
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout('/login');
    };

    const completedCount = bookings.filter((b) => b.status === 'completed' || b.queue_status === 'completed').length;
    const role = user?.role || 'user';
    const isStaffOrAdmin = isStaffOrAdminRole(role);
    const adminPath = role === 'owner' ? '/owner' : '/admin';
    const filteredBookings = bookings.filter((b) => {
        const isCompleted = b.status === 'completed' || b.queue_status === 'completed';
        const isCancelled = b.status === 'cancelled';
        if (historyFilter === 'active') return !isCompleted && !isCancelled;
        if (historyFilter === 'completed') return isCompleted;
        if (historyFilter === 'cancelled') return isCancelled;
        return true;
    });
    const visibleBookings = showAllHistory ? filteredBookings : filteredBookings.slice(0, 6);

    return (
        <div>
            <header className="sticky top-0 md:static z-30 bg-background/90 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none px-4 sm:px-6 pt-10 md:pt-2 pb-4 animate-fade-in">
                <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Profil Saya</h1>
                <p className="text-sm text-muted-foreground mt-0.5">Kelola data akun, riwayat perawatan, dan preferensi Anda</p>
            </header>

            <div className="px-4 sm:px-6 pb-6 space-y-5">
                {profileError && (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-destructive/10 border border-destructive/25 text-xs sm:text-sm text-destructive">
                        <span>{logAndFormatError('ProfileTable', profileError, 'Gagal memuat profil dari Supabase.')}</span>
                        <button
                            type="button"
                            onClick={async () => {
                                await refreshProfile();
                                await loadData();
                            }}
                            className="font-semibold underline hover:opacity-80"
                        >
                            Muat Ulang
                        </button>
                    </div>
                )}

                {/* Main Profile Header Card */}
                <section className="bg-card rounded-3xl border border-border/40 soft-shadow p-5 sm:p-6 animate-fade-in">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start md:items-center gap-4 text-center sm:text-left">
                            <div className="relative shrink-0">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full terracotta-gradient flex items-center justify-center text-white text-2xl sm:text-3xl font-display font-semibold soft-shadow-lg overflow-hidden">
                                    {user?.avatar_url ? (
                                        <img src={user.avatar_url} alt={displayName} className="w-full h-full object-cover" />
                                    ) : (
                                        displayName.charAt(0)
                                    )}
                                </div>
                                {isAuthenticated && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => avatarInputRef.current?.click()}
                                            disabled={uploadingAvatar}
                                            className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-card border border-border/70 flex items-center justify-center soft-shadow hover:scale-105 transition-transform"
                                            aria-label="Ganti foto profil"
                                        >
                                            {uploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> : <Camera className="w-3.5 h-3.5 text-primary" />}
                                        </button>
                                        <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                                    </>
                                )}
                            </div>

                            <div className="min-w-0 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-foreground truncate">{displayName}</h2>
                                    <span className="inline-flex items-center gap-1 bg-accent/15 text-accent text-[11px] font-semibold px-3 py-0.5 rounded-full shrink-0">
                                        <Shield className="w-3 h-3" />
                                        {role === 'owner' ? 'LAFEYA Owner' : role === 'admin' ? 'LAFEYA Admin' : role === 'staff' ? 'LAFEYA Staff' : 'LAFEYA Member'}
                                    </span>
                                </div>
                                <div className="flex flex-col sm:flex-row sm:flex-wrap items-center sm:items-start gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5 truncate">
                                        <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span className="truncate">{user?.email || 'tamu@lafeya.id'}</span>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                                        <span>{user?.phone || 'Nomor telepon belum diisi'}</span>
                                    </span>
                                </div>
                                {isAuthenticated && (
                                    <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditName(user?.full_name || '');
                                                setEditPhone(user?.phone || '');
                                                setEditOpen(true);
                                            }}
                                            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80 transition-colors"
                                        >
                                            <Pencil className="w-3.5 h-3.5 text-primary" /> Edit Profil
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {isAuthenticated ? (
                            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 md:min-w-[290px]">
                                <div className="bg-background/80 rounded-2xl border border-border/50 px-3 py-3.5 text-center">
                                    <p className="font-display text-xl sm:text-2xl font-semibold text-primary">{bookings.length}</p>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">Reservasi</p>
                                </div>
                                <div className="bg-background/80 rounded-2xl border border-border/50 px-3 py-3.5 text-center">
                                    <p className="font-display text-xl sm:text-2xl font-semibold text-primary">{completedCount}</p>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">Selesai</p>
                                </div>
                                <div className="bg-background/80 rounded-2xl border border-border/50 px-3 py-3.5 text-center">
                                    <p className="font-display text-xl sm:text-2xl font-semibold text-primary">{favServices.length}</p>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">Favorit</p>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => navigate('/login?returnTo=/profil')}
                                className="h-11 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shrink-0"
                            >
                                Masuk / Daftar
                            </button>
                        )}
                    </div>
                </section>

                {/* Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Left / Main Column: Booking History & Favorites */}
                    <div className="lg:col-span-7 space-y-5">
                        {isAuthenticated && (
                            <>
                                {/* Booking & Treatment history */}
                                <section className="bg-card rounded-3xl border border-border/40 soft-shadow p-5 sm:p-6">
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                                        <h2 className="font-display text-base md:text-lg font-semibold text-foreground">Riwayat Reservasi &amp; Perawatan</h2>
                                        {bookings.length > 0 && <span className="text-xs text-muted-foreground">{filteredBookings.length} reservasi</span>}
                                    </div>
                                    {bookings.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {[
                                                { id: 'all', label: 'Semua' },
                                                { id: 'active', label: 'Aktif' },
                                                { id: 'completed', label: 'Selesai' },
                                                { id: 'cancelled', label: 'Dibatalkan' },
                                            ].map((f) => (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => { setHistoryFilter(f.id); setShowAllHistory(false); }}
                                                    className={cn(
                                                        'px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all',
                                                        historyFilter === f.id
                                                            ? 'bg-primary text-primary-foreground border-primary soft-shadow'
                                                            : 'bg-background text-muted-foreground border-border/50 hover:border-primary/40'
                                                    )}
                                                >
                                                    {f.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {loading ? (
                                        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                                    ) : loadError ? (
                                        <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 text-center text-xs text-destructive space-y-2">
                                            <p>{loadError}</p>
                                            <button type="button" onClick={loadData} className="font-semibold underline hover:opacity-80">
                                                Coba Muat Ulang
                                            </button>
                                        </div>
                                    ) : filteredBookings.length === 0 ? (
                                        <div className="bg-background/60 rounded-2xl border border-dashed border-border/70 p-6 text-center">
                                            <p className="text-sm text-muted-foreground">
                                                {bookings.length === 0 ? 'Belum ada riwayat reservasi.' : 'Tidak ada reservasi untuk filter ini.'}
                                            </p>
                                            {bookings.length === 0 && (
                                                <button type="button" onClick={() => navigate('/booking')} className="mt-3 text-sm font-semibold text-primary hover:underline">Buat Reservasi →</button>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5">
                                            {visibleBookings.map((b) => {
                                                const isCompleted = b.status === 'completed' || b.queue_status === 'completed';
                                                const isCancelled = b.status === 'cancelled';
                                                return (
                                                    <div key={b.id} className="flex items-center gap-3.5 bg-background/60 rounded-2xl border border-border/50 p-3.5">
                                                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                                                            <Image src={b.service_image} alt={b.service_name} fittingType="fill" className="w-full h-full object-cover" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="text-sm font-semibold text-foreground truncate">{b.service_name}</h3>
                                                            <p className="text-xs text-muted-foreground truncate">
                                                                {formatDateLong(b.booking_date).split(',')[0]} · {b.booking_time} · {b.branch_name}
                                                            </p>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <p className="text-xs font-semibold text-primary">{formatRupiah(b.total_price)}</p>
                                                            <span className={cn('text-[10px] font-semibold flex items-center gap-0.5 justify-end mt-0.5',
                                                                isCancelled ? 'text-destructive' : isCompleted ? 'text-muted-foreground' : 'text-accent')}>
                                                                {isCancelled ? 'Dibatalkan' : isCompleted ? <><CheckCircle2 className="w-3 h-3" /> Selesai</> : <><Clock className="w-3 h-3" /> Aktif</>}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            {filteredBookings.length > 6 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setShowAllHistory((prev) => !prev)}
                                                    className="w-full py-2.5 rounded-2xl border border-border/50 bg-background text-xs font-semibold text-primary hover:bg-muted/40 transition-colors"
                                                >
                                                    {showAllHistory ? 'Tampilkan Lebih Sedikit' : `Lihat Semua (${filteredBookings.length})`}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </section>

                                {/* Favorites */}
                                <section className="bg-card rounded-3xl border border-border/40 soft-shadow p-5 sm:p-6">
                                    <div className="flex items-center justify-between mb-3.5">
                                        <h2 className="font-display text-base md:text-lg font-semibold text-foreground flex items-center gap-2">
                                            <Heart className="w-4 h-4 fill-primary text-primary" /> Layanan Favorit
                                        </h2>
                                        <button
                                            type="button"
                                            onClick={() => navigate('/katalog')}
                                            className="text-xs font-semibold text-primary hover:underline"
                                        >
                                            Lihat Katalog
                                        </button>
                                    </div>
                                    {favServices.length === 0 ? (
                                        <div className="bg-background/60 rounded-2xl border border-dashed border-border/70 p-5 text-center">
                                            <p className="text-xs sm:text-sm text-muted-foreground">
                                                Belum ada layanan favorit tersimpan. Tandai layanan favorit di halaman Katalog.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                            {favServices.map((s) => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onClick={() => navigate(`/booking?service=${encodeURIComponent(s.name)}`)}
                                                    className="text-left bg-background/70 rounded-2xl overflow-hidden border border-border/50 hover:border-primary/40 hover:soft-shadow transition-all flex flex-col"
                                                >
                                                    <div className="h-24 w-full overflow-hidden"><Image src={s.image} alt={s.name} fittingType="fill" className="w-full h-full object-cover" /></div>
                                                    <div className="p-3">
                                                        <h3 className="text-xs font-semibold text-foreground truncate">{s.name}</h3>
                                                        <p className="text-xs font-semibold text-primary mt-0.5">{formatRupiah(s.price)}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </section>
                            </>
                        )}
                    </div>

                    {/* Right Column: Notification Settings, Aligned Support Menu & Logout */}
                    <div className="lg:col-span-5 space-y-5">
                        {isAuthenticated && (
                            <section className="bg-card rounded-3xl border border-border/40 soft-shadow overflow-hidden">
                                <div className="px-5 py-4 border-b border-border/40 flex items-center gap-2.5">
                                    <Bell className="w-4 h-4 text-primary shrink-0" />
                                    <h2 className="font-display text-base font-semibold text-foreground">Pengaturan Notifikasi</h2>
                                </div>
                                {[
                                    { key: 'reservation', label: 'Notifikasi Reservasi', desc: 'Konfirmasi & pengingat reservasi' },
                                    { key: 'queue', label: 'Pengingat Antrean', desc: 'Update status antrean real-time' },
                                    { key: 'promo', label: 'Promo & Penawaran', desc: 'Penawaran eksklusif untuk member' },
                                ].map((n) => (
                                    <div key={n.key} className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-border/40 last:border-0">
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-foreground">{n.label}</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">{n.desc}</p>
                                        </div>
                                        <Switch checked={notifs[n.key]} onCheckedChange={(v) => handleNotifToggle(n.key, v)} />
                                    </div>
                                ))}
                            </section>
                        )}

                        {/* Aligned Menu Card */}
                        <section className="bg-card rounded-3xl border border-border/40 soft-shadow overflow-hidden">
                            <div className="px-5 py-4 border-b border-border/40">
                                <h2 className="font-display text-base font-semibold text-foreground">Layanan &amp; Informasi</h2>
                            </div>
                            <div className="divide-y divide-border/40">
                                {isStaffOrAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => navigate(adminPath)}
                                        className="w-full flex items-center gap-3.5 px-5 py-4 hover:bg-muted/40 transition-colors text-left"
                                    >
                                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                            <Settings className="w-4 h-4 text-primary" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-foreground">{role === 'owner' ? 'Dashboard Owner' : 'Kelola Salon'}</p>
                                            <p className="text-xs text-muted-foreground">Buka panel manajemen operasional</p>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setConciergeOpen(true)}
                                    className="w-full flex items-center gap-3.5 px-5 py-4 hover:bg-muted/40 transition-colors text-left"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                        <Headphones className="w-4 h-4 text-primary" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-foreground">Bantuan Concierge</p>
                                        <p className="text-xs text-muted-foreground">Hubungi layanan bantuan pelanggan</p>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toast({ title: 'Kebijakan Privasi', description: 'Data pribadi dan reservasi Anda dilindungi penuh.' })}
                                    className="w-full flex items-center gap-3.5 px-5 py-4 hover:bg-muted/40 transition-colors text-left"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                        <Shield className="w-4 h-4 text-primary" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-foreground">Kebijakan Privasi</p>
                                        <p className="text-xs text-muted-foreground">Perlindungan data &amp; keamanan akun</p>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                </button>
                            </div>
                        </section>

                        {isAuthenticated && (
                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={loggingOut}
                                className="w-full h-12 flex items-center justify-center gap-2 bg-card border border-destructive/25 rounded-2xl text-sm font-semibold text-destructive hover:bg-destructive/5 transition-colors disabled:opacity-60"
                            >
                                {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                                <span>{loggingOut ? 'Mengeluarkan akun...' : 'Keluar'}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Edit dialog */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="max-w-sm rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="font-display text-lg">Edit Profil</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div>
                            <label className="text-xs font-semibold text-foreground mb-1.5 block">Nama Lengkap</label>
                            <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Nama Anda" className="bg-muted/40 focus-visible:bg-card" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-foreground mb-1.5 block">Nomor Telepon</label>
                            <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="08xx-xxxx-xxxx" inputMode="tel" className="bg-muted/40 focus-visible:bg-card" />
                        </div>
                    </div>
                    <DialogFooter className="flex gap-2.5 pt-2 border-t border-border/40">
                        <button type="button" onClick={() => setEditOpen(false)} className="flex-1 h-11 rounded-full border border-border text-sm font-semibold text-foreground hover:bg-muted/50">Batal</button>
                        <button type="button" onClick={handleSaveProfile} disabled={saving} className="flex-1 h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-60">
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Simpan'}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <ConciergeDialog open={conciergeOpen} onOpenChange={setConciergeOpen} />
        </div>
    );
}
