/**
 * A small physics model for a tray of pills. Each pill is a stiff rod with round
 * ends: two points a fixed distance apart, moved by where they were a step ago
 * and then nudged until nothing overlaps. That keeps a heap stable without a
 * physics library. Units are pixels and seconds; y points down.
 */

const DT = 1 / 120;
const GRAVITY = 2400;
const PASSES = 8;
const MAX_MOVE = 18; // px per step: two pills closing in can't skip past each other
const BOUNCE = 0.36;
const REST_MOVE = 0.14; // px per step that still counts as lying still
const REST_STEPS = 36;

interface End {
    x: number;
    y: number;
    /** Where it was one step ago; the difference is its speed. */
    px: number;
    py: number;
    /** Speed going into the current step, for bounces. */
    vx: number;
    vy: number;
    floor: boolean;
    wall: boolean;
    touch: boolean;
}

export interface Pill {
    /** Radius of the round ends, and the distance between their centres. */
    r: number;
    len: number;
    a: End;
    b: End;
    live: boolean;
    /** Has fallen all the way in, so the lid now applies to it. */
    inside: boolean;
    /** Held by the pointer at `s` (0 = left end, 1 = right end). */
    held: { x: number; y: number; s: number } | null;
    /** How often it has tried to turn itself the right way up. */
    tries: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const end = (): End => ({
    x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, floor: false, wall: false, touch: false
});

export const pillAngle = (p: Pill) => Math.atan2(p.b.y - p.a.y, p.b.x - p.a.x);

/** Add to a pill's speed: px/s sideways and down, rad/s clockwise. */
const push = (p: Pill, vx: number, vy: number, spin: number) => {
    const angle = pillAngle(p);
    const sx = -Math.sin(angle) * spin * (p.len / 2);
    const sy = Math.cos(angle) * spin * (p.len / 2);
    p.a.px -= (vx - sx) * DT;
    p.a.py -= (vy - sy) * DT;
    p.b.px -= (vx + sx) * DT;
    p.b.py -= (vy + sy) * DT;
};

/** The point on a pill's axis nearest to an end: how far along it is, and the way there. */
const nearest = (e: End, q: Pill) => {
    const dx = q.b.x - q.a.x;
    const dy = q.b.y - q.a.y;
    const t = clamp(((e.x - q.a.x) * dx + (e.y - q.a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const nx = e.x - (q.a.x + dx * t);
    const ny = e.y - (q.a.y + dy * t);
    return { t, nx, ny, dist: Math.hypot(nx, ny) };
};

/**
 * Move one end of a pill out of another pill, sharing the push between them.
 * `through` means the end has gone past the other pill's axis, so the way out is
 * back the way it came.
 */
const separate = (e: End, r: number, q: Pill, through = false) => {
    const { t, dist, ...way } = nearest(e, q);
    const overlap = through ? Math.min(r + q.r + dist, 12) : r + q.r - dist;
    if (overlap <= 0) return;
    const flip = through ? -1 : 1;
    const nx = dist ? (way.nx / dist) * flip : 0;
    const ny = dist ? (way.ny / dist) * flip : -1;
    const share = overlap / (1 + (1 - t) * (1 - t) + t * t);
    e.x += nx * share;
    e.y += ny * share;
    q.a.x -= nx * share * (1 - t);
    q.a.y -= ny * share * (1 - t);
    q.b.x -= nx * share * t;
    q.b.y -= ny * share * t;
    e.touch = true;
    q.a.touch = true;
    q.b.touch = true;
};

const side = (p: End, q: End, r: End) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);

const crosses = (p: Pill, q: Pill) =>
    side(p.a, p.b, q.a) * side(p.a, p.b, q.b) < 0 && side(q.a, q.b, p.a) * side(q.a, q.b, p.b) < 0;

export const createPile = (width: number, height: number) => {
    let W = width;
    let H = height;
    let still = 0;
    const pills: Pill[] = [];

    const integrate = (p: Pill) => {
        const angle = pillAngle(p);
        const loose = !p.held && !p.a.touch && !p.b.touch;
        const spin = Math.atan2(p.b.py - p.a.py, p.b.px - p.a.px);
        let turn = angle - spin;
        if (turn > Math.PI) turn -= 2 * Math.PI;
        if (turn < -Math.PI) turn += 2 * Math.PI;
        // In the air a pill eases back to level, so its label lands readable.
        const righting = loose ? ((-angle * 34 - (turn / DT) * 5) * DT * DT * p.len) / 2 : 0;

        [p.a, p.b].forEach((e, i) => {
            let vx = (e.x - e.px) * 0.9985;
            let vy = (e.y - e.py) * 0.9985 + GRAVITY * DT * DT;
            const sign = i ? 1 : -1;
            vx += -Math.sin(angle) * righting * sign;
            vy += Math.cos(angle) * righting * sign;
            const speed = Math.hypot(vx, vy);
            if (speed > MAX_MOVE) {
                vx *= MAX_MOVE / speed;
                vy *= MAX_MOVE / speed;
            }
            e.px = e.x;
            e.py = e.y;
            e.x += vx;
            e.y += vy;
            e.vx = vx;
            e.vy = vy;
            e.floor = e.wall = e.touch = false;
        });
    };

    const constrain = (p: Pill) => {
        const { a, b, r } = p;
        if (p.held) {
            const { s, x, y } = p.held;
            const weight = (1 - s) * (1 - s) + s * s;
            const dx = (x - (a.x + (b.x - a.x) * s)) / weight;
            const dy = (y - (a.y + (b.y - a.y) * s)) / weight;
            a.x += dx * (1 - s);
            a.y += dy * (1 - s);
            b.x += dx * s;
            b.y += dy * s;
        }

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const fix = (dist - p.len) / dist / 2;
        a.x += dx * fix;
        a.y += dy * fix;
        b.x -= dx * fix;
        b.y -= dy * fix;

        [a, b].forEach(e => {
            if (e.y > H - r) {
                e.y = H - r;
                e.floor = true;
            }
            if (e.x < r || e.x > W - r) {
                e.x = clamp(e.x, r, W - r);
                e.wall = true;
            }
            if (p.inside && e.y < r) e.y = r;
        });
    };

    const settle = (e: End) => {
        if (e.floor) {
            // A slow landing just stops, which is what lets the heap come to rest.
            if (e.vy > 1.1) e.py = e.y + e.vy * BOUNCE;
            e.px += (e.x - e.px) * 0.16;
        }
        if (e.wall && Math.abs(e.vx) > 0.8) e.px = e.x + e.vx * BOUNCE;
        if (e.touch) {
            e.px += (e.x - e.px) * 0.05;
            e.py += (e.y - e.py) * 0.05;
        }
    };

    return {
        pills,
        dt: DT,

        add: (w: number, h: number) => {
            // One extra pixel all round leaves a hairline between neighbours.
            const r = h / 2 + 1;
            const pill: Pill = {
                r, len: Math.max(w + 2 - 2 * r, 1), a: end(), b: end(),
                live: false, inside: false, held: null, tries: 0
            };
            pills.push(pill);
            return pill;
        },

        resize: (w: number, h: number) => {
            W = w;
            H = h;
            still = 0;
        },

        /** Let a pill go from just above the tray. `at` is 0 (left) to 1 (right). */
        drop: (p: Pill, at: number, tilt: number, vx: number) => {
            const half = p.len / 2;
            const cx = p.r + half + clamp(at, 0, 1) * Math.max(0, W - 2 * p.r - p.len);
            const cy = -p.r - Math.abs(Math.sin(tilt)) * half;
            [p.a, p.b].forEach((e, i) => {
                const sign = i ? 1 : -1;
                e.x = e.px = cx + Math.cos(tilt) * half * sign;
                e.y = e.py = cy + Math.sin(tilt) * half * sign;
            });
            p.live = true;
            p.inside = false;
            p.tries = 0;
            push(p, vx, 260, 0);
            still = 0;
        },

        toss: (p: Pill, vx: number, vy: number, spin: number) => {
            p.tries = 0;
            push(p, vx, vy, spin);
            still = 0;
        },

        wake: () => {
            still = 0;
        },

        /** Advance one DT. Returns false once everything lies still. */
        step: () => {
            const live = pills.filter(p => p.live);
            live.forEach(integrate);

            for (let pass = 0; pass < PASSES; pass++) {
                for (let i = 0; i < live.length; i++) {
                    const p = live[i];
                    for (let j = i + 1; j < live.length; j++) {
                        const q = live[j];
                        const gap = Math.hypot(p.a.x + p.b.x - q.a.x - q.b.x, p.a.y + p.b.y - q.a.y - q.b.y) / 2;
                        if (gap > (p.len + q.len) / 2 + p.r + q.r) continue;
                        if (crosses(p, q)) {
                            // Squeezed into an X: pull out whichever end is
                            // least far through, and leave the rest for later.
                            const ends = [
                                { e: p.a, from: p, other: q },
                                { e: p.b, from: p, other: q },
                                { e: q.a, from: q, other: p },
                                { e: q.b, from: q, other: p }
                            ].sort((m, n) => nearest(m.e, m.other).dist - nearest(n.e, n.other).dist);
                            separate(ends[0].e, ends[0].from.r, ends[0].other, true);
                            continue;
                        }
                        separate(p.a, p.r, q);
                        separate(p.b, p.r, q);
                        separate(q.a, q.r, p);
                        separate(q.b, q.r, p);
                    }
                }
                live.forEach(constrain);
            }

            let moving = false;
            live.forEach(p => {
                settle(p.a);
                settle(p.b);
                if (!p.inside && p.a.y > p.r && p.b.y > p.r) p.inside = true;
                if (
                    p.held ||
                    Math.hypot(p.a.x - p.a.px, p.a.y - p.a.py) > REST_MOVE ||
                    Math.hypot(p.b.x - p.b.px, p.b.y - p.b.py) > REST_MOVE
                ) moving = true;
            });
            still = moving ? 0 : still + 1;
            if (still < REST_STEPS) return true;

            // Everything has landed. Anything standing up or upside down gets a
            // little hop to turn over, a few times at most.
            const wrong = live.filter(p => Math.abs(pillAngle(p)) > 1.2 && p.tries < 4);
            wrong.forEach(p => {
                p.tries++;
                push(p, (W / 2 - (p.a.x + p.b.x) / 2) * 1.2, -760, -Math.sign(pillAngle(p)) * 7);
            });
            if (wrong.length) still = 0;
            return wrong.length > 0;
        }
    };
};
