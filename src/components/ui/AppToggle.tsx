import * as React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface AppToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  isDisabled?: boolean;
  isLocked?: boolean;
  className?: string;
}

export const AppToggle = ({
  checked,
  onChange,
  label,
  isDisabled,
  isLocked,
  className,
}: AppToggleProps) => {
  return (
    <label
      className={cn(
        'flex items-center gap-3 cursor-pointer select-none group',
        isDisabled || isLocked ? 'opacity-50 cursor-not-allowed' : '',
        className
      )}
    >
      <div className="relative">
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          onChange={(e) => !isDisabled && !isLocked && onChange(e.target.checked)}
          disabled={isDisabled || isLocked}
        />
        <div
          className={cn(
            'h-5 w-9 rounded-full transition-colors duration-200 border',
            checked
              ? 'bg-teal border-teal'
              : 'bg-dusty-700 dark:bg-midnight-600 border-dusty-600 dark:border-midnight-500'
          )}
        />
        <motion.div
          animate={{ x: checked ? 18 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute top-[2px] left-[2px] h-4 w-4 rounded-full bg-white shadow-sm border border-dusty-200"
        />
      </div>
      {label && (
        <span className="text-xs font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">
          {label}
        </span>
      )}
    </label>
  );
};
