import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { useSalonData } from '@/hooks/useSalonData';
import { fetchFavoriteIds, toggleFavoriteInDb } from '@/services/favoriteService';
import { logAndFormatError } from '@/lib/errorUtils';
import { formatRupiah, formatDuration } from '@/data/salonData';
import { Image } from '@/components/ui/image';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import ServiceCard from '@/components/ui/ServiceCard';
import { toast, dismissErrorToasts } from '@/components/ui/use-toast';
import { Search, SlidersHorizontal, X, Loader2, Clock, Star, Heart, ChevronRight, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const sortOptions = [
    { id: 'popular', label: 'Populer' },
    { id: 'price-low', label: 'Harga Terendah' },
    { id: 'price-high', label: 'Harga Tertinggi' },
    { id: 'duration', label: 'Tercepat' },
];

export default function Catalog() {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const { services, loading, error } = useSalonData();
    const [search, setSearch] = useState('');
    const [activeCat, setActiveCat] = useState('all');
    const [sort, setSort] = useState('popular');
    const [showSort, setShowSort] = useState(false);
    const [favoriteIds, setFavoriteIds] = useState([]);
    const [favoriteError, setFavoriteError] = useState('');
    const [detailService, setDetailService] = useState(null);
    const togglingIdsRef = useRef(new Set());

    const loadFavorites = useCallback(async () => {
        if (!isAuthenticated || !user?.id) {
            setFavoriteIds([]);
            setFavoriteError('');
            return;
        }
        try {
            setFavoriteError('');
            const ids = await fetchFavoriteIds(user.id);
            setFavoriteIds(ids);
            dismissErrorToasts();
        } catch (err) {
            const msg = logAndFormatError('FavoritesLoad', err, 'Gagal memuat daftar favorit.');
            setFavoriteError(msg);
            toast({
                key: 'favorites-load-error',
                title: 'Gagal Memuat Favorit',
                description: msg,
                variant: 'destructive',
            });
        }
    }, [isAuthenticated, user?.id]);

    useEffect(() => {
        loadFavorites();
    }, [loadFavorites]);

    const categories = useMemo(() => {
        const cats = [...new Set(services.map((s) => s.category).filter(Boolean))];
        return [{ id: 'all', name: 'Semua' }, ...cats.map((c) => ({ id: c, name: c }))];
    }, [services]);

    const handleReserve = (service) => {
        navigate(`/booking?service=${encodeURIComponent(service.name)}`);
    };

    const handleToggleFav = async (service) => {
        if (!isAuthenticated || !user?.id) {
            toast({
                key: 'auth-required-favorite',
                title: 'Masuk Diperlukan',
                description: 'Silakan masuk terlebih dahulu untuk menyimpan layanan favorit.',
            });
            navigate('/login?returnTo=/katalog');
            return;
        }

        if (togglingIdsRef.current.has(service.id)) return;
        togglingIdsRef.current.add(service.id);

        const currentlyFav = favoriteIds.includes(service.id);
        setFavoriteIds((prev) =>
            currentlyFav ? prev.filter((id) => id !== service.id) : [...new Set([...prev, service.id])]
        );

        try {
            await toggleFavoriteInDb(user.id, service.id, currentlyFav);
            setFavoriteError('');
            dismissErrorToasts();
            toast({
                key: `favorite-updated-${service.id}`,
                title: currentlyFav ? 'Dihapus dari Favorit' : 'Disimpan ke Favorit',
                description: service.name,
            });
        } catch (err) {
            setFavoriteIds((prev) =>
                currentlyFav ? [...new Set([...prev, service.id])] : prev.filter((id) => id !== service.id)
            );
            const msg = logAndFormatError('FavoritesToggle', err, 'Gagal menyimpan favorit.');
            setFavoriteError(msg);
            toast({
                key: 'favorites-toggle-error',
                title: 'Gagal Menyimpan Favorit',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            togglingIdsRef.current.delete(service.id);
        }
    };

    const filtered = useMemo(() => {
        let list = services.filter((s) => {
            const matchCat = activeCat === 'all' || s.category === activeCat;
            const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.description || '').toLowerCase().includes(search.toLowerCase());
            return matchCat && matchSearch;
        });
        if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price);
        else if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price);
        else if (sort === 'duration') list = [...list].sort((a, b) => a.duration - b.duration);
        return list;
    }, [search, activeCat, sort, services]);

    return (
        <div>
            <header className="sticky top-0 md:static z-30 bg-background/90 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none px-4 sm:px-6 pt-10 md:pt-2 pb-4 mb-2 animate-fade-in">
                <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">Katalog Layanan</h1>
                <p className="text-sm text-muted-foreground mt-0.5">Temukan perawatan sempurna untuk Anda</p>
            </header>

            <div className="px-4 sm:px-6">
                <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari layanan..."
                            className="w-full h-12 pl-10 pr-10 rounded-2xl bg-card border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary transition-all"
                        />
                        {search && (
                            <button type="button" onClick={() => setSearch('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowSort(!showSort)}
                        className="h-12 px-4 rounded-2xl bg-card border border-border/50 hidden md:inline-flex items-center justify-center gap-2 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors shrink-0"
                    >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                        {sortOptions.find((o) => o.id === sort)?.label}
                    </button>
                </div>

                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap mb-3 pb-1">
                    {categories.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => setActiveCat(c.id)}
                            className={cn(
                                'px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all border',
                                activeCat === c.id ? 'bg-primary text-primary-foreground border-primary soft-shadow' : 'bg-card text-foreground/70 border-border/50 hover:border-primary/40'
                            )}
                        >
                            {c.name}
                        </button>
                    ))}
                </div>

                <div className="flex items-center justify-between mb-4">
                    <p className="text-xs text-muted-foreground">{filtered.length} layanan ditemukan</p>
                    <button type="button" onClick={() => setShowSort(!showSort)} className="md:hidden flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        {sortOptions.find((o) => o.id === sort)?.label}
                    </button>
                </div>

                {showSort && (
                    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap mb-4 pb-1 animate-fade-in">
                        {sortOptions.map((o) => (
                            <button key={o.id} type="button" onClick={() => { setSort(o.id); setShowSort(false); }}
                                className={cn('px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all',
                                    sort === o.id ? 'bg-accent/15 text-accent border-accent/40' : 'bg-card text-muted-foreground border-border/50')}>
                                {o.label}
                            </button>
                        ))}
                    </div>
                )}

                {favoriteError && (
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-destructive/10 border border-destructive/25 text-xs text-destructive">
                        <span className="inline-flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{favoriteError}</span>
                        </span>
                        <button
                            type="button"
                            onClick={loadFavorites}
                            className="font-semibold underline hover:opacity-80"
                        >
                            Coba Lagi
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="w-7 h-7 animate-spin text-primary" />
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
                        <div className="p-4 rounded-2xl bg-destructive/10 text-destructive text-sm max-w-md">
                            Gagal memuat katalog dari Supabase: {error}
                        </div>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                            <Search className="w-7 h-7 text-muted-foreground" />
                        </div>
                        <h3 className="font-display text-lg font-semibold text-foreground">Tidak Ada Layanan</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                            {services.length === 0 ? 'Data layanan belum tersedia di database.' : 'Coba kata kunci atau kategori lain.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filtered.map((s) => (
                            <ServiceCard
                                key={s.id}
                                service={s}
                                isFavorite={favoriteIds.includes(s.id)}
                                onSelect={setDetailService}
                                onReserve={handleReserve}
                                onToggleFavorite={handleToggleFav}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Service Detail Modal */}
            <Dialog open={Boolean(detailService)} onOpenChange={(open) => { if (!open) setDetailService(null); }}>
                <DialogContent className="max-w-lg rounded-3xl p-0 overflow-hidden">
                    {detailService && (
                        <>
                            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
                                <Image
                                    src={detailService.image}
                                    alt={detailService.name}
                                    fittingType="fill"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                                {detailService.bestSeller && (
                                    <span className="absolute top-4 left-4 bg-accent text-accent-foreground text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-md">
                                        Best Seller
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleToggleFav(detailService)}
                                    className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-card/90 backdrop-blur flex items-center justify-center soft-shadow hover:scale-105 transition-transform"
                                    aria-label="Simpan favorit"
                                >
                                    <Heart className={cn('w-4 h-4', favoriteIds.includes(detailService.id) ? 'fill-primary text-primary' : 'text-foreground/75')} />
                                </button>
                            </div>
                            <div className="p-5 sm:p-6 space-y-4">
                                <DialogHeader>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                                        {detailService.category}
                                    </p>
                                    <DialogTitle className="font-display text-2xl font-semibold text-foreground leading-snug">
                                        {detailService.name}
                                    </DialogTitle>
                                </DialogHeader>

                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-foreground font-semibold">
                                        <Star className="w-3.5 h-3.5 fill-accent text-accent" />
                                        {detailService.rating}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-foreground font-semibold">
                                        <Clock className="w-3.5 h-3.5 text-primary" />
                                        {formatDuration(detailService.duration)}
                                    </span>
                                </div>

                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    {detailService.description || 'Perawatan salon premium LAFEYA dengan produk berkualitas dan ditangani stylist berpengalaman.'}
                                </p>

                                <DialogFooter className="flex-row items-center justify-between gap-3 pt-4 border-t border-border/50">
                                    <div>
                                        <p className="text-[11px] text-muted-foreground">Harga Layanan</p>
                                        <p className="font-display text-2xl font-semibold text-primary">
                                            {formatRupiah(detailService.price)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const selected = detailService;
                                            setDetailService(null);
                                            handleReserve(selected);
                                        }}
                                        className="h-11 px-6 rounded-full bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-primary/90 active:scale-95 transition-all"
                                    >
                                        <span>Reservasi</span>
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </DialogFooter>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
