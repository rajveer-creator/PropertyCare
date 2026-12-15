import { useEffect, useState } from 'react';

/**
 * Tracks vertical window scroll offset for sticky navigation effects.
 * @param {number} threshold - Scroll threshold in pixels.
 * @returns {boolean} True when scrolled past the threshold.
 */
export function useScrollPosition(threshold = 20) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > threshold);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [threshold]);

  return isScrolled;
}
