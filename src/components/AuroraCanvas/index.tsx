'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Also decides where phones get no backdrop at all, see AuroraBackground.
// The backdrop steps back wherever something else deserves the attention: the
// playful title and skills on the home page, and articles and case studies.
export const READING_ROUTE = /^\/(home|writing|projects)?(\/|$)/;

// Dark theme: ice blue / steel / teal / slate — cool aurora, no lavender/pink
export const STOPS_DARK: Array<[number, number, number]> = [
    [141, 192, 235],
    [63, 127, 191],
    [79, 208, 181],
    [122, 145, 168],
];

// Light theme: steel blue / navy / teal / slate — matches the graphite palette
export const STOPS_LIGHT: Array<[number, number, number]> = [
    [52, 104, 156],
    [29, 78, 126],
    [14, 124, 107],
    [100, 116, 139],
];

export const ramp = (stops: Array<[number, number, number]>, h: number): [number, number, number] => {
    h = (h % 1 + 1) % 1;
    const n = stops.length;
    const f = h * n;
    const i = Math.floor(f);
    const u = f - i;
    const a = stops[i % n];
    const b = stops[(i + 1) % n];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
};

const AuroraCanvas: React.FC = () => {
    const ref = useRef<HTMLCanvasElement>(null);
    const pathname = usePathname();

    // A class on <html> rather than component state: the render loop reads it
    // per frame, so navigating between a reading route and the rest eases over
    // instead of tearing the engine down and reshuffling every particle.
    // The pre-paint script in layout.tsx sets the same class on a hard load.
    useEffect(() => {
        document.documentElement.classList.toggle('reading', READING_ROUTE.test(pathname));
    }, [pathname]);

    useEffect(() => {
        const cv = ref.current;
        if (!cv) return;
        const ctx = cv.getContext('2d');
        if (!ctx) return;

        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const coarse = matchMedia('(pointer:coarse)').matches;

        let W = 0;
        let H = 0;
        let DPR = 1;
        let raf = 0;
        let running = false;
        let t = 0;
        let parts: { x: number; y: number; hue: number; sp: number }[] = [];
        let mx = -9999;
        let my = -9999;
        let active = false;
        let idle = 0;
        let burst: { x: number; y: number; power: number } | null = null;

        const init = () => {
            const dens = innerWidth < 560 ? 9000 : 5600;
            const n = Math.min(coarse ? 120 : 360, Math.round((innerWidth * innerHeight) / dens));
            parts = Array.from({ length: n }, () => ({
                x: Math.random() * W,
                y: Math.random() * H,
                hue: Math.random(),
                sp: 0.7 + Math.random() * 1.0,
            }));
        };

        const resize = () => {
            DPR = Math.min(devicePixelRatio || 1, coarse ? 1.6 : 1.5);
            W = cv.width = innerWidth * DPR;
            H = cv.height = innerHeight * DPR;
            cv.style.width = innerWidth + 'px';
            cv.style.height = innerHeight + 'px';
            init();
        };

        const setPointer = (x: number, y: number) => {
            mx = x * DPR;
            my = y * DPR;
            active = true;
            idle = 0;
        };

        const onMove = (e: PointerEvent) => {
            if (!running) return;
            setPointer(e.clientX, e.clientY);
        };
        const onDown = (e: PointerEvent) => {
            if (!running) return;
            burst = { x: e.clientX * DPR, y: e.clientY * DPR, power: 7.5 * DPR };
            setPointer(e.clientX, e.clientY);
        };

        addEventListener('pointermove', onMove, { passive: true });
        addEventListener('pointerdown', onDown, { passive: true });

        const isLightMode = () => document.documentElement.classList.contains('light');

        // What pulls the eye off a paragraph is long, bright, fast strokes. Calm
        // mode shortens the trails (heavier fade), thins and dims them, and slows
        // the drift — rather than just turning the whole canvas's opacity down,
        // which would leave the same distracting motion, only fainter.
        const isCalm = () => document.documentElement.classList.contains('reading');

        const fade = (a: number) => {
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = isLightMode() ? `rgba(238,241,244,${a})` : `rgba(6,10,16,${a})`;
            ctx.fillRect(0, 0, W, H);
        };

        const frame = () => {
            const light = isLightMode();
            const calm = isCalm();
            t += calm ? 0.0011 : 0.0019;
            fade(light ? (calm ? 0.32 : 0.14) : (calm ? 0.28 : 0.11));
            const AX = (0.5 + Math.cos(t * 0.7) * 0.3) * W;
            const AY = (0.5 + Math.sin(t * 0.9) * 0.27) * H;

            const stops = light ? STOPS_LIGHT : STOPS_DARK;
            ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
            const bc = ramp(stops, t * 0.06);
            const bg = ctx.createRadialGradient(AX, AY, 0, AX, AY, 0.42 * Math.min(W, H));
            bg.addColorStop(0, `rgba(${bc[0] | 0},${bc[1] | 0},${bc[2] | 0},${light ? (calm ? .003 : .005) : (calm ? .02 : .05)})`);
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            ctx.lineWidth = DPR * (light ? (calm ? 1.4 : 2.4) : (calm ? 0.9 : 1.1));
            const R = (coarse ? 120 : 155) * DPR;
            const hShift = t * 0.1;

            if (active) {
                idle++;
                if (idle > 90) active = false;
            }

            for (const p of parts) {
                const ang = (Math.sin(p.x * 0.0016 + t * 0.6) + Math.cos(p.y * 0.0016 - t * 0.4)) * Math.PI;
                const drift = calm ? 0.55 : 1;
                let vx = Math.cos(ang) * p.sp * DPR * drift;
                let vy = Math.sin(ang) * p.sp * DPR * drift;
                const adx = AX - p.x;
                const ady = AY - p.y;
                const ad = Math.hypot(adx, ady) || 1;
                vx += (adx / ad) * 0.22 * DPR * drift;
                vy += (ady / ad) * 0.22 * DPR * drift;
                if (active) {
                    const dx = p.x - mx;
                    const dy = p.y - my;
                    const d = Math.hypot(dx, dy);
                    if (d < R && d > 0) {
                        const f = (1 - d / R) * (calm ? 1.2 : 3.6);
                        vx += (dx / d) * f;
                        vy += (dy / d) * f;
                    }
                }
                if (burst && burst.power > 0.06) {
                    const dx = p.x - burst.x;
                    const dy = p.y - burst.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const RB = 340 * DPR;
                    if (d < RB) {
                        const f = burst.power * (1 - d / RB);
                        vx += (dx / d) * f;
                        vy += (dy / d) * f;
                    }
                }
                const ox = p.x;
                const oy = p.y;
                p.x += vx;
                p.y += vy;
                if (p.x < 0) p.x += W;
                else if (p.x > W) p.x -= W;
                if (p.y < 0) p.y += H;
                else if (p.y > H) p.y -= H;
                if (Math.abs(p.x - ox) < 60 * DPR && Math.abs(p.y - oy) < 60 * DPR) {
                    const c = ramp(stops, p.hue + hShift);
                    ctx.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${light ? (calm ? .13 : .38) : (calm ? 0.2 : .52)})`;
                    ctx.beginPath();
                    ctx.moveTo(ox, oy);
                    ctx.lineTo(p.x, p.y);
                    ctx.stroke();
                }
            }
            if (burst) {
                burst.power *= 0.9;
                if (burst.power < 0.06) burst = null;
            }
            ctx.globalCompositeOperation = 'source-over';
            if (running) raf = requestAnimationFrame(frame);
        };

        const staticWash = () => {
            ctx.clearRect(0, 0, W, H);
            ctx.globalCompositeOperation = isLightMode() ? 'source-over' : 'lighter';
            const blobs: Array<[number, number, number, number, number, number]> = isLightMode()
                ? [
                    [52, 104, 156, 0.14, 0.3, 0.32],
                    [100, 116, 139, 0.10, 0.72, 0.66],
                    [29, 78, 126, 0.10, 0.6, 0.2],
                    [14, 124, 107, 0.08, 0.2, 0.75],
                ]
                : [
                    [141, 192, 235, 0.26, 0.3, 0.32],
                    [63, 127, 191, 0.22, 0.72, 0.66],
                    [79, 208, 181, 0.16, 0.6, 0.2],
                    [122, 145, 168, 0.18, 0.2, 0.75],
                ];
            blobs.forEach(b => {
                const cx = b[4] * W;
                const cy = b[5] * H;
                const rad = 0.55 * Math.min(W, H);
                const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
                g.addColorStop(0, `rgba(${b[0]},${b[1]},${b[2]},${b[3]})`);
                g.addColorStop(1, `rgba(${b[0]},${b[1]},${b[2]},0)`);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(cx, cy, rad, 0, 6.28);
                ctx.fill();
            });
            ctx.globalCompositeOperation = 'source-over';
        };

        const motionOff = () =>
            reduce || document.documentElement.classList.contains('noanim');

        const start = () => {
            if (motionOff()) {
                // The still version of the same wash. Clearing instead left the
                // page with no background until AuroraNav's effect fired
                // cs:motion, which read as the backdrop popping in late.
                running = false;
                cancelAnimationFrame(raf);
                staticWash();
                return;
            }
            running = true;
            cancelAnimationFrame(raf);
            ctx.clearRect(0, 0, W, H);
            frame();
        };

        const stop = () => {
            running = false;
            cancelAnimationFrame(raf);
            staticWash();
        };

        const onResize = () => {
            resize();
            if (!running) staticWash();
        };

        const onMotion = (e: Event) => {
            const off = (e as CustomEvent<boolean>).detail;
            if (off) stop();
            else start();
        };

        // start() is the single gate on the motion preference, so a theme
        // change repaints in whichever form is current rather than animating.
        const onTheme = () => { resize(); start(); };

        resize();
        addEventListener('resize', onResize);
        document.addEventListener('cs:motion', onMotion);
        document.addEventListener('cs:theme', onTheme);
        start();

        return () => {
            running = false;
            cancelAnimationFrame(raf);
            removeEventListener('pointermove', onMove);
            removeEventListener('pointerdown', onDown);
            removeEventListener('resize', onResize);
            document.removeEventListener('cs:motion', onMotion);
            document.removeEventListener('cs:theme', onTheme);
        };
    }, []);

    return <canvas ref={ref} className="aurora-canvas" aria-hidden="true" />;
};

export default AuroraCanvas;
