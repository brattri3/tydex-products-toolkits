import React from 'react';
import { HelpCircle } from 'lucide-react';
import clsx from 'clsx';
import { Tooltip } from './Tooltip';

export const FormSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-2 sm:gap-3 py-2.5 sm:py-4 border-b border-dusty-600 dark:border-midnight-600 last:border-b-0">
    <h3 className="font-semibold text-dusty-100 dark:text-midnight-100 text-sm tracking-tight">
      {title}
    </h3>
    <div className="flex flex-col gap-2 sm:gap-3">{children}</div>
  </div>
);

export const NumberInput = ({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
  error,
  helpText,
}: any) => {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const valueRef = React.useRef(value);
  const stepRef = React.useRef(step);
  const minRef = React.useRef(min);
  const maxRef = React.useRef(max);
  const onChangeRef = React.useRef(onChange);

  React.useEffect(() => {
    valueRef.current = value;
    stepRef.current = step;
    minRef.current = min;
    maxRef.current = max;
    onChangeRef.current = onChange;
  }, [value, step, min, max, onChange]);

  React.useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (document.activeElement === el) {
        e.preventDefault();
        const delta = -Math.sign(e.deltaY);
        const s = stepRef.current || 1;
        const curVal = Number.isNaN(valueRef.current) ? 0 : valueRef.current;
        let newVal = curVal + delta * s;

        if (minRef.current !== undefined) newVal = Math.max(minRef.current, newVal);
        if (maxRef.current !== undefined) newVal = Math.min(maxRef.current, newVal);

        const decimals = s.toString().split('.')[1]?.length || 0;
        newVal = parseFloat(newVal.toFixed(decimals));

        onChangeRef.current(newVal);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <div className="flex flex-col gap-1.5 flex-1">
      <div className="flex items-center gap-1">
        <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">
          {label}
        </label>
        {helpText && (
          <Tooltip text={helpText}>
            <HelpCircle size={12} className="text-dusty-500 dark:text-midnight-400" />
          </Tooltip>
        )}
      </div>
      <input
        ref={inputRef}
        type="number"
        step={step}
        min={min}
        max={max}
        value={Number.isNaN(value) ? '' : value}
        onChange={(e) => onChange(e.target.value === '' ? NaN : parseFloat(e.target.value))}
        className={clsx(
          'px-3 py-1.5 bg-dusty-700 dark:bg-midnight-700 border text-dusty-100 dark:text-midnight-100 rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 cursor-ns-resize',
          error
            ? 'border-red-400 focus:ring-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-500/50'
            : 'border-dusty-600 dark:border-midnight-600 focus:ring-teal dark:focus:ring-teal/50'
        )}
      />
    </div>
  );
};

export const TextInput = ({ label, value, onChange, error }: any) => (
  <div className="flex flex-col gap-1.5 flex-1">
    <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={clsx(
        'px-3 py-1.5 bg-dusty-700 dark:bg-midnight-700 border text-dusty-100 dark:text-midnight-100 rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-2',
        error
          ? 'border-red-400 focus:ring-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-500/50'
          : 'border-dusty-600 dark:border-midnight-600 focus:ring-teal dark:focus:ring-teal/50'
      )}
    />
  </div>
);

export const CheckboxInput = ({ label, checked, onChange }: any) => (
  <label className="flex items-center gap-2 cursor-pointer group">
    <input
      type="checkbox"
      className="hidden"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <div
      className={clsx(
        'w-4 h-4 rounded border flex items-center justify-center transition-colors shadow-sm',
        checked
          ? 'bg-teal border-teal dark:bg-teal dark:border-teal'
          : 'bg-dusty-800 dark:bg-midnight-700 border-dusty-600 dark:border-midnight-600 group-hover:border-teal dark:group-hover:border-teal-hover'
      )}
    >
      {checked && <div className="w-2 h-2 rounded-sm bg-dusty-800" />}
    </div>
    <span className="text-sm text-dusty-100 dark:text-midnight-100 font-medium select-none">
      {label}
    </span>
  </label>
);

export const RadioGroup = ({ value, onChange, options, size = 'md' }: any) => (
  <div
    className={clsx(
      'flex p-1 rounded-md border transition-all duration-200',
      'bg-dusty-700 dark:bg-midnight-700 border-dusty-600 dark:border-midnight-600/50'
    )}
  >
    {options.map((opt: any) => {
      const isActive = value === opt.value;
      return (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={clsx(
            'flex-1 rounded-sm transition-all duration-200 font-bold uppercase tracking-tight',
            size === 'sm' ? 'py-0.5 text-[9px]' : 'py-1 text-[10px]',
            isActive
              ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-teal dark:text-teal'
              : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-200'
          )}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);
