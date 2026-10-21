import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AppTooltip } from './AppTooltip';

export interface AppSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface AppSelectProps extends Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  'onChange' | 'value'
> {
  label?: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: AppSelectOption[];
  tooltipText?: string;
  disabled?: boolean;
  className?: string;
  selectClassName?: string;
  placeholder?: string;
}

export const AppSelect = React.forwardRef<HTMLSelectElement, AppSelectProps>(
  (
    {
      label,
      value,
      onChange,
      options,
      tooltipText,
      disabled = false,
      className,
      selectClassName,
      placeholder,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const selectId = id || (label ? generatedId : undefined);

    return (
      <div className={cn('flex flex-col gap-1.5 w-full flex-1', className)}>
        {label && (
          <label
            htmlFor={selectId}
            className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-wider flex items-center gap-2"
          >
            {label}
            {tooltipText && <AppTooltip text={tooltipText} />}
          </label>
        )}
        <div className="relative flex items-center w-full">
          <select
            ref={ref}
            id={selectId}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={cn(
              'w-full h-8 px-3 pr-8 bg-surface-panel dark:bg-midnight-700 border border-surface-border dark:border-midnight-600 hover:border-surface-border-focus dark:hover:border-surface-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:border-teal rounded-md text-sm text-dusty-100 dark:text-midnight-100 transition-colors shadow-sm appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
              selectClassName
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-dusty-400 dark:text-midnight-400 flex items-center">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>
    );
  }
);

AppSelect.displayName = 'AppSelect';
