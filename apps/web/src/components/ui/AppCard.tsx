import * as React from 'react';
import { cn } from '../../lib/utils';

interface AppCardProps {
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export const AppCard = ({
  title,
  subtitle,
  headerAction,
  children,
  className,
  contentClassName,
}: AppCardProps) => {
  return (
    <div
      className={cn(
        'bg-surface-panel dark:bg-midnight-800/80 border border-surface-border dark:border-midnight-700/60 rounded-lg shadow-sm flex flex-col',
        className
      )}
    >
      {(title || headerAction) && (
        <div className="px-4 py-3 border-b border-surface-border/60 dark:border-midnight-700/50 flex justify-between items-center">
          <div>
            {title && (
              <h3 className="text-xs font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-tight">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[10px] text-dusty-400 dark:text-midnight-400 font-medium">
                {subtitle}
              </p>
            )}
          </div>
          {headerAction && <div className="flex items-center gap-2">{headerAction}</div>}
        </div>
      )}
      <div className={cn('flex-1 p-4', contentClassName)}>{children}</div>
    </div>
  );
};
