import * as React from 'react';
import { cn } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface AppTabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
  tabClassName?: string;
}

export const AppTabs = ({ tabs, activeTab, onChange, className, tabClassName }: AppTabsProps) => {
  return (
    <div
      className={cn(
        'flex items-center gap-1 p-1 bg-slate-100/50 dark:bg-midnight-800/60 rounded-lg border border-slate-200/60 dark:border-midnight-700/60 overflow-x-auto',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative px-4 py-2 text-sm font-medium transition-colors rounded-md outline-none whitespace-nowrap',
              isActive
                ? 'text-slate-900 dark:text-midnight-100'
                : 'text-slate-500 hover:text-slate-700 dark:text-midnight-400 dark:hover:text-midnight-200',
              tabClassName
            )}
          >
            {isActive && (
              <div className="absolute inset-0 bg-white dark:bg-midnight-700 rounded-md shadow-[0_1px_3px_0_rgba(0,0,0,0.06),0_1px_2px_0_rgba(0,0,0,0.04)] dark:shadow-[0_1px_3px_0_rgba(0,0,0,0.3)]" />
            )}
            <span className="relative z-10 flex items-center justify-center gap-2">
              {tab.icon}
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
