'use client';

import React, { ReactNode, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

interface ClientLayoutProps {
  children: ReactNode;
}

/** The pane an entry scrolls in, beside AuroraRail on wide screens. */
const ClientLayout: React.FC<ClientLayoutProps> = ({ children }) => {
  const pathname = usePathname();
  const contentRef = useRef<HTMLDivElement>(null);

  // Start every entry at the top, with focus on its title. After a click the
  // title is not there yet, or hidden behind the placeholder, so wait until it
  // shows, unless the reader moves on first.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    content.scrollTo({ top: 0, behavior: 'auto' });

    const from = document.activeElement;
    const focusTitle = () => {
      const title = Array.from(content.querySelectorAll('h1')).find(h1 => h1.getClientRects().length > 0);
      if (!title) return false;
      title.tabIndex = -1;
      title.classList.add('outline-none');
      if (document.activeElement === from || document.activeElement === document.body) {
        title.focus({ preventScroll: true });
      }
      return true;
    };
    if (focusTitle()) return;

    const arrival: MutationObserver = new MutationObserver(() => {
      if (focusTitle()) arrival.disconnect();
    });
    arrival.observe(content, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });
    return () => arrival.disconnect();
  }, [pathname]);

  return (
    <div className="aurora-entry flex relative">
      <div className="aurora-pane lg:bg-dots flex-1 mt-[70px] lg:mt-[82px] h-[calc(100vh-118px)] lg:h-[calc(100vh-82px)] overflow-hidden">
        <div
          ref={contentRef}
          className="aurora-pane-scroll lg:bg-dots flex-1 h-[calc(100vh-118px)] lg:h-[calc(100vh-82px)] overflow-scroll overscroll-y-contain"
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default ClientLayout;
