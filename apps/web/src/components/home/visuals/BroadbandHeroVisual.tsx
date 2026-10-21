import React from 'react';

interface BroadbandHeroVisualProps {
  className?: string;
}

export const BroadbandHeroVisual: React.FC<BroadbandHeroVisualProps> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 320 160"
        className="w-full h-full max-h-48 drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        vectorEffect="non-scaling-stroke"
      >
        <defs>
          {/* Radial glow for central target ellipse */}
          <radialGradient id="bb-teal-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#009CD7" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#009CD7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bb-beam-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <filter id="bb-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ambient background glow behind ellipses */}
        <ellipse cx="160" cy="80" rx="90" ry="55" fill="url(#bb-teal-glow)" />

        {/* Optical Axis Coordinate Grid */}
        <g
          className="stroke-dusty-600/40 dark:stroke-midnight-600/40"
          strokeWidth="1"
          strokeDasharray="3 3"
        >
          <line x1="40" y1="80" x2="280" y2="80" />
          <line x1="160" y1="20" x2="160" y2="140" />
          <circle
            cx="160"
            cy="80"
            r="45"
            strokeDasharray="2 4"
            className="stroke-dusty-600/20 dark:stroke-midnight-600/30"
          />
        </g>

        {/* Spectral Family of Polarization Ellipses across 0.1–3.0 THz */}
        {/* λ = 187 µm */}
        <ellipse
          cx="160"
          cy="80"
          rx="72"
          ry="38"
          transform="rotate(-28 160 80)"
          className="stroke-cyan-600/30 dark:stroke-cyan-400/20"
          strokeWidth="1.2"
        />

        {/* λ = 189 µm */}
        <ellipse
          cx="160"
          cy="80"
          rx="68"
          ry="35"
          transform="rotate(-25 160 80)"
          className="stroke-cyan-500/40 dark:stroke-cyan-400/30"
          strokeWidth="1.2"
        />

        {/* λ = 194 µm */}
        <ellipse
          cx="160"
          cy="80"
          rx="66"
          ry="32"
          transform="rotate(-18 160 80)"
          className="stroke-blue-500/40 dark:stroke-blue-400/30"
          strokeWidth="1.2"
        />

        {/* λ = 196 µm */}
        <ellipse
          cx="160"
          cy="80"
          rx="62"
          ry="28"
          transform="rotate(-15 160 80)"
          className="stroke-purple-500/40 dark:stroke-purple-400/30"
          strokeWidth="1.2"
        />

        {/* Target State Ellipse (Dashed Reference) */}
        <ellipse
          cx="160"
          cy="80"
          rx="64"
          ry="30"
          transform="rotate(-22.5 160 80)"
          className="stroke-purple-500/80 dark:stroke-purple-400/80"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Nominal / Design Center Ellipse (λ₀ = 191.5 µm - Bold Teal) */}
        <ellipse
          id="bb-nominal-path"
          cx="160"
          cy="80"
          rx="65"
          ry="31"
          transform="rotate(-22.5 160 80)"
          className="stroke-teal dark:stroke-teal-text-dark transition-all duration-300"
          strokeWidth="2.5"
          filter="url(#bb-glow)"
        />

        {/* Center Point Anchor */}
        <circle cx="160" cy="80" r="2.5" className="fill-teal dark:fill-teal-text-dark" />

        {/* Diamond Node at Ellipse Apex */}
        <polygon points="220,55 224,59 220,63 216,59" className="fill-teal dark:fill-cyan-300" />

        {/* Orbital Pulse Particle traversing along nominal beam path */}
        <circle r="3.5" className="fill-white shadow-lg" filter="url(#bb-glow)">
          <animateMotion
            dur="4s"
            repeatCount="indefinite"
            path="M 220,55 A 65,31 0 1,1 100,105 A 65,31 0 1,1 220,55"
          />
        </circle>

        {/* Axis & Retardation Annotations */}
        <text
          x="46"
          y="74"
          className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[9px] select-none"
        >
          -E_x
        </text>
        <text
          x="262"
          y="74"
          className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[9px] select-none"
        >
          +E_x
        </text>
        <text
          x="164"
          y="32"
          className="fill-dusty-400 dark:fill-midnight-400 font-mono text-[9px] select-none"
        >
          +E_y
        </text>
        <text
          x="215"
          y="48"
          className="fill-teal dark:fill-teal-text-dark font-mono text-[9px] font-bold select-none"
        >
          ψ = 45.0°
        </text>
      </svg>
    </div>
  );
};
