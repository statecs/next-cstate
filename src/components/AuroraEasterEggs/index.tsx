'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Small surprises for the curious. Nothing here runs until someone finds it:
 *  - type "fika", or tap the portrait five times: a coffee break
 *  - type "a11y": the page shows its headings, landmarks and controls
 *  - flip the theme back and forth: a remark about it
 * The console tells developers about the first two.
 */

const TAPS = 5;
const TAP_MS = 2500;
const FLIPS = 6;
const FLIP_MS = 6000;
const FIKA_MS = 6500;

const Cup = () => (
    <svg viewBox="0 0 32 32" width="100%" height="100%" fill="none">
        <path d="M23 13h2.5a3.5 3.5 0 0 1 0 7H22" stroke="#c9d3dc" strokeWidth="2" />
        <path d="M5 11h18v8a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="#fff" stroke="#c9d3dc" />
        <ellipse cx="14" cy="11.5" rx="8" ry="1.8" fill="#5b3a22" />
        <path d="M11 7c-1.5-1.5 1.5-2.5 0-4M17 7c-1.5-1.5 1.5-2.5 0-4" stroke="#94a1ae" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
);

/** A cinnamon bun, with pearl sugar. */
const Bun = () => (
    <svg viewBox="0 0 32 32" width="100%" height="100%" fill="none">
        <circle cx="16" cy="16" r="13" fill="#d0904f" />
        <path d="M16 16c0-2 3-2 3 1 0 4-7 4-7-1 0-7 11-7 11 1 0 9-16 9-16-1C7 9 12 6 17 6" stroke="#7d4a1e" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M11 9h.01M21 9h.01M9 20h.01M23 21h.01M16 25h.01M16 11h.01M25 14h.01" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
);

interface Treat {
    left: number;
    size: number;
    delay: number;
    time: number;
    spin: number;
}

const bake = (): Treat[] =>
    Array.from({ length: 18 }, (_, i) => ({
        left: (i + Math.random()) * (100 / 18),
        size: 30 + Math.random() * 22,
        delay: Math.random() * 1.8,
        time: 2.6 + Math.random() * 1.6,
        spin: (Math.random() - 0.5) * 540
    }));

const motionOff = () =>
    document.documentElement.classList.contains('noanim') || matchMedia('(prefers-reduced-motion: reduce)').matches;

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || !!target.closest('input, textarea, select'));

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

const describePage = () => {
    const seen = (selector: string) =>
        Array.from(document.querySelectorAll<HTMLElement>(`body ${selector}`)).filter(el => el.offsetParent !== null).length;
    const missing = document.querySelectorAll('body img:not([alt])').length;
    return [
        count(seen(':is(h1, h2, h3, h4)'), 'heading'),
        count(seen('a[href]'), 'link'),
        count(seen('button'), 'button'),
        missing ? `${count(missing, 'image')} without alt text` : 'every image has alt text or is marked decorative'
    ].join(', ');
};

let greeted = false;

const AuroraEasterEggs: React.FC = () => {
    const [note, setNote] = useState('');
    const [treats, setTreats] = useState<Treat[]>([]);
    const noteTimer = useRef(0);
    const treatTimer = useRef(0);
    const pathname = usePathname();

    const say = useCallback((text: string, ms = 5000) => {
        window.clearTimeout(noteTimer.current);
        setNote(text);
        if (ms) noteTimer.current = window.setTimeout(() => setNote(''), ms);
    }, []);

    const fika = useCallback(() => {
        say('Time for fika. The coffee is on me.', FIKA_MS);
        if (motionOff()) return;
        window.clearTimeout(treatTimer.current);
        setTreats(bake());
        treatTimer.current = window.setTimeout(() => setTreats([]), FIKA_MS);
    }, [say]);

    const xray = useCallback(
        (on: boolean) => {
            document.documentElement.classList.toggle('xray', on);
            if (on) say(`X-ray: ${describePage()}. Press Esc to go back.`, 0);
            else say('');
        },
        [say]
    );

    // What it says is about one page, so it ends with it.
    useEffect(() => () => {
        if (document.documentElement.classList.contains('xray')) xray(false);
    }, [pathname, xray]);

    useEffect(() => {
        let typed = '';
        let taps: number[] = [];
        let flips: number[] = [];
        const recent = (times: number[], ms: number) => [...times, Date.now()].filter(t => Date.now() - t < ms);
        const xrayOn = () => document.documentElement.classList.contains('xray');

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && xrayOn()) xray(false);
            if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || isTyping(e.target)) return;
            typed = (typed + e.key.toLowerCase()).slice(-4);
            if (typed === 'fika') fika();
            if (typed === 'a11y') xray(!xrayOn());
        };
        const onClick = (e: MouseEvent) => {
            if (!(e.target instanceof Element) || !e.target.closest('.aurora-avatar')) return;
            taps = recent(taps, TAP_MS);
            if (taps.length < TAPS) return;
            taps = [];
            fika();
        };
        const onTheme = () => {
            flips = recent(flips, FLIP_MS);
            if (flips.length < FLIPS) return;
            flips = [];
            say("Can't decide? I made both, and I can't either.");
        };

        document.addEventListener('keydown', onKey);
        document.addEventListener('click', onClick);
        document.addEventListener('cs:theme', onTheme);
        if (!greeted) {
            greeted = true;
            // eslint-disable-next-line no-console
            console.log(
                '%cHej!%c\nYou read the source. I like you already.\nNow type %cfika%c or %ca11y%c anywhere on the page.\nOr write to me: hej@cstate.se',
                'font: italic 32px Georgia, serif; color: #5b9fd8', '',
                'font-weight: bold', '', 'font-weight: bold', ''
            );
        }
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('click', onClick);
            document.removeEventListener('cs:theme', onTheme);
            document.documentElement.classList.remove('xray');
            window.clearTimeout(noteTimer.current);
            window.clearTimeout(treatTimer.current);
        };
    }, [fika, say, xray]);

    return (
        <>
            {/* Always there, so screen readers hear the note when it arrives. */}
            <div role="status" className="aurora-egg-note">
                {note && <p>{note}</p>}
            </div>
            {treats.length > 0 && (
                <div className="aurora-egg-treats" aria-hidden="true">
                    {treats.map((t, i) => (
                        <i
                            key={`${i}-${t.left}`}
                            style={
                                {
                                    left: `${t.left}%`,
                                    width: t.size,
                                    height: t.size,
                                    '--delay': `${t.delay}s`,
                                    '--time': `${t.time}s`,
                                    '--spin': `${t.spin}deg`
                                } as React.CSSProperties
                            }
                        >
                            {i % 2 ? <Bun /> : <Cup />}
                        </i>
                    ))}
                </div>
            )}
        </>
    );
};

export default AuroraEasterEggs;
