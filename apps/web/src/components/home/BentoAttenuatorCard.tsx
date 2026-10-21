import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { AttenuatorHeroVisual } from './visuals/AttenuatorHeroVisual';

export const BentoAttenuatorCard: React.FC = () => {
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
      navigate('/attenuator');
    }
  };

  return (
    <div
      tabIndex={0}
      role="button"
      data-testid="bento-attenuator"
      onClick={() => navigate('/attenuator')}
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      className="group cursor-pointer relative overflow-hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-700/80 rounded-3xl p-6 sm:p-8 hover:border-amber-500/50 dark:hover:border-amber-400/40 transition-all duration-300 hover:shadow-2xl hover:shadow-amber-500/10 dark:hover:shadow-amber-400/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-dusty-900 dark:focus-visible:ring-offset-midnight-900 lg:col-span-4 md:col-span-1 col-span-1 flex flex-col justify-between select-none"
    >
      {/* Pointer-Tracking Ambient Radial Glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(450px circle at ${mousePos.x}px ${mousePos.y}px, rgba(245, 158, 11, 0.14), transparent 80%)`,
        }}
      />

      {/* Top Header */}
      <div className="relative z-10">
        {/* Menlo Systems Calibration Certification Badge */}
        <div
          data-testid="bento-attenuator-badge"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-bold uppercase tracking-widest mb-3"
        >
          <ShieldCheck size={13} className="text-amber-600 dark:text-amber-400" />
          {t('home_bento_attenuator_badge_menlo', 'Menlo Systems TeraK15 Calibrated')}
        </div>

        {/* Title */}
        <h2
          data-testid="bento-attenuator-title"
          className="text-xl sm:text-2xl font-bold text-dusty-100 dark:text-white mb-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors tracking-tight"
        >
          {t('home_bento_attenuator_title', 'Attenuator Studio')}
        </h2>

        {/* Description */}
        <p className="text-dusty-400 dark:text-midnight-400 text-sm leading-relaxed mb-4">
          {t(
            'home_bento_attenuator_desc',
            'Precision THz wire-grid attenuator control, dynamic range modeling, and inverse problem solver.'
          )}
        </p>
      </div>

      {/* Micro-Visual Visualization */}
      <div className="relative z-10 my-2 bg-dusty-900/60 dark:bg-black/30 rounded-2xl border border-dusty-600/60 dark:border-midnight-700 p-2 flex items-center justify-center h-32">
        <AttenuatorHeroVisual />
      </div>

      {/* Feature & Solver Readout Items */}
      <div className="relative z-10 space-y-2 my-4">
        <div
          data-testid="bento-feature"
          className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-dusty-700/60 dark:bg-midnight-700/60 text-xs border border-dusty-600/40 dark:border-midnight-600/40"
        >
          <span className="text-dusty-300 dark:text-midnight-300 font-medium">
            {t('home_bento_attenuator_conversion', 'Dynamic Range: 0 .. 60 dB')}
          </span>
          <span
            data-testid="bento-metric-val"
            className="font-mono tabular-nums tracking-normal text-amber-600 dark:text-amber-400 font-bold"
          >
            0.0001% .. 100%
          </span>
        </div>

        <div
          data-testid="bento-feature"
          className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-dusty-700/60 dark:bg-midnight-700/60 text-xs border border-dusty-600/40 dark:border-midnight-600/40"
        >
          <span className="text-dusty-300 dark:text-midnight-300 font-medium">
            {t('home_bento_attenuator_dyn_range', 'Uncertainty: ΔT < 1.5% (TDS)')}
          </span>
          <span
            data-testid="bento-metric-val"
            className="font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 font-bold"
          >
            Menlo TDS / FTIR
          </span>
        </div>

        <div
          data-testid="bento-feature"
          className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-dusty-700/60 dark:bg-midnight-700/60 text-xs border border-dusty-600/40 dark:border-midnight-600/40"
        >
          <span className="text-dusty-300 dark:text-midnight-300 font-medium text-[11px]">
            {t('home_bento_attenuator_detectors', 'Detectors: PCA (E-field) | Power (Bolometer)')}
          </span>
        </div>
      </div>

      {/* Launch CTA */}
      <div className="relative z-10 pt-3 border-t border-dusty-700/80 dark:border-midnight-700/80 flex items-center justify-between">
        <div
          data-testid="bento-attenuator-launch"
          className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-sm tracking-tight group-hover:gap-3 transition-all"
        >
          <span>{t('home_bento_attenuator_launch', 'Launch Attenuator Studio')}</span>
          <ArrowRight
            size={18}
            className="transform group-hover:translate-x-0.5 transition-transform"
          />
        </div>
      </div>
    </div>
  );
};
