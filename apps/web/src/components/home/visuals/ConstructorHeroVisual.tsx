import React from 'react';

interface ConstructorHeroVisualProps {
  className?: string;
}

export const ConstructorHeroVisual: React.FC<ConstructorHeroVisualProps> = ({ className = '' }) => {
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
          <linearGradient id="const-plate-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="const-plate-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="const-plate-grad-3" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C084FC" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#9333EA" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="const-ray-grad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#009CD7" />
            <stop offset="50%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
          <filter id="const-ray-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Optical Axis Ray (Before Plates) */}
        <line
          x1="20"
          y1="65"
          x2="60"
          y2="65"
          className="stroke-teal dark:stroke-cyan-400"
          strokeWidth="2.5"
          filter="url(#const-ray-glow)"
        />

        {/* Plate 1: Quartz Waveplate (θ₁ = 120°, d₁ = 1040 µm) */}
        <g transform="translate(60, 20)">
          {/* Isometric plate polygon */}
          <polygon
            points="0,35 25,10 25,65 0,90"
            fill="url(#const-plate-grad-1)"
            className="stroke-cyan-500/80 dark:stroke-cyan-400/80"
            strokeWidth="1.5"
          />
          {/* Plate side depth */}
          <polygon
            points="25,10 32,14 32,69 25,65"
            fill="url(#const-plate-grad-1)"
            className="stroke-cyan-600/60 dark:stroke-cyan-300/40"
            strokeWidth="1"
          />
          {/* Fast-axis marker line */}
          <line
            x1="5"
            y1="75"
            x2="20"
            y2="25"
            className="stroke-cyan-300 dark:stroke-cyan-200"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          <text
            x="-2"
            y="102"
            className="fill-cyan-600 dark:fill-cyan-300 font-mono text-[7.5px] font-bold"
          >
            #1 θ=120°
          </text>
        </g>

        {/* Optical Ray between Plate 1 and Plate 2 */}
        <line
          x1="92"
          y1="65"
          x2="120"
          y2="65"
          className="stroke-blue-500 dark:stroke-blue-400"
          strokeWidth="2"
          filter="url(#const-ray-glow)"
        />

        {/* Plate 2: Quartz Waveplate (θ₂ = 92°, d₂ = 1040 µm) */}
        <g transform="translate(120, 20)">
          <polygon
            points="0,35 25,10 25,65 0,90"
            fill="url(#const-plate-grad-2)"
            className="stroke-indigo-500/80 dark:stroke-indigo-400/80"
            strokeWidth="1.5"
          />
          <polygon
            points="25,10 32,14 32,69 25,65"
            fill="url(#const-plate-grad-2)"
            className="stroke-indigo-600/60 dark:stroke-indigo-300/40"
            strokeWidth="1"
          />
          {/* Fast-axis marker line (nearly vertical) */}
          <line
            x1="12"
            y1="82"
            x2="13"
            y2="18"
            className="stroke-indigo-300 dark:stroke-indigo-200"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          <text
            x="0"
            y="102"
            className="fill-indigo-600 dark:fill-indigo-300 font-mono text-[7.5px] font-bold"
          >
            #2 θ=92°
          </text>
        </g>

        {/* Optical Ray between Plate 2 and Plate 3 */}
        <line
          x1="152"
          y1="65"
          x2="180"
          y2="65"
          className="stroke-indigo-400 dark:stroke-purple-400"
          strokeWidth="2"
          filter="url(#const-ray-glow)"
        />

        {/* Plate 3: Quartz Waveplate (θ₃ = 172°, d₃ = 1040 µm) */}
        <g transform="translate(180, 20)">
          <polygon
            points="0,35 25,10 25,65 0,90"
            fill="url(#const-plate-grad-3)"
            className="stroke-purple-500/80 dark:stroke-purple-400/80"
            strokeWidth="1.5"
          />
          <polygon
            points="25,10 32,14 32,69 25,65"
            fill="url(#const-plate-grad-3)"
            className="stroke-purple-600/60 dark:stroke-purple-300/40"
            strokeWidth="1"
          />
          {/* Fast-axis marker line */}
          <line
            x1="22"
            y1="68"
            x2="3"
            y2="32"
            className="stroke-purple-300 dark:stroke-purple-200"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
          <text
            x="0"
            y="102"
            className="fill-purple-600 dark:fill-purple-300 font-mono text-[7.5px] font-bold"
          >
            #3 θ=172°
          </text>
        </g>

        {/* Output Ray */}
        <line
          x1="212"
          y1="65"
          x2="260"
          y2="65"
          className="stroke-purple-500 dark:stroke-purple-400"
          strokeWidth="2.5"
          filter="url(#const-ray-glow)"
        />
        {/* Output Arrow Tip */}
        <polygon points="260,65 252,60 252,70" className="fill-purple-500 dark:fill-purple-400" />

        {/* Floating Deterministic Formula Readout */}
        <g transform="translate(42, 4)">
          <rect
            width="196"
            height="18"
            rx="4"
            className="fill-white/90 dark:fill-midnight-900/90 stroke-dusty-600/40 dark:stroke-midnight-600/60"
            strokeWidth="0.8"
          />
          <text
            x="98"
            y="12"
            textAnchor="middle"
            className="fill-dusty-300 dark:fill-midnight-200 font-mono text-[8px] font-medium"
          >
            J_tot = ∏ R(-θ_k) · W(δ_k) · R(θ_k)
          </text>
        </g>
      </svg>
    </div>
  );
};
