'use client';

import React, { ReactNode, useState, useEffect, useRef, memo } from 'react';
import { SideMenu } from '@/components/SideMenu/SideMenu';
import { ListLayout } from '@/components/ListLayout/ListLayout';
import { usePathname } from 'next/navigation';

interface ClientLayoutProps {
  children: ReactNode;
  posts: any[];
}

const ClientLayout: React.FC<ClientLayoutProps> = ({ children, posts }) => {
  const [isListVisible, setIsListVisible] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  // Initialize minimize state based on pathname and localStorage
  const [isMinimized, setIsMinimized] = useState(() => {
    // Check localStorage first
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('listMenuManualState');
      if (stored !== null) {
        return stored === 'minimized';
      }
    }
    // Default behavior
    return pathname !== '/projects' && pathname !== '/writing';
  });

  const listRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleMinimizeChange = (minimized: boolean) => {
    setIsMinimized(minimized);
  };

  // Save scroll position on scroll
  useEffect(() => {
    const scrollContainer = listRef.current;
    if (!scrollContainer) return;

    const handleScroll = () => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('listMenuScrollPosition', String(scrollContainer.scrollTop));
      }
    };

    scrollContainer.addEventListener('scroll', handleScroll);
    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, []);

  // Restore scroll position when component mounts or pathname changes
  useEffect(() => {
    const scrollContainer = listRef.current;
    if (!scrollContainer) return;

    if (typeof window !== 'undefined') {
      const savedScrollPosition = localStorage.getItem('listMenuScrollPosition');
      if (savedScrollPosition) {
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          scrollContainer.scrollTop = parseInt(savedScrollPosition, 10);
        });
      }
    }
  }, [pathname]);

  // Close mobile menu and reset scroll position when pathname changes
  useEffect(() => {
    setIsMobileMenuOpen(false);

    // Reset scroll position to top on mobile to ensure navbar is visible
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname]);

  // Listen for mobile menu toggle events
  useEffect(() => {
    const handleToggleMobileMenu = () => {
      setIsMobileMenuOpen(prev => !prev);
    };

    window.addEventListener('toggleMobileMenu', handleToggleMobileMenu);
    return () => window.removeEventListener('toggleMobileMenu', handleToggleMobileMenu);
  }, []);

  useEffect(() => {
    if (contentRef.current) {
      const h1Element = contentRef.current.querySelector('h1');

      if (h1Element instanceof HTMLElement) {
        h1Element.tabIndex = -1;
        h1Element.classList.add('outline-none');
        h1Element.focus();
      } else {
        const focusableElement = contentRef.current.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (focusableElement instanceof HTMLElement) {
          focusableElement.focus();
        }
      }
    }
  }, [isListVisible, pathname]);

  return (
    <div className="flex relative">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        ref={listRef}
        className={`
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
          fixed lg:relative
          top-0 lg:top-auto
          left-0 lg:left-auto
          h-full lg:h-auto
          z-50 lg:z-auto
          lg:mt-[82px]
          transition-all duration-300 ease-in-out
          ${isMinimized ? "overflow-visible" : "overflow-hidden"}
        `}
        style={{
          width: isMinimized ? '80px' : '384px',
          minWidth: isMinimized ? '80px' : '384px',
          maxWidth: isMinimized ? '80px' : '384px',
          flexShrink: 0,
        }}
      >
        <SideMenu title="Projects" isInner onMinimizeChange={handleMinimizeChange}>
          <ListLayout list={posts} isMobile={false} />
        </SideMenu>
      </div>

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