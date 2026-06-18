import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Zap, ChevronRight, ExternalLink, Sun, Moon } from 'lucide-react';

interface WelcomeModalProps {
  theme?: 'light' | 'dark';
  toggleTheme?: () => void;
  changeLanguage?: (lng: string) => void;
  onOpenSettings?: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ 
  theme = 'light', 
  toggleTheme, 
  changeLanguage,
  onOpenSettings
}) => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(true);
  }, []);

  const handleClose = () => {
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm md:p-4">
      <div 
        className="bg-dusty-900 dark:bg-midnight-900 md:border border-dusty-600 dark:border-midnight-600 md:rounded-2xl shadow-2xl w-full h-full md:h-auto md:max-h-[90vh] md:max-w-3xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200 relative"
      >
        <div className="flex-1 overflow-y-auto flex flex-col md:flex-row">
          {/* Left side graphical banner */}
          <div className="bg-gradient-to-br from-teal/10 to-blue-500/10 dark:from-teal/20 dark:to-blue-500/20 w-full md:w-56 flex-shrink-0 p-6 flex flex-col justify-between items-center relative overflow-hidden md:border-r border-dusty-600 dark:border-midnight-600">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] dark:opacity-10"></div>
            
            {/* Desktop View: Separated Vertical Logo */}
            <div className="hidden md:flex flex-col items-center mt-6 w-full relative z-10">
              {/* Icon portion (left side of logo) */}
              <div className="w-24 h-24 mb-4 relative flex items-center justify-center">
                <img 
                  src="/logos/logo-icon.png" 
                  alt="TYDEX Icon" 
                  className="w-full h-full object-contain"
                />
              </div>
              
              {/* Text portion (right side of logo) */}
              <div className="w-32 h-8 mb-2 relative flex items-center justify-center">
                <img 
                  src="/logos/logo-text.png" 
                  alt="TYDEX Text" 
                  className="w-full h-full object-contain"
                />
              </div>
              
              <p className="text-sm text-black dark:text-midnight-400 font-bold mt-2 text-center relative z-10 tracking-tight leading-tight">
                {t('welcome_top_subtitle') || 'Polarization Toolkit'}
              </p>
            </div>

            {/* Mobile View: Original Horizontal Logo */}
            <div className="flex md:hidden flex-col items-center mt-2 mb-2 w-full relative z-10">
              <div className="w-48 h-12 flex items-center justify-center relative bg-transparent border-0">
                <img 
                  src="/logos/logo_horizon.png" 
                  alt="TYDEX Logo" 
                  className="w-full h-full object-contain object-center"
                />
              </div>
              <p className="text-sm text-black dark:text-midnight-400 font-bold mt-2 text-center relative z-10 tracking-tight leading-tight">
                {t('welcome_top_subtitle') || 'Polarization Toolkit'}
              </p>
            </div>

            {/* Language and Theme Switcher (Anchored inside the branding panel) */}
            <div className="flex items-center justify-center gap-2 mt-8 md:mt-12 relative z-10 w-full bg-white/60 dark:bg-black/30 py-2.5 px-3 rounded-xl backdrop-blur-md border border-black/5 dark:border-white/5 shadow-sm">
              <button
                onClick={() => changeLanguage && changeLanguage('en')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${i18n.language === 'en' ? 'bg-dusty-900 dark:bg-midnight-800 text-teal shadow-sm' : 'text-dusty-500 dark:text-midnight-400 hover:text-black dark:hover:text-white'}`}
              >
                EN
              </button>
              <div className="w-px h-4 bg-dusty-400 dark:bg-midnight-600 opacity-50"></div>
              <button
                onClick={() => changeLanguage && changeLanguage('ru')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${i18n.language === 'ru' ? 'bg-dusty-900 dark:bg-midnight-800 text-teal shadow-sm' : 'text-dusty-500 dark:text-midnight-400 hover:text-black dark:hover:text-white'}`}
              >
                RU
              </button>
              
              <div className="w-px h-4 ml-1 mr-1 bg-dusty-400 dark:bg-midnight-600 opacity-50"></div>
              
              <button
                onClick={toggleTheme}
                title={theme === 'light' ? t('lbl_theme_dark') || 'Dark Theme' : t('lbl_theme_light') || 'Light Theme'}
                className="p-1.5 text-dusty-500 dark:text-midnight-400 hover:text-teal dark:hover:text-teal rounded-lg transition-colors"
              >
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              </button>
            </div>
          </div>

          {/* Right side content */}
          <div className="p-6 md:p-8 flex-1 flex flex-col justify-center">
            <div>
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-2xl font-bold text-dusty-100 dark:text-midnight-100">
                  {t('hello_welcome') || 'TYDEX Toolkit'}
                </h3>
              </div>
              
              <p className="text-sm text-dusty-300 dark:text-midnight-300 mb-4 leading-relaxed">
                {t('welcome_desc_new') || "This program is a utility application for TYDEX equipment. It is designed for simulating and optimizing multi-plate polarization rotators for wideband applications such as Terahertz generation and interferometry."}
              </p>

              <div className="mb-6 bg-dusty-800/30 dark:bg-midnight-800/30 p-4 rounded-xl border border-dusty-700/50 dark:border-midnight-700/50">
                <p className="text-sm font-semibold text-teal mb-2">{t('welcome_pro_benefits') || "Purchasing a TYDEX Polarization Converter unlocks the Pro version. Each device is individually calibrated. By entering your device serial number, you unlock:"}</p>
                <ul className="text-sm text-dusty-300 dark:text-midnight-300 space-y-2 pl-5 list-disc marker:text-teal">
                  <li>{t('welcome_pro_feature_1')}</li>
                  <li>{t('welcome_pro_feature_2')}</li>
                  <li>{t('welcome_pro_feature_3')}</li>
                  <li>{t('welcome_pro_feature_4')}</li>
                </ul>
              </div>

              {/* Promotional Banner */}
              <a 
                href={t('welcome_link_url') || "https://tydexoptics.com"} 
                target="_blank" 
                rel="noopener noreferrer"
                className="block group relative overflow-hidden rounded-xl bg-gradient-to-r from-dusty-800 to-dusty-700 dark:from-midnight-800 dark:to-midnight-700 border border-dusty-600 dark:border-midnight-600 p-4 hover:border-teal transition-all duration-300"
              >
                <div className="absolute inset-0 bg-teal/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="flex items-center gap-4 relative z-10">
                  <div className="bg-teal/10 p-3 rounded-lg text-teal group-hover:scale-110 transition-transform duration-300">
                    <Zap size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-dusty-100 dark:text-midnight-100 flex items-center gap-2">
                      {t('welcome_link_text') || "Request Quote / Learn More"}
                      <ExternalLink size={14} className="text-teal opacity-70 group-hover:opacity-100" />
                    </h4>
                    <p className="text-sm text-dusty-400 dark:text-midnight-400 mt-1">
                      www.tydexoptics.com
                    </p>
                  </div>
                </div>
              </a>
            </div>
            
            {/* Desktop spacer to push content if needed */}
            <div className="hidden md:block h-6"></div>
          </div>
        </div>

        {/* Sticky Action Buttons at the bottom for both Mobile and Desktop */}
        <div className="shrink-0 p-4 md:p-6 border-t border-dusty-800 dark:border-midnight-800 bg-[#f8f9fa] dark:bg-midnight-900 z-20">
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-3xl mx-auto">
            <button 
              onClick={() => {
                handleClose();
                if (onOpenSettings) onOpenSettings();
              }}
              className="flex-1 flex justify-center items-center gap-2 px-4 py-3.5 bg-dusty-800 dark:bg-midnight-800 hover:bg-dusty-700 dark:hover:bg-midnight-700 text-teal font-bold border-2 border-teal rounded-xl shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-teal/50"
            >
              {t('btn_activate_pro') || 'Activate Pro Version'}
            </button>
            <button 
              onClick={handleClose}
              className="flex-1 flex justify-center items-center gap-2 px-6 py-3.5 bg-dusty-800 dark:bg-midnight-700 hover:bg-dusty-700 dark:hover:bg-midnight-600 text-dusty-100 dark:text-white font-bold border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-teal/50"
            >
              {t('btn_get_started') || "Start Free Demo"}
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
