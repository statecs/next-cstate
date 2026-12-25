import { useEffect, useState } from 'react';

/**
 * Whether playful motion may run: neither the OS preference nor the nav's pause
 * button is against it. False on the server and the first render, so whatever
 * depends on it starts from its static layout. Pass a media query to also limit
 * it to the screens that have room for it.
 */
export const useMotionAllowed = (where = 'all') => {
    const [allowed, setAllowed] = useState(false);

    useEffect(() => {
        const reduce = matchMedia('(prefers-reduced-motion: reduce)');
        const screen = matchMedia(where);
        const update = () =>
            setAllowed(
                screen.matches && !reduce.matches && !document.documentElement.classList.contains('noanim')
            );

        update();
        reduce.addEventListener('change', update);
        screen.addEventListener('change', update);
        document.addEventListener('cs:motion', update);
        return () => {
            reduce.removeEventListener('change', update);
            screen.removeEventListener('change', update);
            document.removeEventListener('cs:motion', update);
        };
    }, [where]);

    return allowed;
};
