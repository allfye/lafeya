import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { timeSlots, formatRupiah, formatDuration, formatDateLong } from '@/data/salonData';
import { useSalonData } from '@/hooks/useSalonData';
import { createBooking, getAvailableSlots } from '@/services/bookingService';
import { Image } from '@/components/ui/image';
import { toast } from '@/components/ui/use-toast';
import StylistCard from '@/components/ui/StylistCard';
import SalonDatePicker from '@/components/ui/SalonDatePicker';
import { ChevronLeft, Check, MapPin, Clock, Star, Calendar, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const stepLabels = ['Cabang', 'Layanan', 'Stylist', 'Jadwal', 'Konfirmasi'];

export default function Booking() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { services, stylists, branches, loading: loadingData, error: dataError } = useSalonData();
    const [step, setStep] = useState(0);
    const [branch, setBranch] = useState(null);
    const [service, setService] = useState(null);
    const [stylist, setStylist] = useState(null);
    const [date, setDate] = useState(null);
    const [time, setTime] = useState(null);
    const [slotInfo, setSlotInfo] = useState({ is_closed: false, close_reason: '', unavailable_slots: [] });
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [serviceCategory, setServiceCategory] = useState('all');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const svcName = params.get('service');
        if (svcName && services.length > 0) {
            const s = services.find((item) => item.name === svcName);
            if (s) setService(s);
        }
    }, [services]);

    useEffect(() => {
        if (!branch?.id || !date) {
            setSlotInfo({ is_closed: false, close_reason: '', unavailable_slots: [] });
            return;
        }
        let cancelled = false;
        setLoadingSlots(true);
        getAvailableSlots({
            branchId: branch.id,
            stylistId: stylist?.id || null,
            bookingDate: date,
        })
            .then((info) => {
                if (!cancelled) setSlotInfo(info || { is_closed: false, close_reason: '', unavailable_slots: [] });
            })
            .catch((err) => {
                console.error('Gagal memeriksa ketersediaan slot:', err);
                if (!cancelled) setSlotInfo({ is_closed: false, close_reason: '', unavailable_slots: [] });
            })
            .finally(() => {
                if (!cancelled) setLoadingSlots(false);
            });
        return () => {
            cancelled = true;
        };
    }, [branch?.id, stylist?.id, date]);

    const canNext = [!!branch, !!service, !!stylist, !!date && !!time && !slotInfo.is_closed, true][step];

    const handleBack = () => {
        if (step > 0) setStep(step - 1);
        else navigate(-1);
    };

    const handleNext = () => {
        if (step < 4) setStep(step + 1);
        else handleConfirm();
    };

    const handleConfirm = async () => {
        if (!isAuthenticated) {
            toast({
                title: 'Masuk Diperlukan',
                description: 'Silakan masuk terlebih dahulu untuk menyelesaikan reservasi.',
            });
            navigate(`/login?returnTo=${encodeURIComponent('/booking')}`);
            return;
        }

        setSubmitting(true);
        try {
            const created = await createBooking({
                branchId: branch.id,
                serviceId: service.id,
                stylistId: stylist.id,
                bookingDate: date,
                bookingTime: time,
            });
            toast({
                title: 'Reservasi Berhasil!',
                description: `Nomor antrean ${created.queue_number} telah dibuat.`,
            });
            navigate('/tiket');
        } catch (err) {
            toast({
                title: 'Gagal membuat reservasi',
                description: err?.message || 'Terjadi kesalahan.',
                variant: 'destructive',
            });
            setSubmitting(false);
        }
    };

    const availableStylists = service
        ? stylists.filter((s) => {
              const branchMatch = !s.branch_id || !branch?.id || s.branch_id === branch.id;
              const categoryMatch = !s.categories?.length || s.categories.includes(service.category);
              return branchMatch && categoryMatch;
          })
        : stylists;

    const serviceCategories = ['all', ...new Set(services.map((s) => s.category).filter(Boolean))];
    const filteredServices = serviceCategory === 'all'
        ? services
        : services.filter((s) => s.category === serviceCategory);

    const unavailable = slotInfo.unavailable_slots || [];
    const summaryValue = [
        branch?.name,
        service?.name,
        stylist?.name,
        date ? `${formatDateLong(date).split(',')[0]}${time ? ` · ${time}` : ''}` : null,
    ][step];

    return (
        <div className="min-h-screen bg-background w-full max-w-3xl mx-auto flex flex-col">
            {/* Header */}
            <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/40 px-4 sm:px-6 pt-5 pb-3.5">
                <div className="flex items-center gap-3 mb-3.5">
                    <button
                        type="button"
                        onClick={handleBack}
                        aria-label="Kembali"
                        className="w-10 h-10 rounded-full bg-card border border-border/60 flex items-center justify-center hover:bg-muted transition-colors shrink-0"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Reservasi LAFEYA</p>
                        <h1 className="font-display text-lg sm:text-xl font-semibold leading-tight text-foreground truncate">
                            {stepLabels[step]}
                        </h1>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-secondary text-foreground/80 text-xs font-semibold shrink-0">
                        {step + 1} / 5
                    </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                    {stepLabels.map((label, i) => (
                        <div key={label} className="space-y-1">
                            <div
                                className={cn(
                                    'h-1.5 w-full rounded-full transition-all duration-500',
                                    i <= step ? 'bg-primary' : 'bg-border'
                                )}
                            />
                            <p
                                className={cn(
                                    'hidden sm:block text-[10px] text-center font-medium truncate',
                                    i === step ? 'text-primary font-semibold' : 'text-muted-foreground'
                                )}
                            >
                                {label}
                            </p>
                        </div>
                    ))}
                </div>
            </header>

            {/* Content */}
            <main className="flex-1 px-4 sm:px-6 py-5 pb-36">
                {loadingData ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="w-7 h-7 animate-spin text-primary" />
                    </div>
                ) : dataError ? (
                    <div className="p-4 rounded-2xl bg-destructive/10 text-destructive text-sm text-center my-8">
                        Gagal memuat data salon dari Supabase: {dataError}
                    </div>
                ) : (
                    <>
                        {/* Step 0: Branch */}
                        {step === 0 && (
                            <div className="space-y-3.5 animate-fade-in">
                                <p className="text-sm text-muted-foreground">Pilih cabang LAFEYA terdekat Anda.</p>
                                {branches.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-12">Belum ada cabang tersedia di database.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {branches.map((b) => (
                                            <button
                                                key={b.id}
                                                type="button"
                                                onClick={() => { setBranch(b); setStylist(null); setTime(null); }}
                                                className={cn(
                                                    'flex items-center gap-3.5 w-full h-full text-left p-3.5 sm:p-4 rounded-2xl border transition-all',
                                                    branch?.id === b.id
                                                        ? 'border-primary bg-primary/[0.04] soft-shadow'
                                                        : 'border-border/60 bg-card hover:border-primary/40'
                                                )}
                                            >
                                                <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                                                    <Image src={b.image} alt={b.name} fittingType="fill" className="w-full h-full object-cover" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-display text-sm font-semibold text-foreground truncate">{b.name}</h3>
                                                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">{b.address}</p>
                                                    {b.distance && (
                                                        <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-primary">
                                                            <MapPin className="w-3 h-3" />{b.distance}
                                                        </span>
                                                    )}
                                                </div>
                                                {branch?.id === b.id && (
                                                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                                                        <Check className="w-4 h-4" strokeWidth={3} />
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Step 1: Service */}
                        {step === 1 && (
                            <div className="space-y-3.5 animate-fade-in">
                                <p className="text-sm text-muted-foreground">Pilih layanan perawatan yang Anda inginkan.</p>
                                {serviceCategories.length > 2 && (
                                    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pb-1">
                                        {serviceCategories.map((cat) => (
                                            <button
                                                key={cat}
                                                type="button"
                                                onClick={() => setServiceCategory(cat)}
                                                className={cn(
                                                    'px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all',
                                                    serviceCategory === cat
                                                        ? 'bg-primary text-primary-foreground border-primary soft-shadow'
                                                        : 'bg-card text-foreground/75 border-border/50 hover:border-primary/40'
                                                )}
                                            >
                                                {cat === 'all' ? 'Semua Layanan' : cat}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                {services.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-12">Belum ada layanan tersedia di database.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {filteredServices.map((s) => (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => { setService(s); setStylist(null); }}
                                                className={cn(
                                                    'flex items-center gap-3.5 w-full h-full text-left p-3.5 sm:p-4 rounded-2xl border transition-all',
                                                    service?.id === s.id
                                                        ? 'border-primary bg-primary/[0.04] soft-shadow'
                                                        : 'border-border/60 bg-card hover:border-primary/40'
                                                )}
                                            >
                                                <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 relative">
                                                    <Image src={s.image} alt={s.name} fittingType="fill" className="w-full h-full object-cover" />
                                                    {s.bestSeller && (
                                                        <span className="absolute top-1 left-1 bg-accent text-accent-foreground text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full">
                                                            Best
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary/70 truncate">{s.category}</p>
                                                    <h3 className="font-display text-sm font-semibold text-foreground leading-snug line-clamp-1">{s.name}</h3>
                                                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDuration(s.duration)}</span>
                                                        <span className="flex items-center gap-1"><Star className="w-3 h-3 fill-accent text-accent" />{s.rating}</span>
                                                    </div>
                                                    <p className="font-display text-sm font-semibold text-primary mt-1.5">{formatRupiah(s.price)}</p>
                                                </div>
                                                {service?.id === s.id && (
                                                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                                                        <Check className="w-4 h-4" strokeWidth={3} />
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Step 2: Stylist */}
                        {step === 2 && (
                            <div className="space-y-3.5 animate-fade-in">
                                <p className="text-sm text-muted-foreground">Pilih stylist profesional untuk perawatan Anda.</p>
                                {availableStylists.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-10">Tidak ada stylist tersedia untuk kategori ini.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {availableStylists.map((st) => (
                                            <StylistCard
                                                key={st.id}
                                                stylist={st}
                                                selected={stylist?.id === st.id}
                                                onSelect={(selectedSt) => { setStylist(selectedSt); setTime(null); }}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Step 3: Date & Time */}
                        {step === 3 && (
                            <div className="animate-fade-in space-y-5">
                                {/* Ringkasan pilihan sebelumnya */}
                                <div className="bg-card rounded-2xl border border-border/50 p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Cabang</p>
                                        <p className="font-semibold text-foreground truncate mt-0.5">{branch?.name}</p>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Layanan</p>
                                        <p className="font-semibold text-foreground truncate mt-0.5">{service?.name}</p>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Stylist</p>
                                        <p className="font-semibold text-foreground truncate mt-0.5">{stylist?.name}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                                    {/* Kolom Tanggal & Kalender */}
                                    <section className="md:col-span-6 space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                                            Tanggal Reservasi
                                        </label>
                                        <SalonDatePicker
                                            value={date}
                                            onChange={(nextDate) => {
                                                setDate(nextDate);
                                                setTime(null);
                                            }}
                                        />
                                    </section>

                                    {/* Pilihan Jam Reservasi */}
                                    <section className="md:col-span-6 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                                                Jam Reservasi
                                            </label>
                                            {date && (
                                                <span className="text-xs font-medium text-primary truncate">
                                                    {formatDateLong(date).split(',')[0]}
                                                </span>
                                            )}
                                        </div>

                                        {!date ? (
                                            <div className="rounded-3xl border border-dashed border-border/70 bg-card/60 p-6 text-center text-xs text-muted-foreground min-h-[120px] flex items-center justify-center">
                                                Pilih tanggal terlebih dahulu untuk melihat ketersediaan jam.
                                            </div>
                                        ) : loadingSlots ? (
                                            <div className="rounded-3xl border border-border/50 bg-card p-8 flex justify-center">
                                                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                            </div>
                                        ) : slotInfo.is_closed ? (
                                            <div className="p-4 rounded-3xl bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center">
                                                {slotInfo.close_reason || 'Cabang atau stylist libur pada tanggal ini. Silakan pilih tanggal lain.'}
                                            </div>
                                        ) : (
                                            <div className="bg-card rounded-3xl border border-border/50 p-4 sm:p-5 space-y-3">
                                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                                    {timeSlots.map((t) => {
                                                        const isUnavailable = unavailable.includes(t);
                                                        const isSelected = time === t;
                                                        return (
                                                            <button
                                                                key={t}
                                                                type="button"
                                                                disabled={isUnavailable}
                                                                onClick={() => setTime(t)}
                                                                className={cn(
                                                                    'h-12 w-full rounded-2xl text-sm font-semibold border transition-all flex items-center justify-center gap-1.5',
                                                                    isSelected
                                                                        ? 'bg-primary text-primary-foreground border-primary soft-shadow'
                                                                        : isUnavailable
                                                                        ? 'bg-muted/60 text-muted-foreground/45 border-border/40 cursor-not-allowed line-through'
                                                                        : 'bg-background text-foreground border-border/60 hover:border-primary/50 hover:bg-primary/[0.04]'
                                                                )}
                                                            >
                                                                <Clock className="w-3.5 h-3.5 opacity-70" />
                                                                <span>{t}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/40 text-[11px] text-muted-foreground">
                                                    <span>WIB (Asia/Jakarta)</span>
                                                    <div className="flex items-center gap-3">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                                                            Dipilih
                                                        </span>
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <span className="w-2.5 h-2.5 rounded-full bg-muted-foreground/30" />
                                                            Penuh / Lewat
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </section>
                                </div>
                            </div>
                        )}

                        {/* Step 4: Confirmation */}
                        {step === 4 && (
                            <div className="animate-fade-in space-y-4 max-w-xl mx-auto">
                                <div className="text-center mb-2">
                                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent/15 mb-3">
                                        <Sparkles className="w-7 h-7 text-accent" strokeWidth={1.5} />
                                    </div>
                                    <h2 className="font-display text-xl font-semibold text-foreground">Konfirmasi Reservasi</h2>
                                    <p className="text-sm text-muted-foreground mt-1">Periksa detail reservasi Anda</p>
                                </div>

                                <div className="bg-card rounded-3xl border border-border/40 soft-shadow overflow-hidden">
                                    <div className="flex gap-3.5 p-4 border-b border-border/40">
                                        <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                                            <Image src={service?.image} alt={service?.name} fittingType="fill" className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary/70">{service?.category}</p>
                                            <h3 className="font-display text-base font-semibold text-foreground leading-snug">{service?.name}</h3>
                                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Clock className="w-3 h-3" />{formatDuration(service?.duration)}</p>
                                        </div>
                                    </div>
                                    <div className="divide-y divide-border/40">
                                        <div className="flex items-center gap-3 px-4 py-3.5">
                                            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
                                                {stylist?.image ? (
                                                    <Image src={stylist.image} alt={stylist.name} fittingType="fill" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full terracotta-gradient flex items-center justify-center text-white font-display text-xs font-semibold">
                                                        {(stylist?.name || '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0"><p className="text-[11px] text-muted-foreground">Stylist</p><p className="text-sm font-semibold text-foreground truncate">{stylist?.name}</p></div>
                                        </div>
                                        <div className="flex items-center gap-3 px-4 py-3.5">
                                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0"><Calendar className="w-4 h-4 text-primary" /></div>
                                            <div className="flex-1 min-w-0"><p className="text-[11px] text-muted-foreground">Jadwal</p><p className="text-sm font-semibold text-foreground">{formatDateLong(date)} · {time}</p></div>
                                        </div>
                                        <div className="flex items-center gap-3 px-4 py-3.5">
                                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0"><MapPin className="w-4 h-4 text-primary" /></div>
                                            <div className="flex-1 min-w-0"><p className="text-[11px] text-muted-foreground">Cabang</p><p className="text-sm font-semibold text-foreground">{branch?.name}</p><p className="text-xs text-muted-foreground">{branch?.address}</p></div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between px-4 py-3.5 bg-muted/30">
                                        <span className="text-sm font-medium text-foreground">Total Pembayaran</span>
                                        <span className="font-display text-xl font-semibold text-primary">{formatRupiah(service?.price)}</span>
                                    </div>
                                </div>
                                <p className="text-xs text-muted-foreground text-center px-4">Dengan mengonfirmasi, Anda akan menerima nomor antrean digital untuk check-in.</p>
                            </div>
                        )}
                    </>
                )}
            </main>

            {/* Bottom bar */}
            <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-3xl bg-card/95 backdrop-blur-xl border-t border-border/40 px-4 sm:px-6 py-4 pb-[max(env(safe-area-inset-bottom),1rem)] z-30">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        {step < 4 ? (
                            <>
                                <p className="text-[11px] text-muted-foreground">{stepLabels[step]} dipilih</p>
                                <p className="text-sm font-semibold text-foreground truncate">{summaryValue || '—'}</p>
                            </>
                        ) : (
                            <>
                                <p className="text-[11px] text-muted-foreground">Total Pembayaran</p>
                                <p className="font-display text-xl font-semibold text-primary">{formatRupiah(service?.price)}</p>
                            </>
                        )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {step > 0 && (
                            <button
                                type="button"
                                onClick={handleBack}
                                disabled={submitting}
                                className="px-4 sm:px-5 h-11 sm:h-12 rounded-full border border-border text-xs sm:text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors"
                            >
                                Kembali
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleNext}
                            disabled={!canNext || submitting}
                            className="px-6 sm:px-7 h-11 sm:h-12 rounded-full bg-primary text-primary-foreground text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-40"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : step < 4 ? 'Lanjutkan' : 'Konfirmasi'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
