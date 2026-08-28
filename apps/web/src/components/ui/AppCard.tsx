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
        'bg-white border border-slate-200 rounded-[6px] shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] flex flex-col',
        className
      )}
    >
      {(title || headerAction) && (
        <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
          <div>
            {title && (
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-tight">{title}</h3>
            )}
            {subtitle && <p className="text-[10px] text-slate-500 font-medium">{subtitle}</p>}
          </div>
          {headerAction && <div className="flex items-center gap-2">{headerAction}</div>}
        </div>
      )}
      <div className={cn('flex-1 p-4', contentClassName)}>{children}</div>
    </div>
  );
};
