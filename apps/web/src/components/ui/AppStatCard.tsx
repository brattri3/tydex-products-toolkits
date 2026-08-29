import * as React from 'react';
import { cn } from '../../lib/utils';

interface AppStatCardProps {
  title: string;
  value: React.ReactNode;
  unit?: string;
  description?: string;
  className?: string;
  valueClassName?: string;
}

export const AppStatCard = ({
  title,
  value,
  unit,
  description,
  className,
  valueClassName,
}: AppStatCardProps) => {
  return (
    <div
      className={cn(
        'bg-white dark:bg-midnight-800/80 border border-slate-200 dark:border-midnight-700/60 rounded-[6px] p-4 flex flex-col justify-between shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] dark:shadow-[0_1px_3px_0_rgba(0,0,0,0.2)]',
        className
      )}
    >
      <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-midnight-400 mb-2">
        {title}
      </div>
      <div className="flex items-baseline gap-1">
        <div
          className={cn(
            'text-2xl font-mono text-slate-900 dark:text-midnight-100 tracking-tight',
            valueClassName
          )}
        >
          {value}
        </div>
        {unit && (
          <div className="text-xs font-mono text-slate-500 dark:text-midnight-400">{unit}</div>
        )}
      </div>
      {description && (
        <div className="text-xs text-slate-400 dark:text-midnight-500 mt-1">{description}</div>
      )}
    </div>
  );
};
