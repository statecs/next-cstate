import { flushSync } from 'react-dom';

/**
 * Applies a state update and lets whatever carries a `view-transition-name`
 * glide from its old place to its new one. Without support, or with motion
 * turned off, the update simply happens.
 */
export const morph = (update: () => void) => {
    const start = (document as { startViewTransition?: (update: () => void) => { ready: Promise<void> } })
        .startViewTransition;
    const still =
        document.documentElement.classList.contains('noanim') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!start || still) return update();
    // A quick second pick, or a hidden tab, skips the glide. The update still happens.
    start.call(document, () => flushSync(update)).ready.catch(() => {});
};
