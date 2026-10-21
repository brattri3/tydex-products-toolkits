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
        'flex items-center gap-1 p-1 bg-surface-elevated dark:bg-midnight-800/80 rounded-lg border border-surface-border dark:border-midnight-700/60 overflow-x-auto',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative px-4 py-2 text-sm font-medium transition-all rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 dark:focus-visible:ring-offset-midnight-900 whitespace-nowrap',
              isActive
                ? 'text-dusty-100 dark:text-midnight-100 font-semibold'
                : 'text-dusty-400 hover:text-dusty-100 dark:text-midnight-400 dark:hover:text-midnight-100 hover:bg-surface-panel/40 dark:hover:bg-midnight-700/40 active:scale-[0.98]',
              tabClassName
            )}
          >
            {isActive && (
              <div className="absolute inset-0 bg-surface-panel dark:bg-midnight-700 rounded-md shadow-sm border border-surface-border/50 dark:border-midnight-600/50" />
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
