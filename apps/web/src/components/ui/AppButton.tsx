import * as React from 'react';
import { motion, AnimatePresence, HTMLMotionProps } from 'motion/react';
import { Lock, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface AppButtonProps extends Omit<HTMLMotionProps<'button'>, 'ref'> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  isLocked?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  icon?: React.ReactNode; // For backward compatibility with some refactored code
  children?: React.ReactNode;
}

export const AppButton = React.forwardRef<HTMLButtonElement, AppButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      isLoading,
      isLocked,
      leftIcon,
      rightIcon,
      icon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    // Use icon as leftIcon if provided
    const effectiveLeftIcon = leftIcon || icon;

    const variants = {
      primary:
        'bg-teal text-white hover:bg-teal-hover active:bg-teal-active shadow-sm font-semibold',
      secondary:
        'bg-surface-panel dark:bg-midnight-800 text-dusty-100 dark:text-midnight-100 hover:bg-surface-elevated dark:hover:bg-midnight-700 active:bg-dusty-650 dark:active:bg-midnight-600 border border-surface-border dark:border-midnight-600 shadow-sm font-medium',
      danger: 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-sm font-semibold',
      ghost:
        'bg-transparent hover:bg-surface-elevated dark:hover:bg-midnight-800 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100 active:bg-dusty-650 dark:active:bg-midnight-700 font-medium',
      outline:
        'bg-transparent border border-surface-border dark:border-midnight-600 text-dusty-100 dark:text-midnight-100 hover:bg-surface-elevated dark:hover:bg-midnight-800 active:bg-dusty-650 dark:active:bg-midnight-700 font-medium',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs rounded-md',
      md: 'h-9 px-4 text-sm rounded-lg',
      lg: 'h-11 px-6 text-base rounded-xl',
      icon: 'h-9 w-9 p-0 rounded-lg',
    };

    const isDisabled = disabled || isLoading;

    return (
      <motion.button
        ref={ref}
        whileTap={isLocked ? { x: [0, -2, 2, -2, 2, 0] } : { scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-midnight-900 disabled:pointer-events-none disabled:opacity-50 relative overflow-hidden',
          variants[variant],
          sizes[size],
          isLocked && 'cursor-not-allowed grayscale-[0.5]',
          className
        )}
        disabled={isDisabled}
        {...props}
      >
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loader"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center justify-center"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2"
            >
              {isLocked && <Lock className="h-3.5 w-3.5 text-dusty-400 dark:text-midnight-400" />}
              {!isLocked && effectiveLeftIcon}
              <span className={cn(isLocked && 'opacity-60')}>{children}</span>
              {!isLocked && rightIcon}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    );
  }
);

AppButton.displayName = 'AppButton';
