import * as React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, ChevronUp, ChevronDown, Hash, SlidersHorizontal, Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AppTooltip } from './AppTooltip';
import { parseMathExpression } from '../../utils/mathParser';
import { useTouchDevice } from '../../hooks/useTouchDevice';

export interface DualInputUnitConfig {
  min?: number;
  max?: number;
  tolMin?: number;
  tolMax?: number;
  step?: number;
  tolStep?: number;
  precision?: number;
  tolPrecision?: number;
  unit?: string;
  helperText?: string;
}

export interface AppDualInputProps {
  label?: string;
  value: number;
  tolerance: number;
  onChange: (value: number, tolerance: number) => void;
  isLocked?: boolean;
  unit?: string;
  onUnitChange?: () => void;

  // PRIMARY CONFIG
  min?: number;
  max?: number;
  tolMin?: number;
  tolMax?: number;
  step?: number;
  tolStep?: number;
  precision?: number;
  tolPrecision?: number;
  helperText?: string;

  // ALT CONFIG
  altMin?: number;
  altMax?: number;
  altTolMin?: number;
  altTolMax?: number;
  altStep?: number;
  altTolStep?: number;
  altPrecision?: number;
  altTolPrecision?: number;
  altHelperText?: string;

  isAltUnit?: boolean;
  className?: string;
  altLabel?: string;
}

export const AppDualInput = ({
  label,
  altLabel,
  value,
  tolerance,
  onChange,
  isLocked,
  unit,
  onUnitChange,

  min = -Infinity,
  max = Infinity,
  tolMin = 0,
  tolMax = Infinity,
  step = 1,
  tolStep = 0.1,
  precision = 2,
  tolPrecision = 2,
  helperText,

  altMin,
  altMax,
  altTolMin,
  altTolMax,
  altStep,
  altTolStep,
  altPrecision,
  altTolPrecision,
  altHelperText,

  isAltUnit,
  className,
}: AppDualInputProps) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = React.useState<'value' | 'tolerance' | null>(null);

  const curMin = isAltUnit && altMin !== undefined ? altMin : min;
  const curMax = isAltUnit && altMax !== undefined ? altMax : max;
  const curTolMin = isAltUnit && altTolMin !== undefined ? altTolMin : tolMin;
  const curTolMax = isAltUnit && altTolMax !== undefined ? altTolMax : tolMax;
  const curStep = isAltUnit && altStep !== undefined ? altStep : step;
  const curTolStep = isAltUnit && altTolStep !== undefined ? altTolStep : tolStep;
  const curPrec = isAltUnit && altPrecision !== undefined ? altPrecision : precision;
  const curTolPrec = isAltUnit && altTolPrecision !== undefined ? altTolPrecision : tolPrecision;
  const curHelp = isAltUnit && altHelperText !== undefined ? altHelperText : helperText;
  const curLabel = isAltUnit && altLabel !== undefined ? altLabel : label;

  const [localVal, setLocalVal] = React.useState(value.toFixed(curPrec));
  const [localTol, setLocalTol] = React.useState(tolerance.toFixed(curTolPrec));
  const [showSlider, setShowSlider] = React.useState(false);
  const isTouch = useTouchDevice();

  React.useEffect(() => {
    if (isFocused !== 'value') setLocalVal(value.toFixed(curPrec));
  }, [value, curPrec, isFocused]);

  React.useEffect(() => {
    if (isFocused !== 'tolerance') setLocalTol(tolerance.toFixed(curTolPrec));
  }, [tolerance, curTolPrec, isFocused]);

  const handleValueUpdate = React.useCallback(
    (v: number) => {
      if (isLocked) return;
      const clamped = Math.max(Math.min(v, curMax), curMin);
      const formatted = clamped.toFixed(curPrec);
      onChange(Number(formatted), tolerance);
      setLocalVal(formatted);
    },
    [isLocked, curMax, curMin, curPrec, onChange, tolerance]
  );

  const handleTolUpdate = React.useCallback(
    (t: number) => {
      if (isLocked) return;
      const clamped = Math.max(Math.min(t, curTolMax), curTolMin);
      const formatted = clamped.toFixed(curTolPrec);
      onChange(value, Number(formatted));
      setLocalTol(formatted);
    },
    [isLocked, curTolMax, curTolMin, curTolPrec, onChange, value]
  );

  const onKeyDown = (e: React.KeyboardEvent, type: 'value' | 'tolerance') => {
    if (e.key === 'Enter') {
      const res = parseMathExpression(type === 'value' ? localVal : localTol);
      if (res !== null) {
        if (type === 'value') handleValueUpdate(res);
        else handleTolUpdate(res);
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const mult = e.ctrlKey ? 10 : 1;
      const s = type === 'value' ? curStep : curTolStep;
      const v = type === 'value' ? value : tolerance;
      const delta = (e.key === 'ArrowUp' ? s : -s) * mult;
      if (type === 'value') handleValueUpdate(v + delta);
      else handleTolUpdate(v + delta);
    }
  };

  const handleWheel = React.useCallback(
    (e: WheelEvent) => {
      if (!isFocused || isLocked) return;
      e.preventDefault();
      const direction = e.deltaY > 0 ? -1 : 1;
      const mult = e.ctrlKey ? 10 : 1;

      if (isFocused === 'value') {
        handleValueUpdate(value + direction * curStep * mult);
      } else {
        handleTolUpdate(tolerance + direction * curTolStep * mult);
      }
    },
    [isFocused, isLocked, value, tolerance, curStep, curTolStep, handleValueUpdate, handleTolUpdate]
  );

  React.useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.addEventListener('wheel', handleWheel, { passive: false });
      return () => el.removeEventListener('wheel', handleWheel);
    }
  }, [handleWheel]);

  return (
    <div className={cn('flex flex-col gap-1 w-full', className)}>
      <div className="flex justify-between items-center px-0.5">
        {curLabel && (
          <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 flex items-center gap-2">
            {curLabel}
            {curHelp && <AppTooltip text={curHelp} />}
          </label>
        )}
        {curMin !== -Infinity && curMax !== Infinity && !isLocked && (
          <button
            type="button"
            onClick={() => setShowSlider(!showSlider)}
            className="text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal rounded"
            title="Toggle Sliders/Input"
          >
            {showSlider ? <Hash size={14} /> : <SlidersHorizontal size={14} />}
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className={cn(
          'group relative flex items-center bg-surface-panel dark:bg-midnight-700 border rounded-md transition-all duration-200 shadow-sm w-full h-8 overflow-hidden',
          isFocused
            ? 'border-teal ring-2 ring-teal/20 dark:ring-teal/30'
            : 'border-surface-border dark:border-midnight-600 hover:border-surface-border-focus dark:hover:border-surface-border-focus',
          isLocked && 'bg-dusty-950/40 dark:bg-midnight-950/60 cursor-not-allowed opacity-75'
        )}
      >
        {/* Left Controls (Value) */}
        {!isLocked && !isTouch && (
          <div className="flex flex-col border-r border-surface-border dark:border-midnight-600 first:rounded-l-md overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity h-full">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleValueUpdate(value + (e.ctrlKey ? curStep * 10 : curStep));
              }}
              className="px-0.5 h-[16px] hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark flex items-center justify-center border-b border-surface-border/60 dark:border-midnight-600/50 transition-colors"
            >
              <ChevronUp size={10} strokeWidth={2} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleValueUpdate(value - (e.ctrlKey ? curStep * 10 : curStep));
              }}
              className="px-0.5 h-[16px] hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark flex items-center justify-center transition-colors"
            >
              <ChevronDown size={10} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* Left Controls (Touch Value) */}
        {!isLocked && isTouch && (
          <div className="flex border-r border-surface-border dark:border-midnight-600 h-full">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleValueUpdate(value - curStep);
              }}
              className="w-6 h-full hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 active:text-teal flex items-center justify-center border-r border-surface-border dark:border-midnight-600 transition-colors"
            >
              <Minus size={12} strokeWidth={3} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleValueUpdate(value + curStep);
              }}
              className="w-6 h-full hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 active:text-teal flex items-center justify-center transition-colors"
            >
              <Plus size={12} strokeWidth={3} />
            </button>
          </div>
        )}

        {isLocked && (
          <div className="absolute left-2 text-dusty-400 dark:text-midnight-500">
            <Lock size={12} />
          </div>
        )}

        <div className="flex items-center flex-1 min-w-0 h-full">
          <input
            type="text"
            inputMode="decimal"
            value={localVal}
            disabled={isLocked}
            onFocus={() => setIsFocused('value')}
            onBlur={() => setIsFocused(null)}
            onChange={(e) => setLocalVal(e.target.value.replace(',', '.'))}
            onKeyDown={(e) => onKeyDown(e, 'value')}
            className={cn(
              'w-full h-full bg-transparent pl-2 pr-0.5 text-sm font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 text-right focus:outline-none',
              isLocked && 'pl-7 text-dusty-400 dark:text-midnight-500 cursor-not-allowed'
            )}
          />
        </div>

        <div className="flex items-center text-dusty-400 dark:text-midnight-400 px-0 pointer-events-none select-none">
          <span className="text-[10px] font-bold">±</span>
        </div>

        <div className="flex items-center flex-1 min-w-0 h-full">
          <input
            type="text"
            inputMode="decimal"
            value={localTol}
            disabled={isLocked}
            onFocus={() => setIsFocused('tolerance')}
            onBlur={() => setIsFocused(null)}
            onChange={(e) => setLocalTol(e.target.value.replace(',', '.'))}
            onKeyDown={(e) => onKeyDown(e, 'tolerance')}
            className={cn(
              'w-full h-full bg-transparent pl-0.5 pr-2 text-sm font-mono tabular-nums tracking-normal text-dusty-100 dark:text-midnight-100 text-left focus:outline-none',
              isLocked && 'text-dusty-400 dark:text-midnight-500 cursor-not-allowed'
            )}
          />
        </div>

        {/* Right Controls (Tolerance) */}
        {!isLocked && !isTouch && (
          <div className="flex flex-col border-l border-surface-border dark:border-midnight-600 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity h-full">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleTolUpdate(tolerance + (e.ctrlKey ? curTolStep * 10 : curTolStep));
              }}
              className="px-0.5 h-[16px] hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark flex items-center justify-center border-b border-surface-border/60 dark:border-midnight-600/50 transition-colors"
            >
              <ChevronUp size={10} strokeWidth={2} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleTolUpdate(tolerance - (e.ctrlKey ? curTolStep * 10 : curTolStep));
              }}
              className="px-0.5 h-[16px] hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal-text-dark flex items-center justify-center transition-colors"
            >
              <ChevronDown size={10} strokeWidth={2} />
            </button>
          </div>
        )}

        {/* Right Controls (Touch Tolerance) */}
        {!isLocked && isTouch && (
          <div className="flex border-l border-surface-border dark:border-midnight-600 h-full">
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleTolUpdate(tolerance - curTolStep);
              }}
              className="w-6 h-full hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 active:text-teal flex items-center justify-center border-r border-surface-border dark:border-midnight-600 transition-colors"
            >
              <Minus size={12} strokeWidth={3} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleTolUpdate(tolerance + curTolStep);
              }}
              className="w-6 h-full hover:bg-surface-elevated dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 active:text-teal flex items-center justify-center transition-colors"
            >
              <Plus size={12} strokeWidth={3} />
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
      </div>

      {/* Sliders attached below in document flow */}
      <AnimatePresence>
        {showSlider && !isLocked && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-surface-panel dark:bg-midnight-800 border border-surface-border dark:border-midnight-600 rounded-md p-2 shadow-sm flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-dusty-400 dark:text-midnight-400 uppercase font-bold tracking-wider">
                  Value
                </span>
                <input
                  type="range"
                  min={curMin}
                  max={curMax}
                  step={curStep}
                  value={value}
                  onChange={(e) => handleValueUpdate(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-surface-elevated dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-dusty-400 dark:text-midnight-400 uppercase font-bold tracking-wider">
                  Tolerance
                </span>
                <input
                  type="range"
                  min={curTolMin}
                  max={curTolMax}
                  step={curTolStep}
                  value={tolerance}
                  onChange={(e) => handleTolUpdate(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-surface-elevated dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
