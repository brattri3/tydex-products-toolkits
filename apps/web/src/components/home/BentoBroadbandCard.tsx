import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Sparkles } from 'lucide-react';
import { BroadbandHeroVisual } from './visuals/BroadbandHeroVisual';

export const BentoBroadbandCard: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate('/broadband');
    }
  };

  return (
    <div
      tabIndex={0}
      role="button"
      data-testid="bento-broadband"
      onClick={() => navigate('/broadband')}
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      className="group cursor-pointer relative overflow-hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-700/80 rounded-3xl p-6 sm:p-8 hover:border-teal/50 dark:hover:border-teal/40 transition-all duration-300 hover:shadow-2xl hover:shadow-teal/10 dark:hover:shadow-teal/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-dusty-900 dark:focus-visible:ring-offset-midnight-900 lg:col-span-8 md:col-span-2 col-span-1 flex flex-col justify-between select-none"
    >
      {/* Pointer-Tracking Ambient Radial Glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(550px circle at ${mousePos.x}px ${mousePos.y}px, rgba(0, 156, 215, 0.14), transparent 80%)`,
        }}
      />

      {/* Top Header & Content Area */}
      <div className="relative z-10 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between mb-6">
        <div className="flex-1 max-w-xl">
          {/* Badge */}
          <div
            data-testid="bento-broadband-badge"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal/10 border border-teal/20 text-teal-text dark:text-teal text-xs font-bold uppercase tracking-widest mb-3"
          >
            <Sparkles size={12} className="text-teal" />
            {t('home_bento_broadband_badge', 'Industrial Solver')}
          </div>

          {/* Title */}
          <h2
            data-testid="bento-broadband-title"
            className="text-2xl sm:text-3xl font-bold text-dusty-100 dark:text-white mb-2 group-hover:text-teal dark:group-hover:text-teal-text-dark transition-colors tracking-tight"
          >
            {t('home_bento_broadband_title', 'Broadband Studio')}
          </h2>

          {/* Description */}
          <p className="text-dusty-400 dark:text-midnight-400 text-sm leading-relaxed">
            {t(
              'home_bento_broadband_desc',
              'Wideband multi-plate rotator optimization with real-time Monte Carlo tolerance analysis and dispersion modeling.'
            )}
          </p>
        </div>

        {/* Micro-visual in header/right side */}
        <div className="w-full md:w-56 h-36 flex-shrink-0 bg-dusty-900/60 dark:bg-black/30 rounded-2xl border border-dusty-600/60 dark:border-midnight-700 p-2 flex items-center justify-center">
          <BroadbandHeroVisual />
        </div>
      </div>

      {/* Algorithmic Capability Tags */}
      <div className="relative z-10 flex flex-wrap gap-2 mb-6">
        <span
          data-testid="bento-tag"
          className="inline-flex items-center px-2.5 py-1 rounded-lg bg-dusty-700/80 dark:bg-midnight-700/80 text-dusty-300 dark:text-midnight-200 text-xs font-medium border border-dusty-600/50 dark:border-midnight-600/50"
        >
          {t('home_bento_broadband_tag_de', 'Range: 60–300 µm (1–5 THz)')}
        </span>
        <span
          data-testid="bento-tag"
          className="inline-flex items-center px-2.5 py-1 rounded-lg bg-dusty-700/80 dark:bg-midnight-700/80 text-dusty-300 dark:text-midnight-200 text-xs font-medium border border-dusty-600/50 dark:border-midnight-600/50"
        >
          {t('home_bento_broadband_tag_achromat', '3–5 Plate Stacks')}
        </span>
        <span
          data-testid="bento-tag"
          className="inline-flex items-center px-2.5 py-1 rounded-lg bg-dusty-700/80 dark:bg-midnight-700/80 text-dusty-300 dark:text-midnight-200 text-xs font-medium border border-dusty-600/50 dark:border-midnight-600/50"
        >
          {t('home_bento_broadband_tag_bootstrap', 'Accuracy: Δψ < 1°, Δχ < 0.01')}
        </span>
      </div>

      {/* Bottom Row: Tabular Metrics & Launch Action */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-dusty-700/80 dark:border-midnight-700/80">
        {/* Monospace Tabular Metrics */}
        <div className="flex flex-wrap items-center gap-6 text-xs text-dusty-400 dark:text-midnight-400">
          <div>
            <span className="text-dusty-500 dark:text-midnight-400 block text-[11px] font-medium">
              {t('home_bento_broadband_metric_rms', 'Spectral Range')}
            </span>
            <span
              data-testid="bento-metric-val"
              className="font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 font-bold text-sm"
            >
              {t('home_bento_broadband_val_rms', '1.0 – 5.0 THz')}
            </span>
          </div>

          <div className="h-6 w-px bg-dusty-700 dark:bg-midnight-700 hidden sm:block" />

          <div>
            <span className="text-dusty-500 dark:text-midnight-400 block text-[11px] font-medium">
              {t('home_bento_broadband_metric_bw', 'Target Retardation')}
            </span>
            <span
              data-testid="bento-metric-val"
              className="font-mono tabular-nums tracking-normal text-teal-text dark:text-teal font-bold text-sm"
            >
              {t('home_bento_broadband_val_bw', 'λ/4 (90°) & λ/2 (180°)')}
            </span>
          </div>

          <div className="h-6 w-px bg-dusty-700 dark:bg-midnight-700 hidden sm:block" />

          <div>
            <span className="text-dusty-500 dark:text-midnight-400 block text-[11px] font-medium">
              {t('home_bento_broadband_metric_speed', 'Substrate Material')}
            </span>
            <span
              data-testid="bento-metric-val"
              className="font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 font-bold text-sm"
            >
              {t('home_bento_broadband_val_speed', 'Z-cut Quartz')}
            </span>
          </div>
        </div>

        {/* Launch CTA */}
        <div
          data-testid="bento-broadband-launch"
          className="flex items-center gap-2 text-teal-text dark:text-teal font-bold text-sm tracking-tight group-hover:gap-3 transition-all"
        >
          <span>{t('home_bento_broadband_launch', 'Launch Broadband Studio')}</span>
          <ArrowRight
            size={18}
            className="transform group-hover:translate-x-0.5 transition-transform"
          />
        </div>
      </div>
    </div>
  );
};
