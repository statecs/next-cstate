'use client';

import { useEffect, useRef } from 'react';
import { useMotionAllowed } from '@/hooks/useMotionAllowed';
import { createTicker } from '@/utils/ticker';
import { createPile, pillAngle, type Pill } from './pile';

interface AuroraSkillPileProps {
    title: string;
    items: string[];
}

const spread = (amount: number) => (Math.random() - 0.5) * 2 * amount;

/**
 * The skills, dropped into their card as a heap of pills you can pick up, throw
 * or tap. With motion off, and in the phone's CV layout, they are a plain list.
 */
const AuroraSkillPile: React.FC<AuroraSkillPileProps> = ({ title, items }) => {
    const live = useMotionAllowed('(min-width: 641px)');
    const trayRef = useRef<HTMLUListElement>(null);
    const shakeRef = useRef<() => void>(() => {});

    useEffect(() => {
        const tray = trayRef.current;
        if (!tray || !live) return;

        const els = Array.from(tray.querySelectorAll<HTMLElement>('.aurora-chip'));
        const pile = createPile(tray.clientWidth, tray.clientHeight);
        const offs: (() => void)[] = [];
        let started = false;
        let clock = 0;
        let spare = 0;
        let dropped = 0;

        const draw = () => {
            pile.pills.forEach((p, i) => {
                if (!p.live) return;
                const el = els[i];
                const x = (p.a.x + p.b.x - el.offsetWidth) / 2;
                const y = (p.a.y + p.b.y - el.offsetHeight) / 2;
                el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${pillAngle(p).toFixed(4)}rad)`;
                el.style.opacity = '1';
            });
        };

        const ticker = createTicker(dt => {
            let moving = true;
            clock += dt;
            spare += dt;
            while (spare >= pile.dt) {
                spare -= pile.dt;
                if (dropped < els.length && clock > dropped * 0.13) {
                    pile.drop(pile.pills[dropped++], Math.random(), spread(0.35), spread(120));
                }
                moving = pile.step();
            }
            draw();
            return moving || dropped < els.length;
        });

        const start = () => {
            if (started) return;
            started = true;
            // Measured now rather than on mount: the web font has loaded by the
            // time the card is on screen, and it sets the pills' widths.
            pile.resize(tray.clientWidth, tray.clientHeight);
            els.forEach(el => pile.add(el.offsetWidth, el.offsetHeight));
            ticker.kick();
        };

        const toss = (p: Pill, power: number) => {
            if (!p.live) return;
            pile.toss(p, spread(420) * power, -(780 + Math.random() * 240) * power, spread(6));
            ticker.kick();
        };

        shakeRef.current = () => pile.pills.forEach(p => toss(p, 1.1));

        els.forEach((el, i) => {
            let from = { x: 0, y: 0, at: 0, moved: false };

            const at = (e: PointerEvent) => {
                const box = tray.getBoundingClientRect();
                return { x: e.clientX - box.left, y: e.clientY - box.top };
            };

            const onDown = (e: PointerEvent) => {
                const p = pile.pills[i];
                if (e.button > 0 || !p?.live) return;
                const { x, y } = at(e);
                const dx = p.b.x - p.a.x;
                const dy = p.b.y - p.a.y;
                const s = ((x - p.a.x) * dx + (y - p.a.y) * dy) / (dx * dx + dy * dy);
                p.held = { x, y, s: Math.max(0, Math.min(1, s)) };
                from = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
                el.setPointerCapture(e.pointerId);
                pile.wake();
                ticker.kick();
            };
            const onMove = (e: PointerEvent) => {
                const p = pile.pills[i];
                if (!p?.held) return;
                const { x, y } = at(e);
                p.held.x = Math.max(p.r, Math.min(tray.clientWidth - p.r, x));
                p.held.y = Math.max(p.r, Math.min(tray.clientHeight - p.r, y));
                if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) from.moved = true;
                pile.wake();
                ticker.kick();
            };
            const onUp = (e: PointerEvent) => {
                const p = pile.pills[i];
                if (!p?.held) return;
                p.held = null;
                p.tries = 0;
                const tapped = e.type === 'pointerup' && !from.moved && performance.now() - from.at < 350;
                if (tapped) toss(p, 1);
                pile.wake();
                ticker.kick();
            };

            el.addEventListener('pointerdown', onDown);
            el.addEventListener('pointermove', onMove);
            el.addEventListener('pointerup', onUp);
            el.addEventListener('pointercancel', onUp);
            offs.push(() => {
                el.removeEventListener('pointerdown', onDown);
                el.removeEventListener('pointermove', onMove);
                el.removeEventListener('pointerup', onUp);
                el.removeEventListener('pointercancel', onUp);
                el.style.transform = '';
                el.style.opacity = '';
            });
        });

        const io = new IntersectionObserver(
            entries => {
                if (!entries.some(e => e.isIntersecting)) return;
                io.disconnect();
                start();
            },
            { threshold: 0.4 }
        );
        io.observe(tray);

        const ro = new ResizeObserver(() => {
            if (!started) return;
            pile.resize(tray.clientWidth, tray.clientHeight);
            ticker.kick();
        });
        ro.observe(tray);

        return () => {
            io.disconnect();
            ro.disconnect();
            ticker.stop();
            offs.forEach(off => off());
            shakeRef.current = () => {};
        };
    }, [live, items]);

    return (
        <>
            <div className="aurora-side-head">
                <h3>{title}</h3>
                {live && (
                    <button type="button" className="aurora-shake" onClick={() => shakeRef.current()}>
                        Shake
                    </button>
                )}
            </div>
            <ul ref={trayRef} className={live ? 'aurora-chips live' : 'aurora-chips'}>
                {items.map(item => (
                    <li key={item} className="aurora-chip">{item}</li>
                ))}
            </ul>
        </>
    );
};

export default AuroraSkillPile;
