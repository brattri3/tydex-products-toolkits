import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronUp, ChevronDown, Lock, Info, SlidersHorizontal, Hash } from "lucide-react";
import { cn } from "../../lib/utils";
import { AppTooltip } from "./AppTooltip";
import { parseMathExpression } from "../../utils/mathParser";

export interface AppInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  isLocked?: boolean;
  isAutoCalc?: boolean;
  value: number;
  onChange: (value: number) => void;
  onUnitChange?: () => void;
  onValidityChange?: (isValid: boolean) => void;
  errorTooltipMessage?: string;
  helperText?: string;
}

export const AppInput = ({
  label,
  unit,
  onUnitChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision = 2,
  isLocked,
  isAutoCalc,
  value,
  onChange,
  onValidityChange,
  errorTooltipMessage,
  className,
  helperText,
  ...props
}: AppInputProps) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const [localValue, setLocalValue] = React.useState(value.toString());
  const [showSlider, setShowSlider] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Sync local value when external value changes
  React.useEffect(() => {
    if (!isFocused) {
      setLocalValue(value.toFixed(precision));
    }
  }, [value, precision, isFocused]);

  const isInvalid = value < min || value > max;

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

  const handleUpdate = (newValue: number) => {
    if (isLocked) return;
    // Removed automatic internal clamping - the component remains atomic regarding its value.
    // The caller (or the button handlers) should handle clamping if they need it.
    const formatted = newValue.toFixed(precision);
    onChange(Number(formatted));
    setLocalValue(formatted);
  };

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
        setLocalValue(mathResult.toFixed(precision));
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const stepModifier = e.ctrlKey ? 10 : 1;
      const change = (e.key === 'ArrowUp' ? step : -step) * stepModifier;
      handleUpdate(Math.max(Math.min(value + change, max), min));
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    
    const mathResult = parseMathExpression(localValue);
    if (mathResult !== null) {
      handleUpdate(mathResult);
      setLocalValue(mathResult.toFixed(precision));
    } else {
      const num = parseFloat(localValue);
      if (isNaN(num)) {
        setLocalValue(value.toFixed(precision));
      } else {
        handleUpdate(num);
        setLocalValue(num.toFixed(precision));
      }
    }
  };

  const handleWheel = (e: WheelEvent) => {
    if (isFocused && !isLocked) {
      e.preventDefault();
      const direction = e.deltaY > 0 ? -1 : 1;
      const stepModifier = e.ctrlKey ? 10 : 1;
      const delta = direction * step * stepModifier;
      handleUpdate(Math.max(Math.min(value + delta, max), min));
    }
  };

  React.useEffect(() => {
    const el = inputRef.current;
    if (el) {
      el.addEventListener("wheel", handleWheel, { passive: false });
      return () => el.removeEventListener("wheel", handleWheel);
    }
  }, [value, isFocused, isLocked, step]);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex justify-between items-center px-0.5">
        {label && (
          <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 flex items-center gap-2">
            {label}
            {helperText && (
              <AppTooltip text={helperText} />
            )}
            {isInvalid && (
              <div className="relative group/warning">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded shadow-xl whitespace-normal break-words max-w-[280px] min-w-[150px] opacity-0 group-hover/warning:opacity-100 transition-opacity pointer-events-none z-[999]">
                  {errorTooltipMessage || `Range: [${min} .. ${max}]`}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-red-600" />
                </div>
              </div>
            )}
          </label>
        )}
        
        {isAutoCalc && (
          <button
            onClick={() => setShowSlider(!showSlider)}
            className="text-dusty-500 dark:text-midnight-400 hover:text-teal transition-colors"
            title="Toggle Slider/Input"
          >
            {showSlider ? <Hash size={14} /> : <SlidersHorizontal size={14} />}
          </button>
        )}
      </div>

      <div 
        ref={containerRef}
        className={cn(
          "group relative flex items-center bg-dusty-900 dark:bg-midnight-700 border rounded-md transition-all duration-200 shadow-sm",
          isFocused ? "border-teal ring-1 ring-teal/20" : "border-dusty-600 dark:border-midnight-600",
          isInvalid ? "border-red-500 bg-red-50/10" : "",
          isLocked && "bg-dusty-950/50 dark:bg-midnight-950/50"
        )}
      >
        {isLocked && (
          <div className="absolute left-2 text-dusty-500 dark:text-midnight-500">
            <Lock size={14} />
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          value={localValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          disabled={isLocked}
          className={cn(
            "w-full h-8 bg-transparent px-3 text-sm font-mono text-dusty-100 dark:text-midnight-100 focus:outline-none",
            isLocked && "pl-8 text-dusty-500 dark:text-midnight-500 cursor-not-allowed",
            isInvalid && "text-red-500"
          )}
          {...props}
        />

        {unit && (
          <button
            onClick={onUnitChange}
            type="button"
            className={cn(
              "px-2 py-1 text-[10px] font-bold text-dusty-400 dark:text-midnight-400 border-l border-dusty-600 dark:border-midnight-600 bg-dusty-700/30 dark:bg-midnight-800/30",
              onUnitChange && "cursor-pointer hover:text-teal transition-colors"
            )}
          >
            {unit}
          </button>
        )}

        {/* Precision Step Controls */}
        {!isLocked && !showSlider && (
          <div className="flex flex-col border-l border-dusty-600 dark:border-midnight-600 last:rounded-r-md overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onMouseDown={(e) => { e.preventDefault(); handleUpdate(Math.max(Math.min(value + (e.ctrlKey ? step * 10 : step), max), min)); }}
              className="px-1.5 h-[16px] hover:bg-dusty-600 dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100 border-b border-dusty-600/50 dark:border-midnight-600/50 flex items-center justify-center"
            >
              <ChevronUp size={12} />
            </button>
            <button
              onMouseDown={(e) => { e.preventDefault(); handleUpdate(Math.max(Math.min(value - (e.ctrlKey ? step * 10 : step), max), min)); }}
              className="px-1.5 h-[16px] hover:bg-dusty-600 dark:hover:bg-midnight-600 text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100 flex items-center justify-center"
            >
              <ChevronDown size={12} />
            </button>
          </div>
        )}

        {/* Slider Overlay (if enabled) */}
        <AnimatePresence>
          {showSlider && !isLocked && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute -bottom-12 left-0 right-0 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-md p-2 shadow-xl z-30"
            >
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => handleUpdate(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal"
              />
            </motion.div>
          )}
        </AnimatePresence>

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
                <span>{errorTooltipMessage || `Range required: ${min} to ${max}`}</span>
              </div>
              <div className="absolute -bottom-1 left-4 w-2 h-2 bg-red-600 rotate-45" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
