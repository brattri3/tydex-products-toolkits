import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle } from 'lucide-react';

interface AppTooltipProps {
  text: string;
}

export const AppTooltip: React.FC<AppTooltipProps> = ({ text }) => {
  const [show, setShow] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (show && triggerRef.current) {
      const updateCoords = () => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const pad = 15;
        const tooltipHalfWidth = 160;

        let left = rect.left + rect.width / 2;

        left = Math.max(
          pad + tooltipHalfWidth,
          Math.min(left, window.innerWidth - pad - tooltipHalfWidth)
        );

        setCoords({
          top: rect.top,
          left: left,
        });
      };
      updateCoords();
      window.addEventListener('scroll', updateCoords, true);
      window.addEventListener('resize', updateCoords);
      return () => {
        window.removeEventListener('scroll', updateCoords, true);
        window.removeEventListener('resize', updateCoords);
      };
    }
  }, [show]);

  return (
    <div
      ref={triggerRef}
      className="inline-flex items-center justify-center cursor-help"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onClick={(e) => {
        e.stopPropagation();
        setShow(!show);
      }}
    >
      <HelpCircle className="w-3.5 h-3.5 text-dusty-400 hover:text-dusty-200 transition-colors" />
      {mounted &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              zIndex: 99999,
              pointerEvents: 'none',
            }}
          >
            <AnimatePresence>
              {show && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 0, x: '-50%' }}
                  animate={{ opacity: 1, scale: 1, y: -8, x: '-50%' }}
                  exit={{ opacity: 0, scale: 0.95, y: 0, x: '-50%' }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  style={{ transformOrigin: 'bottom center' }}
                  className="absolute bottom-0 w-max max-w-[220px] md:max-w-xs p-2 bg-midnight-700 border border-dusty-600 dark:border-midnight-600 text-white text-[11px] leading-tight rounded-md shadow-2xl text-center whitespace-pre-line text-balance left-1/2"
                >
                  <div className="relative text-left">{text}</div>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-t-midnight-700" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )}
    </div>
  );
};
