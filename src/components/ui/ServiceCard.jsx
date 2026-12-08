import { Image } from '@/components/ui/image';
import { Clock, Star, Heart } from 'lucide-react';
import { formatRupiah, formatDuration } from '@/data/salonData';
import { cn } from '@/lib/utils';

export default function ServiceCard({ service, onReserve, onSelect, onToggleFavorite, isFavorite = false, compact }) {
    const isClickable = Boolean(onSelect);
    return (
        <div
            onClick={isClickable ? () => onSelect(service) : undefined}
            role={isClickable ? 'button' : undefined}
            tabIndex={isClickable ? 0 : undefined}
            onKeyDown={isClickable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(service); } } : undefined}
            className={cn(
                'group bg-card rounded-3xl overflow-hidden border border-border/40 soft-shadow transition-all duration-300 hover:soft-shadow-lg flex flex-col h-full',
                isClickable && 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                compact ? 'w-60 shrink-0 snap-start' : 'w-full'
            )}
        >
            <div className={cn('relative overflow-hidden shrink-0', compact ? 'h-32' : 'h-44')}>
                <Image
                    src={service.image}
                    alt={service.name}
                    fittingType="fill"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                {service.bestSeller && (
                    <span className="absolute top-3 left-3 bg-accent text-accent-foreground text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md">
                        Best Seller
                    </span>
                )}
                {onToggleFavorite && (
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onToggleFavorite(service); }}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-card/85 backdrop-blur flex items-center justify-center shadow-sm transition-all hover:scale-110"
                        aria-label="Tambah favorit"
                    >
                        <Heart className={cn('w-4 h-4', isFavorite ? 'fill-primary text-primary' : 'text-foreground/70')} />
                    </button>
                )}
                {!onToggleFavorite && (
                    <span className="absolute top-3 right-3 bg-card/85 backdrop-blur text-foreground text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Star className="w-3 h-3 fill-accent text-accent" />
                        {service.rating}
                    </span>
                )}
                {onToggleFavorite && (
                    <span className="absolute bottom-3 right-3 bg-card/85 backdrop-blur text-foreground text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Star className="w-3 h-3 fill-accent text-accent" />
                        {service.rating}
                    </span>
                )}
            </div>
            <div className="p-4 sm:p-5 flex flex-col flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary/75 mb-1">{service.category}</p>
                <h3 className="font-heading text-[15px] font-semibold text-foreground leading-snug line-clamp-1">{service.name}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed min-h-[2.45rem]">{service.description}</p>
                <div className="flex items-center gap-1.5 mt-3 text-xs text-muted-foreground">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatDuration(service.duration)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-auto pt-3.5 border-t border-border/50">
                    <span className="font-heading text-lg font-semibold text-primary whitespace-nowrap">{formatRupiah(service.price)}</span>
                    {onReserve && (
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onReserve(service); }}
                            className="bg-primary text-primary-foreground text-xs font-semibold px-4 h-9 rounded-full hover:bg-primary/90 active:scale-95 transition-all shrink-0 inline-flex items-center justify-center"
                        >
                            Reservasi
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
