import React from 'react';
import { useTranslation } from 'react-i18next';
import { Header } from './Header';
import { clsx } from 'clsx';

interface MainLayoutProps {
  children: React.ReactNode;
  status?: string;
  onOpenSettings: () => void;
  onOpenHelp?: () => void;
  onOpenHistory?: () => void;
  activeTab?: 'inputs' | 'analysis' | 'logs';
  onTabChange?: (tab: 'inputs' | 'analysis' | 'logs') => void;
  title?: string;
  isAttenuator?: boolean;
  isConstructor?: boolean;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ 
  children, 
  status, 
  onOpenSettings, 
  onOpenHelp,
  activeTab,
  onTabChange,
  isAttenuator
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col min-h-screen bg-dusty-900 dark:bg-midnight-900 min-w-[420px] transition-colors duration-300">
      {status === 'status_initializing' && (
        <div className="fixed inset-0 z-[100] bg-dusty-900/80 dark:bg-midnight-900/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-teal mb-4"></div>
          <p className="text-dusty-300 dark:text-midnight-300 font-medium animate-pulse">
            {t('status_initializing') || 'Initializing Engine...'}
          </p>
        </div>
      )}
      
      <Header 
        onOpenSettings={onOpenSettings}
        onOpenHelp={onOpenHelp}
      />
      
      <main className="flex-1 flex flex-col lg:flex-row p-3 md:p-6 lg:pb-8 gap-4 md:gap-6 max-w-[1536px] w-full mx-auto min-h-[calc(100vh-73px)] transition-colors duration-300">
        {/* Mobile Tab Switcher */}
        {activeTab && onTabChange && (
          <div className="flex lg:hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 p-1 rounded-xl shadow-sm mb-2 shrink-0">
            <button 
              onClick={() => onTabChange('inputs')}
              className={clsx(
                "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                activeTab === 'inputs' ? "bg-teal text-white shadow-md" : "text-dusty-400 dark:text-midnight-400"
              )}
            >
              INPUTS
            </button>
            <button 
              onClick={() => onTabChange('analysis')}
              className={clsx(
                "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                activeTab === 'analysis' ? "bg-teal text-white shadow-md" : "text-dusty-400 dark:text-midnight-400"
              )}
            >
              ANALYSIS
            </button>
            {!isAttenuator && (
              <button 
                onClick={() => onTabChange('logs')}
                className={clsx(
                  "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                  activeTab === 'logs' ? "bg-teal text-white shadow-md" : "text-dusty-400 dark:text-midnight-400"
                )}
              >
                LOGS
              </button>
            )}
          </div>
        )}
        
        {children}
      </main>
    </div>
  );
};

export default MainLayout;
