import React from 'react';

interface AttenuatorHeroVisualProps {
  className?: string;
}

export const AttenuatorHeroVisual: React.FC<AttenuatorHeroVisualProps> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center select-none overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 280 130"
        className="w-full h-full max-h-36 drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        vectorEffect="non-scaling-stroke"
      >
        <defs>
          <linearGradient id="att-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
          </linearGradient>
          <filter id="att-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Grid and Axes */}
        <g
          className="stroke-dusty-600/30 dark:stroke-midnight-600/40"
          strokeWidth="1"
          strokeDasharray="3 3"
        >
          <line x1="30" y1="20" x2="260" y2="20" />
          <line x1="30" y1="65" x2="260" y2="65" />
          <line x1="30" y1="110" x2="260" y2="110" />
          <line x1="30" y1="20" x2="30" y2="110" strokeDasharray="none" />
          <line x1="145" y1="20" x2="145" y2="110" />
          <line x1="260" y1="20" x2="260" y2="110" strokeDasharray="none" />
        </g>

        {/* Shaded Area Under Malus Curve */}
        <path
          d="M 30,20 C 80,20 120,65 145,87.5 C 170,105 210,110 260,110 L 260,110 L 30,110 Z"
          fill="url(#att-area-grad)"
        />

        {/* Malus Transmission Curve T(alpha) = cos^4(alpha) */}
        <path
          d="M 30,20 C 80,20 120,65 145,87.5 C 170,105 210,110 260,110"
          className="stroke-amber-500 dark:stroke-amber-400"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Dynamic Operating Marker at alpha = 45 deg */}
        <g transform="translate(145, 87.5)">
          <circle r="9" className="fill-amber-500/20 dark:fill-amber-400/20" />
          <circle r="4" className="fill-amber-500 dark:fill-amber-400" filter="url(#att-glow)" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="22.5"
            className="stroke-amber-500/60 dark:stroke-amber-400/60"
            strokeDasharray="2 2"
          />
        </g>

        {/* Grid Axis Labels */}
        <text x="32" y="15" className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[8px]">
          100% (0 dB)
        </text>
        <text x="32" y="62" className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[8px]">
          50% (-3 dB)
        </text>
        <text x="32" y="106" className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[8px]">
          0% (-∞)
        </text>
        <text x="25" y="122" className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[8px]">
          0°
        </text>
        <text
          x="138"
          y="122"
          className="fill-amber-600 dark:fill-amber-400 font-mono text-[8px] font-bold"
        >
          45°
        </text>
        <text
          x="248"
          y="122"
          className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[8px]"
        >
          90°
        </text>

        {/* Floating Real-time Readout Badge inside SVG */}
        <g transform="translate(155, 30)">
          <rect
            width="95"
            height="26"
            rx="6"
            className="fill-white/90 dark:fill-midnight-900/90 stroke-amber-500/40 dark:stroke-amber-400/40"
            strokeWidth="1"
          />
          <text
            x="8"
            y="12"
            className="fill-dusty-400 dark:fill-midnight-300 font-sans text-[7.5px] font-medium"
          >
            OPERATING POINT
          </text>
          <text
            x="8"
            y="21"
            className="fill-amber-600 dark:fill-amber-400 font-mono text-[9px] font-bold"
          >
            -6.02 dB ↔ 25.0%
          </text>
        </g>
      </svg>
    </div>
  );
};
