import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Sparkles, Check, AlertCircle, ArrowRight, Mail } from 'lucide-react';
import { AppButton } from '../ui/AppButton';
import { RequestAccessModal } from './RequestAccessModal';

export const BentoAccessTiersSection: React.FC = () => {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const demoLimitations = [
    t('home_demo_limitation_1', 'Restricted to virtual reference hardware (TGC-DEMO-VIRTUAL)'),
    t('home_demo_limitation_2', 'Predefined spectral band 80–300 µm (1.0–3.75 THz)'),
    t('home_demo_limitation_3', 'Standard substrate catalog (Z-cut Crystal Quartz only)'),
    t('home_demo_limitation_4', 'User experimental TDS/FTIR file upload disabled'),
    t('home_demo_limitation_5', 'Preset-only optimization solver (up to 3 plates)'),
  ];

  const fullCapabilities = [
    t(
      'home_full_feature_1',
      'Device-Specific Calibration: Load experimental TDS/FTIR spectra by serial number'
    ),
    t(
      'home_full_feature_2',
      'Global Differential Evolution solver with full Monte Carlo tolerance analysis'
    ),
    t(
      'home_full_feature_3',
      'Extended Substrate Database: Sapphire, HRFZ-Si Silicon, Quartz, TPX Polymers'
    ),
    t(
      'home_full_feature_4',
      'Export certified TYDEX product compliance passports in official PDF format'
    ),
    t(
      'home_full_feature_5',
      'Laboratory Automation Integration: Bruker OPUS, Menlo Systems, LabVIEW, Python SDK'
    ),
  ];

  return (
    <section data-testid="bento-access-tiers" className="mt-12 sm:mt-16 w-full max-w-7xl mx-auto">
      {/* Section Header */}
      <div className="text-center mb-8 sm:mb-10 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dusty-700/80 dark:bg-midnight-700/80 border border-dusty-600/60 dark:border-midnight-600/60 text-dusty-300 dark:text-midnight-300 text-xs font-bold uppercase tracking-widest mb-3">
          <Shield size={13} className="text-teal" />
          {t('home_access_badge', 'Licensing & Access Tiers')}
        </div>

        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-dusty-100 dark:text-white mb-3 tracking-tight">
          {t('home_access_title', 'Demo Evaluation Mode vs Full Industrial License')}
        </h2>

        <p className="text-sm sm:text-base text-dusty-400 dark:text-midnight-400 leading-relaxed">
          {t(
            'home_access_subtitle',
            'The platform is currently operating in evaluation demo mode with virtual references. A full industrial license unlocks live hardware calibrations, custom materials, and laboratory automation.'
          )}
        </p>
      </div>

      {/* Access Tier Cards Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        {/* Tier 1: Demo Evaluation Mode */}
        <div
          data-testid="access-tier-demo"
          className="relative overflow-hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600/80 dark:border-midnight-700/80 rounded-3xl p-6 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
                <AlertCircle size={13} />
                {t('home_demo_badge', 'Standard Demo Access')}
              </span>
              <span className="font-mono text-xs text-dusty-400 dark:text-midnight-400">
                {t('home_demo_status', 'Current Mode')}
              </span>
            </div>

            <h3 className="text-xl font-bold text-dusty-100 dark:text-white mb-2">
              {t('home_demo_title', 'Demo Evaluation Mode (Current)')}
            </h3>

            <p className="text-xs sm:text-sm text-dusty-400 dark:text-midnight-400 mb-6">
              {t(
                'home_demo_desc',
                'Evaluation sandbox designed for initial testing of basic Jones calculus and demo polarization rotators.'
              )}
            </p>

            <ul className="space-y-3 mb-6">
              {demoLimitations.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-dusty-300 dark:text-midnight-300 leading-snug"
                >
                  <span className="mt-0.5 text-amber-500 font-bold shrink-0">&bull;</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-dusty-700/80 dark:border-midnight-700/80 flex items-center justify-between text-xs text-dusty-400 dark:text-midnight-400">
            <span>{t('home_demo_profile_lbl', 'Device Profile:')}</span>
            <span className="font-mono font-bold text-dusty-200 dark:text-midnight-200">
              TGC-DEMO-VIRTUAL
            </span>
          </div>
        </div>

        {/* Tier 2: Full Industrial Access */}
        <div
          data-testid="access-tier-full"
          className="relative overflow-hidden bg-gradient-to-br from-dusty-800 via-dusty-800 to-teal/5 dark:from-midnight-800 dark:via-midnight-800 dark:to-teal-dark/20 border-2 border-teal/40 dark:border-teal/40 rounded-3xl p-6 sm:p-8 shadow-xl shadow-teal/5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal/15 border border-teal/30 text-teal-text dark:text-teal text-xs font-bold uppercase tracking-wider shadow-sm">
                <Sparkles size={13} className="text-teal" />
                {t('home_full_badge', 'Enterprise & Laboratory License')}
              </span>
              <span className="font-mono text-xs text-teal font-bold">
                {t('home_full_status', 'Commercial / Research')}
              </span>
            </div>

            <h3 className="text-xl font-bold text-dusty-100 dark:text-white mb-2">
              {t('home_full_title', 'Full Industrial License (Hardware Connected)')}
            </h3>

            <p className="text-xs sm:text-sm text-dusty-400 dark:text-midnight-400 mb-6">
              {t(
                'home_full_desc',
                'Complete production engineering suite unlocking live physical hardware, custom datasets, and laboratory automation.'
              )}
            </p>

            <ul className="space-y-3 mb-6">
              {fullCapabilities.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-dusty-200 dark:text-midnight-100 font-medium leading-snug"
                >
                  <Check size={16} className="text-teal mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-dusty-700/80 dark:border-midnight-700/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <AppButton
              variant="primary"
              onClick={() => setIsModalOpen(true)}
              className="shadow-lg shadow-teal/20"
              icon={<ArrowRight size={16} />}
            >
              {t('home_full_cta_btn', 'Request Industrial Access')}
            </AppButton>

            <a
              href="mailto:sales@tydex.ru?subject=TYDEX%20Polarization%20Suite%20Industrial%20License%20Request"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-dusty-400 dark:text-midnight-300 hover:text-teal transition-colors py-2 px-3"
            >
              <Mail size={14} />
              <span>sales@tydex.ru</span>
            </a>
          </div>
        </div>
      </div>

      {/* Request Access Modal */}
      <RequestAccessModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
};
