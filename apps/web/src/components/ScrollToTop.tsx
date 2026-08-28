import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // Reset window/viewport scroll positions
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'auto',
    });

    // Handle any elements that might have internal scrolls
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
      document.documentElement.scrollLeft = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
      document.body.scrollLeft = 0;
    }
  }, [pathname]);

  return null;
};
