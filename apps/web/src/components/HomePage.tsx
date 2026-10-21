import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Header } from './Header';
import { BentoBroadbandCard } from './home/BentoBroadbandCard';
import { BentoAttenuatorCard } from './home/BentoAttenuatorCard';
import { BentoConstructorCard } from './home/BentoConstructorCard';
import { BentoPlatformStrip } from './home/BentoPlatformStrip';
import { BentoAccessTiersSection } from './home/BentoAccessTiersSection';

export const HomePage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col min-h-screen bg-dusty-900 dark:bg-midnight-900 transition-colors duration-300">
      <Header />

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12 max-w-7xl mx-auto w-full">
        {/* Top Hero Branding Zone */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-8 sm:mb-12 max-w-3xl"
        >
          {/* Hero Branding Badge */}
          <div
            data-testid="hero-badge"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal/10 border border-teal/20 text-teal-text dark:text-teal text-xs font-bold uppercase tracking-widest mb-4"
          >
            <span className="w-2 h-2 rounded-full bg-teal animate-pulse" />
            {t('home_hero_badge', 'Industrial Polarization Suite • 2026 Edition')}
          </div>

          {/* Hero Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-dusty-100 dark:text-white mb-4 sm:mb-6 tracking-tight">
            {t('home_hero_title', 'Precision THz Optics & Polarization Hub')}
          </h1>

          {/* Hero Subtitle */}
          <p
            data-testid="hero-subtitle"
            className="text-base sm:text-lg text-dusty-400 dark:text-midnight-400 max-w-2xl mx-auto leading-relaxed"
          >
            {t(
              'home_hero_subtitle',
              'A high-precision scientific engineering platform for simulation, inverse optimization, and hardware calibration of TYDEX multi-plate polarization devices.'
            )}
          </p>
        </motion.div>

        {/* 4-Cell Bento Grid Topology */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 w-full"
        >
          {/* Cell 1: Featured Hero Card (Broadband Studio) */}
          <BentoBroadbandCard />

          {/* Cell 2: Hardware-Calibrated Card (Attenuator Studio) */}
          <BentoAttenuatorCard />

          {/* Cell 3: Optical CAD Card (Constructor Studio) */}
          <BentoConstructorCard />

          {/* Cell 4: Platform Engineering Specifications Strip */}
          <BentoPlatformStrip />
        </motion.div>

        {/* Evaluation Demo Mode & Industrial Access Tiers */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full"
        >
          <BentoAccessTiersSection />
        </motion.div>

        {/* Footer Metadata */}
        <motion.footer
          data-testid="landing-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 sm:mt-16 text-center"
        >
          <p className="text-xs text-dusty-400 dark:text-midnight-400 font-medium uppercase tracking-widest">
            {t('home_footer_copyright', 'TYDEX Optics & Spectroscopy • Terahertz Platform 2026')}
          </p>
        </motion.footer>
      </main>
    </div>
  );
};
