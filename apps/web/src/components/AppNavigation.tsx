import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Zap, Construction, Activity, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import clsx from 'clsx';

export const AppNavigation: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const [isOpen, setIsOpen] = React.useState(false);

  const navItems = [
    { icon: <Home size={20} />, label: t('nav_home') || 'Home', path: '/' },
    { icon: <Activity size={20} />, label: t('nav_broadband') || 'Broadband', path: '/broadband' },
    { icon: <Zap size={20} />, label: t('nav_attenuator') || 'Attenuator', path: '/attenuator' },
    {
      icon: <Construction size={20} />,
      label: t('nav_constructor') || 'Constructor',
      path: '/constructor',
    },
  ];

  const activeItem = navItems.find((item) => item.path === location.pathname) || navItems[0];

  return (
    <>
      {/* Desktop Navigation Rail (Left) */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-16 bg-dusty-800/50 dark:bg-midnight-800/50 backdrop-blur-md border-r border-dusty-600 dark:border-midnight-600 flex-col items-center py-6 gap-6 z-[60] transition-all duration-300 hover:bg-dusty-800 dark:hover:bg-midnight-800">
        <NavLink
          to="/"
          className="w-10 h-10 mb-4 flex items-center justify-center hover:scale-110 transition-transform"
        >
          <img src="/logos/logo-icon.svg" alt="Tydex" className="w-8 h-8" />
        </NavLink>

        <div className="flex flex-col gap-4">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                clsx(
                  'w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group relative',
                  isActive
                    ? 'bg-teal text-white shadow-lg shadow-teal/20'
                    : 'text-dusty-400 dark:text-midnight-400 hover:bg-dusty-700 dark:hover:bg-midnight-700 hover:text-teal'
                )
              }
            >
              {item.icon}
              <div className="absolute left-16 px-3 py-1.5 bg-dusty-900 dark:bg-midnight-950 text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 translate-x-[-10px] group-hover:translate-x-0 transition-all pointer-events-none whitespace-nowrap z-[70] border border-dusty-600 dark:border-midnight-600 shadow-xl">
                {item.label}
              </div>
            </NavLink>
          ))}
        </div>
      </aside>

      {/* Mobile Floating Navigation Hub */}
      <div className="lg:hidden fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-3">
        {/* Menu Items */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 20 }}
              className="flex flex-col gap-2 p-2 bg-dusty-800/90 dark:bg-midnight-800/90 backdrop-blur-xl border border-dusty-600 dark:border-midnight-600 rounded-3xl shadow-2xl mb-2"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 px-4 py-3 rounded-2xl transition-all',
                      isActive
                        ? 'bg-teal text-white'
                        : 'text-dusty-400 dark:text-midnight-400 active:bg-dusty-700/50'
                    )
                  }
                >
                  {item.icon}
                  <span className="text-xs font-bold uppercase tracking-widest leading-none">
                    {item.label}
                  </span>
                </NavLink>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toggle FAB */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsOpen(!isOpen)}
          className={clsx(
            'w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all border',
            isOpen
              ? 'bg-dusty-700 dark:bg-midnight-700 text-teal border-teal/30'
              : 'bg-teal text-white border-teal/20'
          )}
        >
          {isOpen ? <X size={24} /> : activeItem.icon}
        </motion.button>
      </div>
    </>
  );
};
