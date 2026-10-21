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
        'bg-surface-panel dark:bg-midnight-800/80 border border-surface-border dark:border-midnight-700/60 rounded-lg p-4 flex flex-col justify-between shadow-sm',
        className
      )}
    >
      <div className="text-[10px] uppercase font-bold tracking-wider text-dusty-400 dark:text-midnight-400 mb-2">
        {title}
      </div>
      <div className="flex items-baseline gap-1.5">
        <div
          className={cn(
            'text-2xl font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 font-semibold',
            valueClassName
          )}
        >
          {value}
        </div>
        {unit && (
          <div className="text-xs font-mono tabular-nums text-dusty-400 dark:text-midnight-400 font-medium">
            {unit}
          </div>
        )}
      </div>
      {description && (
        <div className="text-xs text-dusty-400 dark:text-midnight-400 mt-1.5 leading-relaxed">
          {description}
        </div>
      )}
    </div>
  );
};
