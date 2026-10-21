import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronUp,
  ChevronDown,
  Lock,
  Info,
  SlidersHorizontal,
  Hash,
  Minus,
  Plus,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AppTooltip } from './AppTooltip';
import { parseMathExpression } from '../../utils/mathParser';
import { useTouchDevice } from '../../hooks/useTouchDevice';

export interface AppInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'onChange'
> {
  label?: string;
  unit?: string;
  min?: number;
  max?: number;
  altMin?: number;
  altMax?: number;
  isAltUnit?: boolean;
  step?: number;
  altStep?: number;
  precision?: number;
  altPrecision?: number;
  isLocked?: boolean;
  value: number;
  onChange: (value: number) => void;
  onUnitChange?: () => void;
  onValidityChange?: (isValid: boolean) => void;
  errorTooltipMessage?: string;
  altErrorTooltipMessage?: string;
  helperText?: string;
  altHelperText?: string;
  altLabel?: string;
  hideSliderToggle?: boolean;
  leadingText?: string;
}

export const AppInput = ({
  label,
  altLabel,
  unit,
  onUnitChange,
  min = -Infinity,
  max = Infinity,
  altMin,
  altMax,
  isAltUnit,
  step = 1,
  altStep,
  precision = 2,
  altPrecision,
  isLocked,
  value,
  onChange,
  onValidityChange,
  errorTooltipMessage,
  altErrorTooltipMessage,
  className,
  helperText,
  altHelperText,
  hideSliderToggle = false,
  leadingText,
  ...props
}: AppInputProps) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const [localValue, setLocalValue] = React.useState(value.toString());
  const [showSlider, setShowSlider] = React.useState(false);
  const isTouch = useTouchDevice();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const currentMin = isAltUnit && altMin !== undefined ? altMin : min;
  const currentMax = isAltUnit && altMax !== undefined ? altMax : max;
  const currentStep = isAltUnit && altStep !== undefined ? altStep : step;
  const currentPrecision = isAltUnit && altPrecision !== undefined ? altPrecision : precision;
  const currentErrorMsg =
    isAltUnit && altErrorTooltipMessage !== undefined
      ? altErrorTooltipMessage
      : errorTooltipMessage;
  const currentHelperText = isAltUnit && altHelperText !== undefined ? altHelperText : helperText;
  const currentLabel = isAltUnit && altLabel !== undefined ? altLabel : label;

  // Sync local value when external value changes
  React.useEffect(() => {
    if (!isFocused) {
      setLocalValue(value.toFixed(currentPrecision));
    }
  }, [value, currentPrecision, isFocused]);

  const isInvalid = value < currentMin || value > currentMax;

  const onValidityChangeRef = React.useRef(onValidityChange);
  React.useEffect(() => {
    onValidityChangeRef.current = onValidityChange;
  }, [onValidityChange]);

  const lastReportedValidity = React.useRef<boolean | null>(null);

  React.useEffect(() => {
    const isValid = !isInvalid;
    if (lastReportedValidity.current !== isValid) {
      lastReportedValidity.current = isValid;
      onValidityChangeRef.current?.(isValid);
    }
  }, [isInvalid]);

  const handleUpdate = React.useCallback(
    (newValue: number) => {
      if (isLocked) return;
      // Removed automatic internal clamping - the component remains atomic regarding its value.
      // The caller (or the button handlers) should handle clamping if they need it.
      const formatted = newValue.toFixed(currentPrecision);
      onChange(Number(formatted));
      setLocalValue(formatted);
    },
    [isLocked, currentPrecision, onChange]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;

    // Replace comma with dot
    val = val.replace(',', '.');

    // Only allow numeric chars, math operators, decimal separator, and p/i characters
    if (/^[0-9.+\-*/\s.piPI]*$/i.test(val)) {
      setLocalValue(val);
      const num = parseMathExpression(val);
      if (num !== null) {
        onChange(num);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const mathResult = parseMathExpression(localValue);
      if (mathResult !== null) {
        handleUpdate(mathResult);
        setLocalValue(mathResult.toFixed(currentPrecision));
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const stepModifier = e.ctrlKey ? 10 : 1;
      const change = (e.key === 'ArrowUp' ? currentStep : -currentStep) * stepModifier;
      handleUpdate(Math.max(Math.min(value + change, currentMax), currentMin));
    }
  };

  const handleBlur = () => {
    setIsFocused(false);

    const mathResult = parseMathExpression(localValue);
    if (mathResult !== null) {
      handleUpdate(mathResult);
      setLocalValue(mathResult.toFixed(currentPrecision));
    } else {
      const num = parseFloat(localValue);
      if (isNaN(num)) {
        setLocalValue(value.toFixed(currentPrecision));
      } else {
        handleUpdate(num);
        setLocalValue(num.toFixed(currentPrecision));
      }
    }
  };

  const handleWheel = React.useCallback(
    (e: WheelEvent) => {
      if (isFocused && !isLocked) {
        e.preventDefault();
        const direction = e.deltaY > 0 ? -1 : 1;
        const stepModifier = e.ctrlKey ? 10 : 1;
        const delta = direction * currentStep * stepModifier;
        handleUpdate(Math.max(Math.min(value + delta, currentMax), currentMin));
      }
    },
    [isFocused, isLocked, currentStep, value, currentMax, currentMin, handleUpdate]
  );

  React.useEffect(() => {
    const el = inputRef.current;
    if (el) {
      el.addEventListener('wheel', handleWheel, { passive: false });
      return () => el.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  return (
    <div className={cn('flex flex-col gap-1 w-full flex-shrink-0', className)}>
      <div className="flex justify-between items-center px-0.5 flex-shrink-0">
        {currentLabel && (
          <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 flex items-center gap-2">
            {currentLabel}
            {currentHelperText && <AppTooltip text={currentHelperText} />}
            {isInvalid && (
              <div className="relative group/warning">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded shadow-xl whitespace-normal break-words max-w-[280px] min-w-[150px] opacity-0 group-hover/warning:opacity-100 transition-opacity pointer-events-none z-[999]">
                  {currentErrorMsg || `Range: [${currentMin} .. ${currentMax}]`}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-red-600" />
                </div>
              </div>
            )}
          </label>
        )}

        {currentMin !== -Infinity && currentMax !== Infinity && !isLocked && !hideSliderToggle && (
          <button
            type="button"
            onClick={() => setShowSlider(!showSlider)}
            className="text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal rounded"
            title="Toggle Slider/Input"
          >
            {showSlider ? <Hash size={14} /> : <SlidersHorizontal size={14} />}
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className={cn(
          'group relative flex bg-surface-panel dark:bg-midnight-700 border rounded-md transition-all duration-200 shadow-sm w-full h-8 flex-shrink-0 overflow-hidden items-center',
          isFocused
            ? 'border-teal ring-2 ring-teal/20 dark:ring-teal/30'
            : 'border-surface-border dark:border-midnight-600 hover:border-surface-border-focus dark:hover:border-surface-border-focus',
          isInvalid ? 'border-red-500 bg-red-50/10 dark:bg-red-950/20' : '',
          isLocked && 'bg-dusty-950/40 dark:bg-midnight-950/60 cursor-not-allowed opacity-75'
        )}
      >
        {leadingText && (
          <div className="pl-2 pr-0 text-dusty-400 dark:text-midnight-400 font-mono tabular-nums tracking-normal text-sm select-none">
            {leadingText}
          </div>
        )}

        {isLocked && (
          <div className="absolute left-2 text-dusty-400 dark:text-midnight-500">
            <Lock size={14} />
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={localValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          disabled={isLocked}
          className={cn(
            'flex-1 min-w-0 h-full bg-transparent px-2 text-sm font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 focus:outline-none text-center',
            isLocked && 'pl-7 text-dusty-400 dark:text-midnight-500 cursor-not-allowed',
            isInvalid && 'text-red-500'
          )}
          {...props}
        />

        {/* Desktop Controls (Vertical Arrows) */}
        {!isLocked && !isTouch && (
          <div className="flex flex-col flex-shrink-0 border-l border-surface-border dark:border-midnight-600 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity h-full">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleUpdate(
                  Math.max(
                    Math.min(value + (e.ctrlKey ? currentStep * 10 : currentStep), currentMax),
                    currentMin
                  )
                );
              }}
              className="px-0.5 h-[16px] hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark flex items-center justify-center border-b border-surface-border/60 dark:border-midnight-600/50 transition-colors"
            >
              <ChevronUp size={10} strokeWidth={2} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleUpdate(
                  Math.max(
                    Math.min(value - (e.ctrlKey ? currentStep * 10 : currentStep), currentMax),
                    currentMin
                  )
                );
              }}
              className="px-0.5 h-[16px] hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark flex items-center justify-center transition-colors"
            >
              <ChevronDown size={10} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* Touch Controls (Horizontal Buttons) */}
        {!isLocked && isTouch && (
          <div className="flex flex-shrink-0 border-l border-surface-border dark:border-midnight-600 h-full">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleUpdate(Math.max(Math.min(value - currentStep, currentMax), currentMin));
              }}
              className="w-8 h-full bg-surface-panel dark:bg-midnight-800/40 hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 active:text-teal flex items-center justify-center border-r border-surface-border dark:border-midnight-600 transition-colors"
            >
              <Minus size={14} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleUpdate(Math.max(Math.min(value + currentStep, currentMax), currentMin));
              }}
              className="w-8 h-full bg-surface-panel dark:bg-midnight-800/40 hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 active:text-teal flex items-center justify-center transition-colors"
            >
              <Plus size={14} strokeWidth={2.5} />
            </button>
          </div>
        )}

        {unit && (
          <button
            onClick={onUnitChange}
            type="button"
            className={cn(
              'px-1.5 h-full text-[10px] font-bold font-mono tabular-nums tracking-normal text-dusty-400 dark:text-midnight-400 border-l border-surface-border dark:border-midnight-600 bg-surface-elevated/50 dark:bg-midnight-800/50 flex items-center justify-center flex-shrink-0 min-w-[50px] sm:min-w-[28px] whitespace-nowrap',
              onUnitChange &&
                'cursor-pointer hover:text-teal dark:hover:text-teal-text-dark transition-colors'
            )}
          >
            {unit}
          </button>
        )}

        {/* Validation Tooltip */}
        <AnimatePresence>
          {isInvalid && isFocused && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -top-12 left-0 w-full min-w-[150px] max-w-xs bg-red-600 text-white text-[10px] px-2 py-1 rounded shadow-lg pointer-events-none whitespace-normal break-words z-[9999]"
            >
              <div className="flex items-center gap-1">
                <Info size={12} />
                <span>{currentErrorMsg || `Range required: ${currentMin} to ${currentMax}`}</span>
              </div>
              <div className="absolute -bottom-1 left-4 w-2 h-2 bg-red-600 rotate-45" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Slider attached below in document flow */}
      <AnimatePresence>
        {showSlider && !isLocked && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-surface-panel dark:bg-midnight-800 border border-surface-border dark:border-midnight-600 rounded-md p-2 shadow-sm">
              <input
                type="range"
                min={currentMin}
                max={currentMax}
                step={currentStep}
                value={value}
                onChange={(e) => handleUpdate(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-surface-elevated dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
