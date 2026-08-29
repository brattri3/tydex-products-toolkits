import { useState, useEffect } from 'react';

/**
 * Hook to detect if the current device is a touch-enabled device.
 * It combines media query check and direct touch capability checks.
 */
export const useTouchDevice = () => {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      // Primary check: window.matchMedia for pointer: coarse
      // (coarse means at least one pointer device is coarse, like a finger)
      const isCoarse =
        typeof window !== 'undefined' && window.matchMedia
          ? window.matchMedia('(pointer: coarse)').matches
          : false;

      // Secondary check: direct touch capability
      const hasTouchSupport = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

      // Small screen check often correlates with mobile touch usage in our UI context
      const isSmallScreen = window.innerWidth <= 1024; // Align with our lg breakpoint

      setIsTouch(isCoarse || (hasTouchSupport && isSmallScreen));
    };

    checkTouch();
    window.addEventListener('resize', checkTouch);

    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  return isTouch;
};
