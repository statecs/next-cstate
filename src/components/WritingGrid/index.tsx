'use client';

import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import ShimmerImage from '@/components/ShimmerImage';
import TagFilter, { hasTag, tagsOf, topTags } from '@/components/TagFilter';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useMotionAllowed } from '@/hooks/useMotionAllowed';
import { morph } from '@/utils/morph';
import { cn, isCollectionNew } from '@/utils/helpers';
import { entrySlug, entryYear } from '@/utils/projectIndex';

interface WritingGridProps {
    posts: Post[];
    /** The opening words of the newest article. */
    intro?: string;
}

/**
 * The newest article with its picture, then the rest as a list by year. With a
 * mouse, the picture of the row pointed at floats along beside the pointer and
 * rolls on to the next one. Phones list every article as a plain row.
 */
const WritingGrid: React.FC<WritingGridProps> = ({ posts, intro }) => {
    const [tag, setTag] = useState<string | null>(null);
    // The row pointed at. The pictures load when the pointer first gets to the list.
    const [peek, setPeek] = useState<{ row: number; on: boolean } | null>(null);
    const float = useRef<HTMLDivElement>(null);
    const lastX = useRef(0);
    const settle = useRef(0);
    const live = useMotionAllowed('(hover: hover) and (min-width: 1024px)');

    const tags = useMemo(() => topTags(posts), [posts]);

    // Phones hide the filter, so it does not apply there: one set before turning
    // the phone upright would be stuck on.
    const phone = useIsMobile(641);
    const shown = useMemo(
        () => (phone || !tag ? posts : posts.filter(post => hasTag(post, tag))),
        [posts, tag, phone]
    );

    const [lead, ...rest] = shown;
    const years = useMemo(() => {
        const groups = new Map<string, { post: Post; row: number }[]>();
        shown.slice(1).forEach((post, row) => {
            const year = entryYear(post) ?? '';
            groups.set(year, [...(groups.get(year) ?? []), { post, row }]);
        });
        return Array.from(groups);
    }, [shown]);

    /** Keeps the picture beside the pointer, leaning the way it moves. */
    const follow = (e: React.PointerEvent) => {
        const el = float.current;
        if (!el || e.pointerType !== 'mouse') return;
        const right = e.clientX + 340 < window.innerWidth;
        const lean = Math.max(-9, Math.min(9, (e.clientX - lastX.current) * 0.6));
        lastX.current = e.clientX;
        // Clear of the bar at the top and the edge at the bottom.
        const y = Math.max(96, Math.min(window.innerHeight - 216, e.clientY - 100));
        const place = `translate(${e.clientX + (right ? 28 : -328)}px, ${y}px)`;
        el.style.transform = `${place} rotate(${lean}deg)`;
        window.clearTimeout(settle.current);
        settle.current = window.setTimeout(() => (el.style.transform = place), 90);
    };

    const leave = () => setPeek(p => p && { ...p, on: false });

    if (!lead) return <p className="py-16 text-[var(--aurora-muted)]">Nothing here yet.</p>;

    const row = (post: Post, extra?: { lead?: boolean; row?: number }) => (
        <Link
            href={`/writing/${entrySlug(post)}`}
            onPointerEnter={e => {
                if (!live || extra?.row === undefined || e.pointerType !== 'mouse') return;
                setPeek({ row: extra.row, on: true });
            }}
        >
            <span className="row-yr">{entryYear(post)}</span>
            {post.image && (
                <span className="aurora-post-media">
                    <ShimmerImage
                        src={post.image}
                        // Decorative: the title is right beside it.
                        alt=""
                        fill
                        loading={extra?.lead ? 'eager' : 'lazy'}
                        sizes={extra?.lead ? '(max-width: 1240px) 56vw, 660px' : '120px'}
                    />
                </span>
            )}
            <span className="aurora-post-text">
                {/* suppressHydrationWarning: "New" wears off with time, and the page is cached for a day. */}
                <h3 suppressHydrationWarning>
                    {post.title}
                    {isCollectionNew(post.date) && <small>New</small>}
                </h3>
                {extra?.lead && intro && post === posts[0] && <span className="aurora-post-intro">{intro}</span>}
                <span className="aurora-post-tags">
                    {[extra?.lead ? entryYear(post) : '', ...tagsOf(post).slice(0, extra?.lead ? 3 : 2)]
                        .filter(Boolean)
                        .join(' · ')}
                </span>
            </span>
        </Link>
    );

    const named = (post: Post) => ({ viewTransitionName: `entry-${entrySlug(post)}` }) as React.CSSProperties;

    return (
        <>
            <TagFilter
                tags={tags}
                active={tag}
                onPick={next => morph(() => setTag(next))}
                count={shown.length}
            />

            <div className="aurora-posts">
                <div className="aurora-post lead" style={named(lead)}>
                    {row(lead, { lead: true })}
                </div>

                <div className="aurora-years" onPointerMove={follow} onPointerLeave={leave}>
                    {years.map(([year, entries]) => (
                        <section key={year} className="aurora-year" aria-label={year}>
                            <h2 style={{ viewTransitionName: `year-${year || 'none'}` } as React.CSSProperties}>{year}</h2>
                            <ul>
                                {entries.map(({ post, row: at }) => (
                                    <li key={entrySlug(post)} className="aurora-post" style={named(post)}>
                                        {row(post, { row: at })}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>

            {/* On <body>, as the page's own entrance would otherwise hold it in place. */}
            {peek &&
                live &&
                createPortal(
                    <div ref={float} className={cn('aurora-peek', peek.on ? 'on' : '')} aria-hidden="true">
                        <div className="in">
                            <div className="reel" style={{ '--at': peek.row } as React.CSSProperties}>
                                {rest.map(post => (
                                    <span key={entrySlug(post)}>
                                        {post.image && (
                                            <Image src={post.image} alt="" width={600} height={400} sizes="300px" loading="eager" />
                                        )}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
};

export default WritingGrid;
