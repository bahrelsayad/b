/* ══════════════════════════════════════════════════════════
   BICO — useScrollState Hook
   Tracks scroll position for header styling and scroll-to-top button.
   ══════════════════════════════════════════════════════════ */

import { useState, useEffect, useCallback } from 'react';

const HEADER_THRESHOLD = 50;
const SCROLL_TOP_THRESHOLD = 400;

export function useScrollState() {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Handle scroll events with threshold checks
  useEffect(() => {
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        // Use requestAnimationFrame for smooth performance
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          setHeaderScrolled(y > HEADER_THRESHOLD);
          setShowScrollTop(y > SCROLL_TOP_THRESHOLD);
          ticking = false;
        });
        ticking = true;
      }
    };

    // Check initial position
    onScroll();

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll to top with smooth behavior
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { headerScrolled, showScrollTop, scrollToTop };
}
