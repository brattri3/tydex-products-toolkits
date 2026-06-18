import React from 'react';
import { Sun, Moon } from 'lucide-react';

export const ThemeSwitcher = () => {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const toggleTheme = () => {
    setTheme(prev => {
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
  };

  return (
    <button 
      onClick={toggleTheme}
      className="p-1.5 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100 bg-dusty-700 dark:bg-midnight-700 hover:bg-dusty-600 dark:hover:bg-midnight-600 rounded-md transition-colors shadow-sm"
      title="Toggle Theme"
    >
      {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
};
