'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import ShimmerImage from '@/components/ShimmerImage';
import { cn } from '@/utils/helpers';

export interface AuroraProjectCardProps {
    href: string;
    title: string;
    year?: string;
    /** The rest of the quiet line under the title, after the year. */
    details?: string[];
    /** Cover image for the entry. */
    image?: string;
    /** Across the whole grid instead of one column. */
    wide?: boolean;
    /** Rise into view on the first visit. Off once the list has been filtered. */
    reveal?: boolean;
    style?: React.CSSProperties;
}

/** A picture and a title. Phones list these as rows of just the year and the title. */
const AuroraProjectCard: React.FC<AuroraProjectCardProps> = ({
    href,
    title,
    year,
    details = [],
    image,
    wide,
    reveal,
    style,
}) => {
    const ref = useRef<HTMLAnchorElement>(null);

    // The light on the picture follows the pointer, and the picture leans toward it.
    const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
        const el = ref.current;
        if (!el || e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
        if (
            document.documentElement.classList.contains('noanim') ||
            matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return;
        el.style.setProperty('--rx', `${((e.clientX - r.left) / r.width - 0.5) * (wide ? 2 : 4)}deg`);
        el.style.setProperty('--ry', `${(0.5 - (e.clientY - r.top) / r.height) * (wide ? 2 : 4)}deg`);
    };

    const onLeave = () => {
        ref.current?.style.setProperty('--rx', '0deg');
        ref.current?.style.setProperty('--ry', '0deg');
    };

    return (
        <Link
            ref={ref}
            href={href}
            className={cn('aurora-card', wide ? 'wide' : '', reveal ? 'aurora-reveal' : '')}
            suppressHydrationWarning
            style={style}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
        >
            <span className="media">
                {image && (
                    <ShimmerImage
                        src={image}
                        // Decorative: the title sits directly below, so naming
                        // the entry again only repeats it for a screen reader.
                        alt=""
                        fill
                        loading="lazy"
                        sizes={wide ? '(max-width: 1240px) 94vw, 1180px' : '(max-width: 1240px) 47vw, 580px'}
                    />
                )}
            </span>
            <span className="row-yr">{year}</span>
            <h3>{title}</h3>
            <span className="arr" aria-hidden="true">→</span>
            <span className="meta">{[year, ...details].filter(Boolean).join(' · ')}</span>
        </Link>
    );
};

export default AuroraProjectCard;
