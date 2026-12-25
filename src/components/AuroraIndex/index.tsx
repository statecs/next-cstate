'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useEntryLock } from '@/hooks/useEntryLock';
import { useMotionAllowed } from '@/hooks/useMotionAllowed';
import { entrySlug, entryYear } from '@/utils/projectIndex';

/** Sent by the "All writing" and "All projects" pill (FloatingHeader). */
export const OPEN_INDEX = 'aurora:index';

const PILL = '.aurora-subnav-pill';

interface AuroraIndexProps {
    section: 'writing' | 'projects';
    posts: Post[];
}

/**
 * Everything in a section, over the whole screen, for reading widths without the
 * sidebar. The pill that opens it grows into the page and the entries drop in;
 * closing folds it back into the pill, over the entry that was picked. For that
 * it has to outlive the entry, so it sits in the section layout.
 */
const AuroraIndex: React.FC<AuroraIndexProps> = ({ section, posts }) => {
    const ref = useRef<HTMLDialogElement>(null);
    // Where the pill was, for when the page under it is still loading.
    const pill = useRef('inset(78px 55% 82% 14px round 20px)');
    const [picked, setPicked] = useState<string | null>(null);
    const pathname = usePathname();
    const live = useMotionAllowed();
    const isLocked = useEntryLock();

    /** The dialog cut to the outline of the pill. */
    const pillShape = useCallback(() => {
        const box = document.querySelector(PILL)?.getBoundingClientRect();
        const sheet = ref.current?.getBoundingClientRect();
        if (box?.width && sheet) {
            pill.current =
                `inset(${box.top}px ${sheet.width - box.right}px ${sheet.height - box.bottom}px ` +
                `${box.left}px round ${box.height / 2}px)`;
        }
        return pill.current;
    }, []);

    const open = useCallback(() => {
        const sheet = ref.current;
        if (!sheet || sheet.open) return;
        // Closing gives focus back to what had it, and Safari does not focus a tapped button.
        document.querySelector<HTMLElement>(PILL)?.focus({ preventScroll: true });
        sheet.showModal();
        sheet.scrollTop = 0;
        // The list itself rather than its first button, which would light up as if chosen.
        sheet.focus();
        if (live) {
            sheet.animate(
                [{ clipPath: pillShape() }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }],
                { duration: 560, easing: 'cubic-bezier(0.3, 0.9, 0.2, 1)' }
            );
        }
    }, [live, pillShape]);

    const close = useCallback(() => {
        const sheet = ref.current;
        if (!sheet?.open || sheet.classList.contains('closing')) return;

        const done = () => {
            sheet.close();
            sheet.classList.remove('closing');
            setPicked(null);
            // The pill that had focus went with the old page: start at the new title.
            const at = document.activeElement;
            if (at === document.body || sheet.contains(at)) {
                document.querySelector<HTMLElement>('.aurora-pane h1[tabindex]')?.focus({ preventScroll: true });
            }
        };
        if (!live) return done();

        sheet.classList.add('closing');
        const fold = sheet.animate(
            [{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: pillShape() }],
            { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.15, 1)', fill: 'forwards' }
        );
        fold.onfinish = () => {
            done();
            fold.cancel();
        };
    }, [live, pillShape]);

    useEffect(() => {
        window.addEventListener(OPEN_INDEX, open);
        return () => window.removeEventListener(OPEN_INDEX, open);
    }, [open]);

    // Stays up until the picked entry is there.
    useEffect(close, [pathname, close]);

    const title = section === 'writing' ? 'All writing' : 'All projects';

    return (
        <dialog
            ref={ref}
            className="aurora-sheet aurora-index"
            aria-label={title}
            tabIndex={-1}
            onCancel={e => {
                e.preventDefault();
                close();
            }}
        >
            <div className="aurora-index-bar">
                <button type="button" className="aurora-menu-btn close" aria-label="Close list" onClick={close}>
                    <i aria-hidden="true" />
                </button>
            </div>

            <h2>
                All <em>{section}.</em>
            </h2>

            <ul className={picked ? 'picked' : undefined}>
                {posts.map((post, i) => {
                    const href = `/${section}/${entrySlug(post)}`;
                    return (
                        <li key={href} style={{ '--i': Math.min(i, 9) } as React.CSSProperties}>
                            <Link
                                href={href}
                                aria-current={href === pathname ? 'page' : undefined}
                                className={href === picked ? 'chosen' : undefined}
                                onClick={e => {
                                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                                    if (href === pathname) close();
                                    else setPicked(href);
                                }}
                            >
                                <span className="yr">{entryYear(post)}</span>
                                <span className="name">
                                    {post.title}
                                    {isLocked(post, section === 'writing') && (
                                        <Lock size={15} role="img" aria-label="Login required" />
                                    )}
                                </span>
                                {post.image && <Image src={post.image} alt="" width={128} height={128} sizes="64px" />}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </dialog>
    );
};

export default AuroraIndex;
