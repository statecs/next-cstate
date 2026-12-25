/**
 * An animation loop that only runs while something is moving. `step` gets the
 * seconds since the last frame and returns whether it wants another one; call
 * `kick` whenever something sets things in motion again.
 */
export const createTicker = (step: (dt: number) => boolean) => {
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
        // Capped, so a stalled tab resumes gently instead of in one big jump.
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
        last = now;
        raf = step(dt) ? requestAnimationFrame(tick) : 0;
    };

    return {
        kick: () => {
            if (raf) return;
            last = 0;
            raf = requestAnimationFrame(tick);
        },
        stop: () => {
            cancelAnimationFrame(raf);
            raf = 0;
        }
    };
};
