'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutLink } from '@kinde-oss/kinde-auth-nextjs/components';
import AdminRefresh from '@/components/AdminRefresh';

interface AuroraMenuProps {
    links: { href: string; label: string }[];
    isActive: (href: string) => boolean;
    isLight: boolean;
    onToggleTheme: () => void;
    motionOff: boolean;
    onToggleMotion: () => void;
    isAuthenticated: boolean;
}

/**
 * The menu on phones: a button in the header that opens the pages as large
 * titles over the whole screen, with the settings the wide header has room for.
 * A modal <dialog>, so focus, Esc and the page behind it are the browser's job.
 */
const AuroraMenu: React.FC<AuroraMenuProps> = ({
    links, isActive, isLight, onToggleTheme, motionOff, onToggleMotion, isAuthenticated
}) => {
    const ref = useRef<HTMLDialogElement>(null);
    const pathname = usePathname();
    const [opened, setOpened] = useState(false);
    const close = () => ref.current?.close();
    /** The page already open is no navigation, so the menu has to go by itself. */
    const closeIfOn = (href: string) => href === pathname && close();
    const open = () => {
        setOpened(true);
        ref.current?.showModal();
        // The menu itself rather than its first button, which would light up as if chosen.
        ref.current?.focus();
    };

    // Stays up until the next page is there, so the old one never flashes past.
    useEffect(close, [pathname]);

    return (
        <>
            <button
                type="button"
                className="aurora-menu-btn"
                aria-label="Open menu"
                aria-haspopup="dialog"
                onClick={open}
            >
                <i aria-hidden="true" />
            </button>

            <dialog ref={ref} className="aurora-sheet aurora-menu" aria-label="Menu" tabIndex={-1}>
                <button type="button" className="aurora-menu-btn close" aria-label="Close menu" onClick={close}>
                    <i aria-hidden="true" />
                </button>

                <nav aria-label="Primary">
                    {links.map((link, i) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            aria-current={isActive(link.href) ? 'page' : undefined}
                            style={{ '--i': i } as React.CSSProperties}
                            onClick={() => closeIfOn(link.href)}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                <div className="aurora-menu-foot">
                    <button type="button" onClick={onToggleTheme}>
                        {isLight ? 'Dark mode' : 'Light mode'}
                    </button>
                    <button type="button" onClick={onToggleMotion}>
                        {motionOff ? 'Play animations' : 'Pause animations'}
                    </button>
                    {isAuthenticated && (
                        <>
                            <Link href="/dashboard" onClick={() => closeIfOn('/dashboard')}>Dashboard</Link>
                            <LogoutLink>Sign out</LogoutLink>
                            {/* Last, as it only turns up once the admin check is back. */}
                            {opened && <AdminRefresh plain onDone={close} />}
                        </>
                    )}
                </div>
            </dialog>
        </>
    );
};

export default AuroraMenu;
