import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, BookOpen, Target, Shield, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'metrics' | 'scenarios' | 'physics' | 'about'>(
    'about'
  );

  const tabs = [
    { id: 'about', icon: <Info size={16} />, label: t('help_tab_about') || 'About' },
    { id: 'metrics', icon: <Target size={16} />, label: t('help_tab_metrics') },
    { id: 'scenarios', icon: <BookOpen size={16} />, label: t('help_tab_scenarios') },
    { id: 'physics', icon: <Shield size={16} />, label: t('help_tab_physics') },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'about':
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b border-dusty-600 dark:border-midnight-600 pb-3 mb-3">
              <div className="bg-teal/10 p-2 rounded-lg text-teal">
                <BookOpen size={24} />
              </div>
              <div>
                <h4 className="font-bold text-dusty-100 dark:text-midnight-100">
                  {t('help_about_title') || 'TYDEX Polarization Toolkit'}
                </h4>
                <p className="text-xs text-dusty-400 dark:text-teal-hover">v1.1.0</p>
              </div>
            </div>

            <p className="text-sm text-dusty-300 dark:text-midnight-300 leading-relaxed">
              {t('help_about_desc') ||
                'Proprietary software for simulation and optimization of multi-plate polarization rotators.'}
            </p>

            <div className="mt-4 p-3 bg-dusty-900/50 dark:bg-midnight-900/50 rounded-lg border border-dusty-600 dark:border-midnight-600">
              <p className="text-sm text-dusty-400 dark:text-midnight-400 mb-2">
                {t('help_about_support') ||
                  'Technical support for hardware and optical components:'}
              </p>
              <a
                href="https://tydexoptics.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal hover:underline font-medium text-sm"
              >
                www.tydexoptics.com
              </a>
            </div>
          </div>
        );
      case 'metrics':
        return (
          <div className="space-y-4">
            <section>
              <h4 className="font-bold text-dusty-100 dark:text-midnight-100 flex items-center gap-2 mb-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                RMS Ellipticity
              </h4>
              <p className="text-sm text-dusty-300 dark:text-midnight-300 leading-relaxed">
                {t('help_metrics_rms_desc')}
                <br />
                <strong>{t('help_metrics_rms_prec')}</strong> &lt; 0.005.{' '}
                <strong>{t('help_metrics_rms_sat')}</strong> &lt; 0.05.
              </p>
            </section>
            <section>
              <h4 className="font-bold text-dusty-100 dark:text-midnight-100 flex items-center gap-2 mb-1">
                <div className="w-1.5 h-1.5 rounded-full bg-teal" />
                Bandwidth (Δλ)
              </h4>
              <p className="text-sm text-dusty-300 dark:text-midnight-300 leading-relaxed">
                {t('help_metrics_bw_desc')}
              </p>
            </section>
            <section>
              <h4 className="font-bold text-dusty-100 dark:text-midnight-100 flex items-center gap-2 mb-1">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Stability Index
              </h4>
              <p className="text-sm text-dusty-300 dark:text-midnight-300 leading-relaxed">
                {t('help_metrics_st_desc')}
              </p>
            </section>
          </div>
        );
      case 'scenarios':
        return (
          <div className="space-y-4">
            <div className="p-3 bg-dusty-900/50 dark:bg-midnight-900/50 rounded-lg border border-dusty-600 dark:border-midnight-600">
              <h4 className="font-bold text-teal text-sm mb-1">{t('help_scen_achromat_title')}</h4>
              <p className="text-xs text-dusty-400 dark:text-midnight-400">
                {t('help_scen_achromat_desc')}
              </p>
            </div>
            <div className="p-3 bg-dusty-900/50 dark:bg-midnight-900/50 rounded-lg border border-dusty-600 dark:border-midnight-600">
              <h4 className="font-bold text-emerald-600 dark:text-emerald-500 text-sm mb-1">
                {t('help_scen_laser_title')}
              </h4>
              <p className="text-xs text-dusty-400 dark:text-midnight-400">
                {t('help_scen_laser_desc')}
              </p>
            </div>
            <div className="p-3 bg-dusty-900/50 dark:bg-midnight-900/50 rounded-lg border border-dusty-600 dark:border-midnight-600">
              <h4 className="font-bold text-amber-600 dark:text-amber-500 text-sm mb-1">
                {t('help_scen_mass_title')}
              </h4>
              <p className="text-xs text-dusty-400 dark:text-midnight-400">
                {t('help_scen_mass_desc')}
              </p>
            </div>
          </div>
        );
      case 'physics':
        return (
          <div className="space-y-3">
            <p className="text-sm text-dusty-300 dark:text-midnight-300 italic">
              {t('help_phys_quote')}
            </p>
            <p className="text-sm text-dusty-300 dark:text-midnight-300">{t('help_phys_desc')}</p>
            <div className="flex items-start gap-2 p-3 bg-teal-light dark:bg-midnight-700 rounded-lg text-teal dark:text-teal-hover text-xs">
              <Info size={14} className="mt-0.5 shrink-0" />
              <div>{t('help_phys_thz')}</div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-lg bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] transition-colors duration-300"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-dusty-600 dark:border-midnight-600 flex items-center justify-between bg-dusty-900/80 dark:bg-midnight-900/80 transition-colors duration-300">
          <div className="flex items-center gap-2">
            <BookOpen className="text-teal" size={20} />
            <h3 className="font-bold text-dusty-100 dark:text-midnight-100">
              {t('btn_help')} & Guidance
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-dusty-700 dark:hover:bg-midnight-700 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-dusty-600 dark:border-midnight-600 bg-dusty-800 dark:bg-midnight-800 transition-colors duration-300">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-all relative ${
                activeTab === tab.id
                  ? 'text-teal'
                  : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'
              }`}
            >
              {tab.icon}
              {tab.label}
              {activeTab === tab.id && (
                <motion.div
                  layoutId="activeTabHelp"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal"
                />
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-dusty-800 dark:bg-midnight-800 transition-colors duration-300">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-dusty-900/50 dark:bg-midnight-900/50 border-t border-dusty-600 dark:border-midnight-600 flex justify-end transition-colors duration-300">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-dusty-800 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 text-dusty-300 dark:text-midnight-100 rounded-lg text-sm font-medium hover:bg-dusty-700 dark:hover:bg-midnight-600 transition-colors"
          >
            {t('btn_close')}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
