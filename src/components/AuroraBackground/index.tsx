'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import AuroraCanvas, { READING_ROUTE } from '@/components/AuroraCanvas';
import AuroraCursor from '@/components/AuroraCursor';

/**
 * On phones the home page, projects and writing read like a CV, on a plain
 * ground. The stylesheet hides the backdrop there from the first paint;
 * unmounting it also stops its loop.
 */
const usePlainGround = () => {
    const pathname = usePathname();
    const [phone, setPhone] = useState(false);

    useEffect(() => {
        const mq = matchMedia('(max-width: 640px)');
        const update = () => setPhone(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    return phone && READING_ROUTE.test(pathname);
};

const AuroraBackground: React.FC = () => {
    const plain = usePlainGround();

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
