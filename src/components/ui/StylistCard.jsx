import { Image } from '@/components/ui/image';
import { Star, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StylistCard({ stylist, selected, onSelect }) {
    const initials = (stylist.name || '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

    return (
        <button
            type="button"
            onClick={() => onSelect?.(stylist)}
            className={cn(
                'flex items-center gap-3.5 w-full h-full text-left p-3.5 sm:p-4 rounded-2xl border transition-all duration-300',
                selected ? 'border-primary bg-primary/[0.04] soft-shadow' : 'border-border/60 bg-card hover:border-primary/40'
            )}
        >
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                {stylist.image ? (
                    <Image src={stylist.image} alt={stylist.name} fittingType="fill" className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full terracotta-gradient flex items-center justify-center text-white font-display text-lg font-semibold">
                        {initials}
                    </div>
                )}
            </div>
            <div className="flex-1 min-w-0">
                <h3 className="font-heading text-sm font-semibold text-foreground truncate">{stylist.name}</h3>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{stylist.specialization}</p>
                <div className="flex items-center gap-1 mt-1.5">
                    <Star className="w-3 h-3 fill-accent text-accent" />
                    <span className="text-xs font-semibold text-foreground">{stylist.rating}</span>
                    <span className="text-xs text-muted-foreground">· {stylist.reviews} ulasan</span>
                </div>
            </div>
            {selected && (
                <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" strokeWidth={3} />
                </span>
            )}
        </button>
    );
}
