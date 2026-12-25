'use client';

import { useEffect, useRef } from 'react';
import { useMotionAllowed } from '@/hooks/useMotionAllowed';
import { createTicker } from '@/utils/ticker';

interface AuroraTitleProps {
    greeting: string;
    name: string;
}

interface Letter {
    el: HTMLElement;
    /** Resting centre, relative to the title. */
    homeX: number;
    homeY: number;
    x: number;
    y: number;
    angle: number;
    squash: number;
    vx: number;
    vy: number;
    vAngle: number;
    vSquash: number;
    held: { x: number; y: number } | null;
}

const START_MS = 120;
const STEP_MS = 45;
const NEIGHBOUR_PULL = [0, 0.4, 0.15, 0.05];

/** One <span> per letter; the drop-in itself is CSS, so it runs before hydration. */
const letters = (text: string, first: number) =>
    text.split('').map((c, i) =>
        c === ' ' ? (
            ' '
        ) : (
            <span
                key={i}
                className="ch"
                style={
                    {
                        '--ch-delay': `${START_MS + (first + i) * STEP_MS}ms`,
                        '--ch-tilt': `${(i % 2 ? 1 : -1) * (6 + ((i * 37) % 9))}deg`,
                        '--i': i,
                        '--n': text.length
                    } as React.CSSProperties
                }
            >
                {c}
            </span>
        )
    );

/**
 * The hero title. Every letter sits on a spring: it leans away from the cursor,
 * can be dragged, hops when clicked or tapped, and tumbles as the hero scrolls
 * off. The loop stops as soon as the letters are still.
 */
const AuroraTitle: React.FC<AuroraTitleProps> = ({ greeting, name }) => {
    const live = useMotionAllowed();
    const ref = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        const title = ref.current;
        if (!title || !live) return;

        const hero = title.closest('section') ?? title;
        const timers: number[] = [];
        const offs: (() => void)[] = [];
        const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, at: 0 };
        let reach = 0;
        let scrolled = 0;

        const all: Letter[] = Array.from(title.querySelectorAll<HTMLElement>('.ch')).map(el => ({
            el, homeX: 0, homeY: 0,
            x: 0, y: 0, angle: 0, squash: 1,
            vx: 0, vy: 0, vAngle: 0, vSquash: 0,
            held: null
        }));

        const measure = () => {
            all.forEach(l => {
                l.homeX = l.el.offsetLeft + l.el.offsetWidth / 2;
                l.homeY = l.el.offsetTop + l.el.offsetHeight / 2;
            });
            reach = Math.max(90, parseFloat(getComputedStyle(title).fontSize) * 0.8);
        };

        const move = (l: Letter, i: number, dt: number, left: number, top: number) => {
            const odd = i % 2 ? 1 : -1;
            let toX = scrolled * (i % 9 - 4) * 16;
            // Up and away, so they never land on the line below.
            let toY = -scrolled * (15 + ((i * 53) % 75));
            let toAngle = scrolled * odd * (8 + ((i * 37) % 20));
            let fx = 0;
            let fy = 0;

            if (l.held) {
                toX = l.held.x;
                toY = l.held.y;
            } else {
                const heldAt = all.findIndex(o => o.held);
                const pull = heldAt < 0 ? 0 : NEIGHBOUR_PULL[Math.abs(heldAt - i)] ?? 0;
                if (pull) {
                    toX += all[heldAt].x * pull;
                    toY += all[heldAt].y * pull;
                }
                const dx = left + l.homeX + l.x - pointer.x;
                const dy = top + l.homeY + l.y - pointer.y;
                const dist = Math.hypot(dx, dy) || 1;
                if (heldAt < 0 && dist < reach) {
                    const near = 1 - dist / reach;
                    // A slow cursor nudges the letters aside, a quick swipe drags them along.
                    fx = (near * near * 9500 * dx) / dist + pointer.vx * 2.6 * near;
                    fy = (near * near * 5200 * dy) / dist + pointer.vy * 1.6 * near;
                }
            }

            const stiff = l.held ? 540 : 130;
            const damp = l.held ? 40 : 11;
            const ax = stiff * (toX - l.x) - damp * l.vx + fx;
            const ay = stiff * (toY - l.y) - damp * l.vy + fy;
            l.vx += ax * dt;
            l.vy += ay * dt;
            l.x += l.vx * dt;
            l.y += l.vy * dt;

            toAngle += Math.max(-16, Math.min(16, l.vx * 0.024));
            const aAngle = 140 * (toAngle - l.angle) - 12 * l.vAngle;
            l.vAngle += aAngle * dt;
            l.angle += l.vAngle * dt;

            // Stretch on the way up, squash on the way down.
            const toSquash = 1 - Math.max(-0.12, Math.min(0.1, l.vy * 0.00012));
            l.vSquash += (320 * (toSquash - l.squash) - 18 * l.vSquash) * dt;
            l.squash += l.vSquash * dt;

            return (
                Math.abs(l.vx) + Math.abs(l.vy) > 1 ||
                Math.abs(ax) + Math.abs(ay) > 30 ||
                Math.abs(l.vAngle) > 0.5 ||
                Math.abs(aAngle) > 8 ||
                Math.abs(l.vSquash) > 0.01
            );
        };

        const ticker = createTicker(dt => {
            const box = title.getBoundingClientRect();
            const steps = Math.max(1, Math.round(dt * 120));
            let moving = false;
            all.forEach((l, i) => {
                let busy = false;
                for (let n = 0; n < steps; n++) busy = move(l, i, dt / steps, box.left, box.top);
                moving = moving || busy;
                l.el.style.transform =
                    `translate3d(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px, 0) ` +
                    `rotate(${l.angle.toFixed(2)}deg) scale(${(2 - l.squash).toFixed(4)}, ${l.squash.toFixed(4)})`;
            });
            const fade = Math.max(0, 1 - dt * 7);
            pointer.vx *= fade;
            pointer.vy *= fade;
            return moving;
        });

        const hop = (at: number) => {
            all.forEach((l, i) => {
                const gap = Math.abs(i - at);
                if (gap > 2) return;
                timers.push(
                    window.setTimeout(() => {
                        l.vy -= [1150, 580, 260][gap];
                        l.vAngle += (i % 2 ? 1 : -1) * [240, 110, 60][gap];
                        ticker.kick();
                    }, gap * 70)
                );
            });
        };

        all.forEach((l, i) => {
            let from = { x: 0, y: 0, startX: 0, startY: 0, moved: false };

            const onDown = (e: PointerEvent) => {
                from = {
                    x: e.clientX - l.x, y: e.clientY - l.y,
                    startX: e.clientX, startY: e.clientY, moved: false
                };
                // Fingers scroll the page; only a mouse or pen picks letters up.
                if (e.pointerType === 'touch' || e.button > 0) return;
                l.held = { x: l.x, y: l.y };
                l.el.setPointerCapture(e.pointerId);
                ticker.kick();
            };
            const onDrag = (e: PointerEvent) => {
                if (!l.held) return;
                l.held = { x: e.clientX - from.x, y: e.clientY - from.y };
                if (Math.hypot(e.clientX - from.startX, e.clientY - from.startY) > 5) from.moved = true;
                ticker.kick();
            };
            const onDrop = () => {
                if (!l.held) return;
                l.held = null;
                ticker.kick();
            };
            const onClick = () => {
                if (!from.moved) hop(i);
            };

            l.el.addEventListener('pointerdown', onDown);
            l.el.addEventListener('pointermove', onDrag);
            l.el.addEventListener('pointerup', onDrop);
            l.el.addEventListener('pointercancel', onDrop);
            l.el.addEventListener('click', onClick);
            offs.push(() => {
                l.el.removeEventListener('pointerdown', onDown);
                l.el.removeEventListener('pointermove', onDrag);
                l.el.removeEventListener('pointerup', onDrop);
                l.el.removeEventListener('pointercancel', onDrop);
                l.el.removeEventListener('click', onClick);
                l.el.style.transform = '';
            });
        });

        const onPointer = (e: PointerEvent) => {
            if (e.pointerType === 'touch') return;
            const now = performance.now();
            const gap = Math.max(8, now - pointer.at);
            const limit = (v: number) => Math.max(-2500, Math.min(2500, v));
            if (gap < 120) {
                pointer.vx = limit(((e.clientX - pointer.x) / gap) * 1000);
                pointer.vy = limit(((e.clientY - pointer.y) / gap) * 1000);
            }
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.at = now;
            const box = title.getBoundingClientRect();
            const close =
                e.clientX > box.left - reach && e.clientX < box.right + reach &&
                e.clientY > box.top - reach && e.clientY < box.bottom + reach;
            if (close) ticker.kick();
        };

        const phone = matchMedia('(max-width: 640px)');
        const onScroll = () => {
            const box = hero.getBoundingClientRect();
            // On phones the title heads a CV and simply scrolls away with it.
            const next = phone.matches ? 0 : Math.max(0, Math.min(1, -box.top / (box.height * 0.85)));
            if (next === scrolled) return;
            scrolled = next;
            ticker.kick();
        };

        const onResize = () => {
            measure();
            onScroll();
        };

        onResize();
        document.fonts?.ready.then(measure);
        addEventListener('pointermove', onPointer, { passive: true });
        // capture: the scroll container varies per route (#main or the window)
        addEventListener('scroll', onScroll, { capture: true, passive: true });
        addEventListener('resize', onResize);

        return () => {
            ticker.stop();
            timers.forEach(id => window.clearTimeout(id));
            offs.forEach(off => off());
            removeEventListener('pointermove', onPointer);
            removeEventListener('scroll', onScroll, true);
            removeEventListener('resize', onResize);
        };
    }, [live]);

    return (
        <h1 ref={ref} className={live ? 'aurora-title live' : 'aurora-title'} aria-label={`${greeting} ${name}`}>
            <span aria-hidden="true">
                {letters(greeting, 0)}
                <br />
                <em>{letters(name, greeting.length)}</em>
            </span>
        </h1>
    );
};

export default AuroraTitle;
