import React, { useState } from 'react';
import { cn } from '@/lib/utils';

export function Image({ src, alt = '', fittingType, className, fallback, ...props }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        if (fallback) return fallback;
        return (
            <div
                aria-label={alt}
                className={cn(
                    'w-full h-full bg-muted flex items-center justify-center text-muted-foreground/50 text-xs',
                    className
                )}
            />
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className={cn(fittingType === 'fill' && 'object-cover', className)}
            {...props}
        />
    );
}

export default Image;
