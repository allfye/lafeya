import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useSalonData } from '@/hooks/useSalonData';
import { fetchMyBookings, subscribeBookings } from '@/services/bookingService';
import { formatRupiah, formatDuration, formatDateLong, getGreeting, salonInteriorImage } from '@/data/salonData';
import { Image } from '@/components/ui/image';
import { toast } from '@/components/ui/use-toast';
import { Bell, Calendar, Sparkles, ChevronRight, MapPin, Clock, Star } from 'lucide-react';

export default function Home() {
    const { user, isAuthenticated, isSupabaseConfigured } = useAuth();
    const { services, branches, loading: loadingCatalog, error: catalogError } = useSalonData();
    const [bookings, setBookings] = useState([]);
    const [bookingsError, setBookingsError] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const loadBookings = useCallback(async () => {
        if (!isSupabaseConfigured || !isAuthenticated || !user?.id) {
            setBookings([]);
            setBookingsError(null);
            setLoading(false);
            return;
        }
        try {
            setBookingsError(null);
            const all = await fetchMyBookings(user.id);
            setBookings(all);
        } catch (e) {
            console.error('Gagal memuat reservasi:', e);
            setBookings([]);
            setBookingsError(e?.message || 'Gagal memuat daftar reservasi dari Supabase.');
        } finally {
            setLoading(false);
        }
    }, [isSupabaseConfigured, isAuthenticated, user?.id]);

    useEffect(() => {
        loadBookings();
        if (!isAuthenticated || !user?.id) return;
        return subscribeBookings(user.id, loadBookings);
    }, [loadBookings, isAuthenticated, user?.id]);

    const activeBooking = bookings.find((b) => b.status === 'active');
    const name = user?.full_name || (user?.email ? user.email.split('@')[0].replace(/[._]/g, ' ') : 'Tamu');
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);
    const bestSellers = services.filter((s) => s.bestSeller);

    return (
        <div>
            <header className="sticky top-0 md:static z-30 bg-background/90 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none px-4 sm:px-6 pt-10 md:pt-2 pb-4 animate-fade-in">
                <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">{getGreeting()},</p>
                        <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground leading-tight truncate">
                            {displayName}
                        </h1>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={() =>
                                toast({
                                    title: activeBooking ? `Antrean ${activeBooking.queue_number}` : 'Belum Ada Notifikasi',
                                    description: activeBooking
                                        ? `Reservasi ${activeBooking.service_name} pukul ${activeBooking.booking_time}.`
                                        : 'Pemberitahuan reservasi akan muncul di sini.',
                                })
                            }
                            aria-label="Notifikasi"
                            className="relative w-10 h-10 rounded-full bg-card border border-border/50 flex items-center justify-center soft-shadow hover:border-primary/40 transition-colors"
                        >
                            <Bell className="w-[1.1rem] h-[1.1rem] text-foreground/70" />
                            <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-accent" />
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate(isAuthenticated ? '/profil' : '/login')}
                            aria-label="Profil"
                            className="md:hidden w-10 h-10 rounded-full terracotta-gradient flex items-center justify-center text-white text-sm font-semibold soft-shadow overflow-hidden"
                        >
                            {user?.avatar_url ? (
                                <img src={user.avatar_url} alt={displayName} className="w-full h-full object-cover" />
                            ) : (
                                displayName.charAt(0)
                            )}
                        </button>
                    </div>
                </div>
            </header>

            <div className="px-4 sm:px-6 space-y-6">
                {!isSupabaseConfigured && (
                    <div className="p-3.5 rounded-2xl bg-accent/15 border border-accent/30 text-xs text-foreground">
                        Konfigurasi Supabase belum diisi di <code className="font-mono font-semibold">.env</code>. Lengkapi <code className="font-mono">VITE_SUPABASE_URL</code> dan <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
                    </div>
                )}

                {bookingsError && (
                    <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/30 text-xs text-destructive">
                        Gagal memuat reservasi: {bookingsError}
                    </div>
                )}

                {loading ? (
                    <div className="bg-card rounded-3xl border border-border/40 p-5 animate-pulse-soft h-40" />
                ) : activeBooking ? (
                    <div className="bg-card rounded-3xl border border-border/40 soft-shadow overflow-hidden animate-slide-up">
                        <div className="flex items-center justify-between px-5 pt-4">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" /> Reservasi Aktif
                            </span>
                            <span className="text-[11px] font-semibold text-accent flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse-soft" />{' '}
                                {activeBooking.queue_status === 'waiting'
                                    ? 'Dalam Antrean'
                                    : activeBooking.queue_status === 'in_progress'
                                    ? 'Dipanggil'
                                    : 'Check-in'}
                            </span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5">
                            <div className="flex gap-3.5 flex-1 min-w-0">
                                <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                                    <Image src={activeBooking.service_image} alt={activeBooking.service_name} fittingType="fill" className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-display text-base md:text-lg font-semibold text-foreground leading-snug">{activeBooking.service_name}</h3>
                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">dengan {activeBooking.stylist_name}</p>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5 text-primary" />
                                            {formatDateLong(activeBooking.booking_date).split(',')[0]}, {activeBooking.booking_time}
                                        </span>
                                        <span className="inline-flex items-center gap-1 min-w-0">
                                            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                                            <span className="truncate">{activeBooking.branch_name}</span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="sm:border-l sm:border-border/40 sm:pl-5 flex items-center justify-between sm:flex-col sm:items-end gap-2">
                                <span className="px-3 py-1 rounded-full bg-primary/10 text-primary font-display text-sm font-bold">
                                    {activeBooking.queue_number}
                                </span>
                                <Link
                                    to="/tiket"
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                                >
                                    Lihat Tiket Antrean <ChevronRight className="w-4 h-4" />
                                </Link>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="relative rounded-3xl overflow-hidden animate-fade-in soft-shadow">
                        <div className="absolute inset-0">
                            <Image src={salonInteriorImage} alt="LAFEYA" fittingType="fill" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/75 to-foreground/65" />
                        </div>
                        <div className="relative p-6 sm:p-8 md:p-10 text-white max-w-xl">
                            <Sparkles className="w-7 h-7 mb-3 opacity-90" strokeWidth={1.5} />
                            <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-semibold leading-snug">Waktunya Merawat Diri</h2>
                            <p className="text-sm sm:text-base text-white/85 mt-1.5 leading-relaxed">
                                Reservasi perawatan premium &amp; rasakan pengalaman salon LAFEYA.
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate('/booking')}
                                className="mt-5 bg-white text-primary text-sm font-semibold px-6 py-3 rounded-full hover:bg-white/90 active:scale-95 transition-all inline-flex items-center gap-1.5 soft-shadow"
                            >
                                Reservasi Sekarang <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}

                <section>
                    <div className="flex items-center justify-between mb-3.5">
                        <h2 className="font-display text-lg md:text-xl font-semibold text-foreground">Signature Treatments</h2>
                        <Link to="/katalog" className="text-xs sm:text-sm font-semibold text-primary flex items-center gap-0.5 hover:underline">
                            Lihat Semua <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>
                    {loadingCatalog ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-56 bg-card rounded-3xl border border-border/40 animate-pulse-soft" />
                            ))}
                        </div>
                    ) : catalogError ? (
                        <div className="bg-destructive/10 border border-destructive/30 rounded-3xl p-5 text-center text-sm text-destructive">
                            Gagal memuat layanan dari Supabase: {catalogError}
                        </div>
                    ) : bestSellers.length === 0 ? (
                        <div className="bg-card rounded-3xl border border-border/40 p-6 text-center text-sm text-muted-foreground">
                            {services.length === 0 ? 'Belum ada data layanan di database Supabase.' : 'Belum ada layanan Best Seller.'}
                        </div>
                    ) : (
                        <div className="flex gap-3.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-2 snap-x md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 md:overflow-visible md:mx-0 md:px-0">
                            {bestSellers.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => navigate(`/booking?service=${encodeURIComponent(s.name)}`)}
                                    className="w-56 md:w-full shrink-0 snap-start text-left bg-card rounded-3xl overflow-hidden border border-border/40 soft-shadow hover:soft-shadow-lg transition-all flex flex-col h-full"
                                >
                                    <div className="relative h-32 md:h-36 w-full overflow-hidden shrink-0">
                                        <Image src={s.image} alt={s.name} fittingType="fill" className="w-full h-full object-cover" />
                                        <span className="absolute top-2.5 left-2.5 bg-accent text-accent-foreground text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                                            Best Seller
                                        </span>
                                    </div>
                                    <div className="p-4 flex flex-col flex-1 w-full">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-primary/70">{s.category}</p>
                                        <h3 className="font-display text-sm md:text-base font-semibold text-foreground leading-snug mt-0.5 line-clamp-1">{s.name}</h3>
                                        <div className="flex items-center gap-1 mt-1.5">
                                            <Star className="w-3 h-3 fill-accent text-accent" />
                                            <span className="text-xs font-semibold text-foreground">{s.rating}</span>
                                            <span className="text-xs text-muted-foreground">· {formatDuration(s.duration)}</span>
                                        </div>
                                        <p className="font-display text-base font-semibold text-primary mt-auto pt-2.5">{formatRupiah(s.price)}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                {branches.length > 0 && (
                    <section>
                        <div className="flex items-center justify-between mb-3.5">
                            <div>
                                <h2 className="font-display text-lg md:text-xl font-semibold text-foreground">Cabang LAFEYA</h2>
                                <p className="text-xs text-muted-foreground">Pilih lokasi salon terdekat untuk kunjungan Anda</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigate('/booking')}
                                className="text-xs sm:text-sm font-semibold text-primary flex items-center gap-0.5 hover:underline shrink-0"
                            >
                                Pilih Cabang <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                            {branches.map((b) => (
                                <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => navigate('/booking')}
                                    className="flex items-center gap-3.5 w-full text-left p-3.5 rounded-2xl bg-card border border-border/40 soft-shadow hover:border-primary/40 hover:soft-shadow-lg transition-all"
                                >
                                    <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0">
                                        <Image src={b.image} alt={b.name} fittingType="fill" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-display text-sm font-semibold text-foreground truncate">{b.name}</h3>
                                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{b.address}</p>
                                        <div className="flex items-center gap-2 mt-1 text-[11px] font-medium text-primary">
                                            <span className="inline-flex items-center gap-1">
                                                <MapPin className="w-3 h-3 shrink-0" />
                                                {b.distance || 'Lokasi Utama'}
                                            </span>
                                            {b.hours && <span className="text-muted-foreground">· {b.hours}</span>}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
