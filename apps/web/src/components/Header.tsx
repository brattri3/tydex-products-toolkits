import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { Settings, HelpCircle, Sun, Moon } from 'lucide-react';

export interface HeaderProps {
  onOpenSettings?: () => void;
  onOpenHelp?: () => void;
  isApp?: boolean;
  theme?: 'light' | 'dark';
  toggleTheme?: () => void;
  changeLanguage?: (lng: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onOpenHelp,
  theme: propTheme,
  toggleTheme: propToggleTheme,
  changeLanguage: propChangeLanguage,
}) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();

  const [localTheme, setLocalTheme] = React.useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const theme = propTheme || localTheme;

  const toggleTheme =
    propToggleTheme ||
    (() => {
      setLocalTheme((prev) => {
        const newTheme = prev === 'light' ? 'dark' : 'light';
        if (newTheme === 'dark') {
          document.documentElement.classList.add('dark');
          localStorage.theme = 'dark';
        } else {
          document.documentElement.classList.remove('dark');
          localStorage.theme = 'light';
        }
        return newTheme;
      });
    });

  const changeLanguage =
    propChangeLanguage ||
    ((lng: string) => {
      i18n.changeLanguage(lng);
    });

  return (
    <header className="bg-dusty-800 dark:bg-midnight-800 border-b border-dusty-600 dark:border-midnight-600 px-3 md:px-6 py-2 md:py-4 flex flex-wrap items-center justify-between gap-2 transition-colors duration-300 overflow-hidden">
      <div className="flex items-center gap-2 md:gap-4">
        <Link
          to="/"
          className="dark:bg-white/95 dark:py-1 dark:px-2 dark:rounded flex items-center cursor-pointer"
        >
          <img
            src="/logos/logo_horizon.png"
            alt="TYDEX Logo"
            className="h-5 lg:h-6 object-contain"
          />
        </Link>
        <div className="h-5 w-px bg-dusty-600 dark:bg-midnight-600"></div>
        <div className="flex items-center gap-2 min-w-0">
          {location.pathname === '/broadband' && (
            <span className="text-dusty-100 dark:text-white font-bold text-xs sm:text-sm lg:text-base tracking-tight truncate">
              Broadband Studio
            </span>
          )}
          {location.pathname === '/attenuator' && (
            <span className="text-dusty-100 dark:text-white font-bold text-xs sm:text-sm lg:text-base tracking-tight truncate">
              Attenuator Studio
            </span>
          )}
          {location.pathname === '/constructor' && (
            <span className="text-dusty-100 dark:text-white font-bold text-xs sm:text-sm lg:text-base tracking-tight truncate">
              Constructor
            </span>
          )}
          {location.pathname === '/' && (
            <span className="text-dusty-100 dark:text-white font-bold text-xs sm:text-sm lg:text-base tracking-tight truncate">
              Command Center
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 lg:gap-4">
        {/* Theme Switcher - Desktop only */}
        <button
          onClick={toggleTheme}
          className="hidden md:flex p-1.5 bg-dusty-700 dark:bg-midnight-700 text-teal hover:text-teal/80 rounded-lg border border-transparent dark:border-midnight-600/50 transition-colors items-center justify-center shadow-sm"
          title={theme === 'light' ? 'Dark mode' : 'Light mode'}
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        {/* Language Switcher - Desktop only */}
        <div className="hidden md:flex items-center gap-1 bg-dusty-700 dark:bg-midnight-700 p-1 rounded-lg border border-transparent dark:border-midnight-600/50 shadow-sm">
          <button
            onClick={() => changeLanguage('ru')}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${i18n.language === 'ru' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
          >
            RU
          </button>
          <button
            onClick={() => changeLanguage('en')}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${i18n.language === 'en' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
          >
            EN
          </button>
        </div>

        {/* Help Button */}
        {onOpenHelp && (
          <button
            onClick={onOpenHelp}
            className="p-2 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-lg transition-colors"
            title={t('btn_help')}
          >
            <HelpCircle size={20} />
          </button>
        )}

        {/* Settings Button */}
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="p-2 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-lg transition-colors"
            title={t('btn_settings')}
          >
            <Settings size={20} />
          </button>
        )}
      </div>
    </header>
  );
};
