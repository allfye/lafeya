import { useToast } from '@/components/ui/use-toast';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Toaster() {
    const { toasts, dismiss } = useToast();

    if (!toasts.length) return null;

    return (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-full max-w-sm px-4 pointer-events-none">
            {toasts.map(({ id, title, description, variant, open }) => {
                if (open === false) return null;
                return (
                    <div
                        key={id}
                        role="status"
                        className={cn(
                            'pointer-events-auto relative flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-lg backdrop-blur-xl transition-all animate-slide-up',
                            variant === 'destructive'
                                ? 'bg-destructive text-destructive-foreground border-destructive/50'
                                : 'bg-card/95 text-foreground border-border/60 soft-shadow'
                        )}
                    >
                        <div className="grid gap-0.5">
                            {title && <p className="text-sm font-semibold leading-snug">{title}</p>}
                            {description && (
                                <p
                                    className={cn(
                                        'text-xs leading-relaxed',
                                        variant === 'destructive'
                                            ? 'text-destructive-foreground/90'
                                            : 'text-muted-foreground'
                                    )}
                                >
                                    {description}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => dismiss(id)}
                            aria-label="Tutup notifikasi"
                            className="rounded-full p-1 opacity-70 hover:opacity-100 transition-opacity shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
