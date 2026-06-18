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
  changeLanguage: propChangeLanguage 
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

  const toggleTheme = propToggleTheme || (() => {
    setLocalTheme(prev => {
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

  const changeLanguage = propChangeLanguage || ((lng: string) => {
    i18n.changeLanguage(lng);
  });

  return (
    <header className="bg-dusty-800 dark:bg-midnight-800 border-b border-dusty-600 dark:border-midnight-600 px-4 lg:px-6 py-3 lg:py-4 flex items-center justify-between transition-colors duration-300">
      <div className="flex items-center gap-3 lg:gap-4">
        <Link to="/" className="dark:bg-white/95 dark:py-1 dark:px-2 dark:rounded flex items-center cursor-pointer">
          <img 
            src="/logos/logo_horizon.png" 
            alt="TYDEX Logo" 
            className="h-6 lg:h-8 object-contain"
          />
        </Link>
        <div className="h-5 w-px bg-dusty-600 dark:bg-midnight-600"></div>
        <div className="flex items-center gap-2">
          <span className="text-black dark:text-midnight-400 font-medium text-xs lg:text-base tracking-tight hidden sm:inline">Broadband Studio</span>
          {location.pathname === '/attenuator' && <span className="text-[10px] font-bold uppercase tracking-wider bg-teal/10 text-teal px-2 py-0.5 rounded border border-teal/20 hidden md:inline">Attenuator</span>}
        </div>
      </div>
      <div className="flex items-center gap-2 lg:gap-4">
         {/* Theme Switcher */}
         <button
           onClick={toggleTheme}
           className="p-1.5 bg-dusty-700 dark:bg-midnight-700 text-teal hover:text-teal/80 rounded-lg border border-transparent dark:border-midnight-600/50 transition-colors flex items-center justify-center"
           title={theme === 'light' ? 'Dark mode' : 'Light mode'}
         >
           {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
         </button>
         
         {/* Language Switcher */}
         <div className="flex items-center gap-1 bg-dusty-700 dark:bg-midnight-700 p-1 rounded-lg border border-transparent dark:border-midnight-600/50">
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

         {/* Navigation Links with Active State */}
         <div className="hidden lg:flex items-center gap-1 bg-dusty-700 dark:bg-midnight-700 p-1 rounded-lg border border-transparent dark:border-midnight-600/50">
           <Link 
             to="/"
             className={`px-3 py-1 rounded text-sm font-medium transition-colors ${location.pathname === '/' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
           >
             {t('app_name') || 'Polarizer'}
           </Link>
           <Link 
             to="/attenuator"
             className={`px-3 py-1 rounded text-sm font-medium transition-colors ${location.pathname === '/attenuator' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
           >
             Attenuator
           </Link>
           <Link 
             to="/constructor"
             className={`px-3 py-1 rounded text-sm font-medium transition-colors ${location.pathname === '/constructor' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
           >
             Constructor
           </Link>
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
