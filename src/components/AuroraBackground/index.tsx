'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import AuroraCanvas from '@/components/AuroraCanvas';
import AuroraCursor from '@/components/AuroraCursor';

// The backdrop steps back wherever something else deserves the attention: the
// playful title and skills on the home page, and articles and case studies.
const READING_ROUTE = /^\/(home|writing|projects)?(\/|$)/;

/**
 * On phones the home page, projects and writing read like a CV, on a plain
 * ground. The stylesheet hides the backdrop there from the first paint;
 * unmounting it also stops its loop.
 */
const usePlainGround = (reading: boolean) => {
    const [phone, setPhone] = useState(false);

    useEffect(() => {
        const mq = matchMedia('(max-width: 640px)');
        const update = () => setPhone(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    return phone && reading;
};

const AuroraBackground: React.FC = () => {
    const reading = READING_ROUTE.test(usePathname());
    const plain = usePlainGround(reading);

    // A class on <html> rather than component state: the canvas reads it per
    // frame, so navigating between a reading route and the rest eases over
    // instead of tearing the engine down and reshuffling every particle. Set
    // here, since the stylesheet needs it where there is no canvas too.
    // The pre-paint script in layout.tsx sets the same class on a hard load.
    useLayoutEffect(() => {
        document.documentElement.classList.toggle('reading', reading);
    }, [reading]);

    return (
        <>
            {!plain && (
                <>
                    <AuroraCanvas />
                    <div className="aurora-grain" aria-hidden="true" />
                    <div className="aurora-vignette" aria-hidden="true" />
                </>
            )}
            <AuroraCursor />
        </>
    );
};

export default AuroraBackground;
