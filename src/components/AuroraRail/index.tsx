'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSelectedLayoutSegment } from 'next/navigation';
import { ChevronRight, Lock, SlidersHorizontal } from 'lucide-react';
import { useEntryLock } from '@/hooks/useEntryLock';
import { useMotionAllowed } from '@/hooks/useMotionAllowed';
import { cn } from '@/utils/helpers';
import { entrySlug, entryYear } from '@/utils/projectIndex';

/**
 * Whether the list is open lives in a class on <html>, put there before the
 * first paint by the script in the root layout. The server cannot know it.
 */
const OPEN_CLASS = 'rail-open';
const OPEN_KEY = 'listMenuManualState';

const ACCESS = new Map<string, (post: Post) => boolean>([
    ['Public', post => !!post.isPublic],
    ['Members', post => post.isPublic == null && post.isMembersOnly == null],
    ['Paid', post => !!post.isMembersOnly],
]);

/** "Focus Indicators: A Developer's Guide" goes by its first part here. */
const splitTitle = (title: string): [string, string] => {
    const at = title.indexOf(': ');
    return at === -1 ? [title, ''] : [title.slice(0, at), title.slice(at)];
};

const categoriesOf = (post: Post) => post.category?.split(',').map(c => c.trim()).filter(Boolean) ?? [];

interface AuroraRailProps {
    section: 'writing' | 'projects';
    posts: Post[];
}

/**
 * The section's entries beside the one being read, on wide screens. Folded it is
 * a dock of pictures with a preview for the one pointed at; open, the titles
 * slide out next to the same pictures. It sits in the section layout, so it
 * stays put while the entry next to it changes.
 */
const AuroraRail: React.FC<AuroraRailProps> = ({ section, posts }) => {
    const rail = useRef<HTMLElement>(null);
    const scroller = useRef<HTMLElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const pathname = usePathname();
    const entry = useSelectedLayoutSegment();
    const live = useMotionAllowed('(hover: hover) and (min-width: 1024px)');
    const isLocked = useEntryLock();

    const [open, setOpen] = useState(false);
    const [filtering, setFiltering] = useState(false);
    const [filter, setFilter] = useState<string | null>(null);
    // The row pointed at. It stays after the pointer leaves so the preview can fade out.
    const [spot, setSpot] = useState({ row: -1, y: 0, on: false });

    const filters = useMemo(
        () => [
            ...(section === 'writing' ? Array.from(ACCESS.keys()) : []),
            ...Array.from(new Set(posts.flatMap(categoriesOf))),
        ],
        [posts, section]
    );
    const shown = useMemo(
        () =>
            filter
                ? posts.filter(post => (section === 'writing' && ACCESS.get(filter)?.(post)) || categoriesOf(post).includes(filter))
                : posts,
        [posts, filter, section]
    );

    const current = shown.findIndex(post => entrySlug(post) === entry);
    const lit = spot.on ? spot.row : current;
    const preview = open ? undefined : shown[spot.row];

    useEffect(() => setOpen(document.documentElement.classList.contains(OPEN_CLASS)), []);

    const rest = useCallback(() => {
        setSpot(s => (s.on ? { ...s, on: false } : s));
        list.current?.querySelectorAll('li').forEach(li => li.style.removeProperty('--near'));
    }, []);

    const toggle = () => {
        const next = !open;
        document.documentElement.classList.toggle(OPEN_CLASS, next);
        try {
            localStorage.setItem(OPEN_KEY, next ? 'expanded' : 'minimized');
        } catch {
            // Private mode: it stays that way until the page is left.
        }
        setOpen(next);
        rest();
    };

    const pointAt = useCallback((row: number) => {
        const box = list.current?.children[row]?.getBoundingClientRect();
        const top = rail.current?.getBoundingClientRect().top ?? 0;
        if (box) setSpot({ row, y: box.top + box.height / 2 - top, on: true });
    }, []);

    /** Pictures swell the closer the pointer is, as in the Dock. */
    const swell = (e: React.PointerEvent) => {
        if (!live || e.pointerType !== 'mouse') return;
        list.current?.querySelectorAll('li').forEach(li => {
            const box = li.getBoundingClientRect();
            const distance = Math.abs(e.clientY - box.top - box.height / 2);
            li.style.setProperty('--near', Math.max(0, 1 - distance / 130).toFixed(3));
        });
    };

    // A new entry: put the preview away and bring its row into view.
    useEffect(() => {
        rest();
        rail.current?.style.setProperty('--read', '0');
        const row = list.current?.querySelector<HTMLElement>('[aria-current]')?.parentElement;
        const box = scroller.current;
        if (!row || !box) return;
        const above = row.offsetTop - box.scrollTop;
        if (above < 0 || above + row.offsetHeight * 2 > box.clientHeight) {
            box.scrollTop = row.offsetTop - box.clientHeight / 2;
        }
    }, [pathname, rest]);

    // The ring around the current picture fills as its page is read.
    useEffect(() => {
        const onScroll = (e: Event) => {
            const pane = e.target;
            if (!(pane instanceof HTMLElement) || !pane.classList.contains('aurora-pane-scroll')) return;
            const length = pane.scrollHeight - pane.clientHeight;
            rail.current?.style.setProperty('--read', length > 0 ? (pane.scrollTop / length).toFixed(3) : '0');
        };
        document.addEventListener('scroll', onScroll, { capture: true, passive: true });
        return () => document.removeEventListener('scroll', onScroll, { capture: true });
    }, []);

    // Escape puts the preview away without moving the pointer.
    useEffect(() => {
        if (!spot.on || open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && rest();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [spot.on, open, rest]);

    const onArrows = (e: React.KeyboardEvent) => {
        const links = Array.from(list.current?.querySelectorAll('a') ?? []);
        const at = links.indexOf(document.activeElement as HTMLAnchorElement);
        const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: links.length - 1 }[e.key];
        if (at === -1 || to === undefined) return;
        e.preventDefault();
        links[to]?.focus();
    };

    if (!entry || posts.length === 0) return null;

    const title = section === 'writing' ? 'Writing' : 'Projects';

    return (
        <aside
            ref={rail}
            className="aurora-rail"
            aria-label={`${title} list`}
            onPointerLeave={rest}
            onBlur={e => !e.currentTarget.contains(e.relatedTarget) && rest()}
        >
            <div className="aurora-rail-head">
                <p className="title" aria-hidden={!open}>
                    {title} <small>{shown.length}</small>
                </p>
                <button
                    type="button"
                    className="filter"
                    aria-label="Filter"
                    aria-expanded={filtering}
                    onClick={() => setFiltering(!filtering)}
                >
                    <SlidersHorizontal size={16} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    className={cn('fold', filter ? 'filtered' : '')}
                    aria-label={`${open ? 'Fold' : 'Open'} list${filter ? `, filtered by ${filter}` : ''}`}
                    onClick={toggle}
                >
                    <ChevronRight size={18} aria-hidden="true" />
                </button>
            </div>

            {filtering && (
                <div className="aurora-rail-filters" role="group" aria-label="Filter the list">
                    {filters.map(name => (
                        <button
                            key={name}
                            type="button"
                            aria-pressed={filter === name}
                            onClick={() => setFilter(filter === name ? null : name)}
                        >
                            {name}
                        </button>
                    ))}
                </div>
            )}

            <nav
                ref={scroller}
                aria-label={title}
                onPointerMove={swell}
                onKeyDown={onArrows}
                onScroll={() => spot.on && pointAt(spot.row)}
            >
                <i
                    className={cn('aurora-rail-glow', lit === -1 ? 'off' : '')}
                    style={{ '--at': Math.max(lit, 0) } as React.CSSProperties}
                    aria-hidden="true"
                />
                <ul ref={list}>
                    {shown.map((post, i) => {
                        const slug = entrySlug(post);
                        const [name, rest] = splitTitle(post.title);
                        return (
                            <li key={slug} style={{ '--i': i } as React.CSSProperties}>
                                <Link
                                    href={`/${section}/${slug}`}
                                    aria-current={i === current ? 'page' : undefined}
                                    title={rest && open ? post.title : undefined}
                                    onPointerEnter={() => pointAt(i)}
                                    onFocus={e => e.currentTarget.matches(':focus-visible') && pointAt(i)}
                                >
                                    <span className="pic" aria-hidden="true">
                                        {post.image ? (
                                            <Image src={post.image} alt="" width={96} height={96} sizes="48px" />
                                        ) : (
                                            <b>{post.title.charAt(0)}</b>
                                        )}
                                    </span>
                                    <span className="text">
                                        <span className="name">
                                            {name}
                                            {rest && <span className="sr-only">{rest}</span>}
                                        </span>
                                        {isLocked(post, section === 'writing') && (
                                            <Lock size={13} role="img" aria-label="Login required" />
                                        )}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                {shown.length === 0 && <p className="none">Nothing here yet.</p>}
            </nav>

            {/* The same link again, bigger, so neither the keyboard nor a screen reader needs it. */}
            {preview && (
                <Link
                    href={`/${section}/${entrySlug(preview)}`}
                    className={cn('aurora-rail-card', spot.on ? 'on' : '')}
                    style={{ '--y': `${spot.y}px` } as React.CSSProperties}
                    tabIndex={-1}
                    aria-hidden="true"
                >
                    <span className="in">
                        {preview.image && (
                            <Image key={preview.image} src={preview.image} alt="" width={560} height={350} sizes="280px" />
                        )}
                        <span className="name">{preview.title}</span>
                        <span className="meta">
                            {[entryYear(preview), ...categoriesOf(preview).slice(0, 2)].filter(Boolean).join(' · ')}
                        </span>
                    </span>
                </Link>
            )}
        </aside>
    );
};

export default AuroraRail;
