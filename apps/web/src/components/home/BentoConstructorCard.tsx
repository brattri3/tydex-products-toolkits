import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Layers } from 'lucide-react';
import { ConstructorHeroVisual } from './visuals/ConstructorHeroVisual';

export const BentoConstructorCard: React.FC = () => {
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
      navigate('/constructor');
    }
  };

  return (
    <div
      tabIndex={0}
      role="button"
      data-testid="bento-constructor"
      onClick={() => navigate('/constructor')}
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      className="group cursor-pointer relative overflow-hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-700/80 rounded-3xl p-6 sm:p-8 hover:border-indigo-500/50 dark:hover:border-indigo-400/40 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10 dark:hover:shadow-indigo-400/5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-dusty-900 dark:focus-visible:ring-offset-midnight-900 lg:col-span-4 md:col-span-1 col-span-1 flex flex-col justify-between select-none"
    >
      {/* Pointer-Tracking Ambient Radial Glow */}
      <div
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(450px circle at ${mousePos.x}px ${mousePos.y}px, rgba(99, 102, 241, 0.14), transparent 80%)`,
        }}
      />

      {/* Top Header */}
      <div className="relative z-10">
        {/* Badge */}
        <div
          data-testid="bento-constructor-badge"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-bold uppercase tracking-widest mb-3"
        >
          <Layers size={13} className="text-indigo-600 dark:text-indigo-400" />
          {t('home_bento_constructor_badge', 'Optical CAD')}
        </div>

        {/* Title */}
        <h2
          data-testid="bento-constructor-title"
          className="text-xl sm:text-2xl font-bold text-dusty-100 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors tracking-tight"
        >
          {t('home_bento_constructor_title', 'Constructor Studio')}
        </h2>

        {/* Description */}
        <p className="text-dusty-400 dark:text-midnight-400 text-sm leading-relaxed mb-4">
          {t(
            'home_bento_constructor_desc',
            'Custom hardware setup builder and matrix optics designer for multi-plate crystal quartz configurations.'
          )}
        </p>
      </div>

      {/* Micro-Visual Visualization */}
      <div className="relative z-10 my-2 bg-dusty-900/60 dark:bg-black/30 rounded-2xl border border-dusty-600/60 dark:border-midnight-700 p-2 flex items-center justify-center h-32">
        <ConstructorHeroVisual />
      </div>

      {/* Feature & Hardware Capability Items */}
      <div className="relative z-10 space-y-2 my-4">
        <div
          data-testid="bento-feature"
          className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-dusty-700/60 dark:bg-midnight-700/60 text-xs border border-dusty-600/40 dark:border-midnight-600/40"
        >
          <span className="text-dusty-300 dark:text-midnight-300 font-medium">
            {t('home_bento_constructor_badge_plates', 'Thicknesses: 100 .. 3000 µm (step 1 µm)')}
          </span>
          <span
            data-testid="bento-metric-val"
            className="font-mono tabular-nums tracking-normal text-indigo-600 dark:text-indigo-300 font-bold"
          >
            N = 1..10
          </span>
        </div>

        <div
          data-testid="bento-feature"
          className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-dusty-700/60 dark:bg-midnight-700/60 text-xs border border-dusty-600/40 dark:border-midnight-600/40"
        >
          <span className="text-dusty-300 dark:text-midnight-300 font-medium">
            {t('home_bento_constructor_jones_math', 'Jones 2x2 + Mueller 4x4 Matrices')}
          </span>
          <span
            data-testid="bento-metric-val"
            className="font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 font-bold"
          >
            OPUS / LabVIEW
          </span>
        </div>
      </div>

      {/* Launch CTA */}
      <div className="relative z-10 pt-3 border-t border-dusty-700/80 dark:border-midnight-700/80 flex items-center justify-between">
        <div
          data-testid="bento-constructor-launch"
          className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-sm tracking-tight group-hover:gap-3 transition-all"
        >
          <span>{t('home_bento_constructor_launch', 'Open Constructor')}</span>
          <ArrowRight
            size={18}
            className="transform group-hover:translate-x-0.5 transition-transform"
          />
        </div>
      </div>
    </div>
  );
};
