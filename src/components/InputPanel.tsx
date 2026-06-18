import React from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Wand2, HelpCircle } from 'lucide-react';
import clsx from 'clsx';
import { AppState } from '../types';
import { Tooltip } from './Tooltip';

interface InputPanelProps {
  state: AppState;
  onChange: (updates: Partial<AppState>) => void;
  onCalculate: () => void;
  onRecalculate: () => void;
}

// Reusable styled input component
const NumberInput = ({ 
  label, 
  value, 
  onChange, 
  min, 
  max, 
  step, 
  error,
  helpText
}: { 
  label: string; 
  value: number; 
  onChange: (val: number) => void; 
  min?: number; 
  max?: number; 
  step?: number; 
  error?: boolean;
  helpText?: string;
}) => {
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
        <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{label}</label>
        {helpText && (
          <Tooltip text={helpText}>
            <HelpCircle size={12} className="text-dusty-500 dark:text-midnight-400" />
          </Tooltip>
        )}
      </div>
      <input 
        ref={inputRef}
        type="number"
        min={min}
        max={max}
        step={step}
        value={Number.isNaN(value) ? '' : value}
        onChange={(e) => onChange(e.target.value === '' ? NaN : parseFloat(e.target.value))}
        className={clsx(
          "px-3 py-1.5 bg-dusty-900 dark:bg-midnight-700 border rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 cursor-ns-resize",
          error 
            ? "border-red-400 focus:ring-red-500 focus:border-red-500 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-400" 
            : "border-dusty-600 dark:border-midnight-600 focus:ring-teal focus:border-teal text-dusty-100 dark:text-midnight-100"
        )}
      />
    </div>
  );
};

// Resuable angle input (can be slider or number input)
const AngleInput = ({ label, value, onChange, isSlider }: any) => {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const valueRef = React.useRef(value);
  const onChangeRef = React.useRef(onChange);

  React.useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
  }, [value, onChange]);

  React.useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (document.activeElement === el) {
        e.preventDefault();
        const delta = -Math.sign(e.deltaY);
        // Slider step is 0.1, number input step is 0.01
        const s = isSlider ? 0.1 : 0.01;
        const curVal = Number.isNaN(valueRef.current) ? 0 : valueRef.current;
        let newVal = curVal + delta * s;
        
        newVal = Math.max(0, Math.min(180, newVal));
        const decimals = isSlider ? 1 : 2;
        newVal = parseFloat(newVal.toFixed(decimals));
        
        onChangeRef.current(newVal);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [isSlider]);

  return (
    <div className="flex flex-col gap-1.5 flex-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{label}</label>
        {isSlider && <span className="text-xs text-teal font-mono bg-teal-light dark:bg-teal-dark px-1.5 rounded">{value.toFixed(1)}°</span>}
      </div>
      {isSlider ? (
        <div className="py-1">
          <input 
            ref={inputRef}
            type="range" min="0" max="180" step="0.1" 
            value={Number.isNaN(value) ? 0 : value} onChange={e => onChange(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal"
          />
        </div>
      ) : (
        <input 
          ref={inputRef}
          type="number" min="0" max="180" step="0.01" 
          value={Number.isNaN(value) ? '' : value} onChange={e => onChange(e.target.value === '' ? NaN : parseFloat(e.target.value))}
          className="px-3 py-1.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal focus:border-teal text-dusty-100 dark:text-midnight-100 cursor-ns-resize"
        />
      )}
    </div>
  );
};

// Reusable styled select component
const SelectInput = ({ 
  label, 
  value, 
  onChange, 
  options 
}: { 
  label: React.ReactNode; 
  value: string; 
  onChange: (val: string) => void; 
  options: { value: string; label: string }[];
}) => (
  <div className="flex flex-col gap-1.5 flex-1">
    <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{label}</label>
    <select 
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-1.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal focus:border-teal text-dusty-100 dark:text-midnight-100"
    >
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  </div>
);

// Input with tolerance (plus-minus)
const ToleranceInput = ({ 
  label, 
  value, 
  onChange, 
  min, 
  max, 
  step,
  tolValue,
  onTolChange,
  tolMin,
  tolMax,
  tolStep,
  helpText
}: { 
  label: string; 
  value: number; 
  onChange: (val: number) => void; 
  min?: number; 
  max?: number; 
  step?: number;
  tolValue: number;
  onTolChange: (val: number) => void;
  tolMin: number;
  tolMax: number;
  tolStep: number;
  helpText?: string;
}) => {
  const valueRef = React.useRef(value);
  const tolValueRef = React.useRef(tolValue);
  const onChangeRef = React.useRef(onChange);
  const onTolChangeRef = React.useRef(onTolChange);
  
  const minRef = React.useRef(min);
  const maxRef = React.useRef(max);
  const stepRef = React.useRef(step);
  const tolMinRef = React.useRef(tolMin);
  const tolMaxRef = React.useRef(tolMax);
  const tolStepRef = React.useRef(tolStep);

  React.useEffect(() => {
    valueRef.current = value;
    tolValueRef.current = tolValue;
    onChangeRef.current = onChange;
    onTolChangeRef.current = onTolChange;
    minRef.current = min;
    maxRef.current = max;
    stepRef.current = step;
    tolMinRef.current = tolMin;
    tolMaxRef.current = tolMax;
    tolStepRef.current = tolStep;
  }, [value, tolValue, onChange, onTolChange, min, max, step, tolMin, tolMax, tolStep]);

  const mainInputRef = React.useRef<HTMLInputElement>(null);
  const tolInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const active = document.activeElement;
      if (active === mainInputRef.current) {
        e.preventDefault();
        const delta = -Math.sign(e.deltaY);
        const s = stepRef.current || 1;
        const curVal = Number.isNaN(valueRef.current) ? 0 : valueRef.current;
        let newVal = curVal + delta * s;
        if (minRef.current !== undefined) newVal = Math.max(minRef.current, newVal);
        if (maxRef.current !== undefined) newVal = Math.min(maxRef.current, newVal);
        const decimals = s.toString().split('.')[1]?.length || 0;
        onChangeRef.current(parseFloat(newVal.toFixed(decimals)));
      } else if (active === tolInputRef.current) {
        e.preventDefault();
        const delta = -Math.sign(e.deltaY);
        const s = tolStepRef.current || 1;
        const curVal = Number.isNaN(tolValueRef.current) ? 0 : tolValueRef.current;
        let newVal = curVal + delta * s;
        if (tolMinRef.current !== undefined) newVal = Math.max(tolMinRef.current, newVal);
        if (tolMaxRef.current !== undefined) newVal = Math.min(tolMaxRef.current, newVal);
        const decimals = s.toString().split('.')[1]?.length || 0;
        onTolChangeRef.current(parseFloat(newVal.toFixed(decimals)));
      }
    };

    mainInputRef.current?.addEventListener('wheel', handleWheel, { passive: false });
    tolInputRef.current?.addEventListener('wheel', handleWheel, { passive: false });
    
    return () => {
      mainInputRef.current?.removeEventListener('wheel', handleWheel);
      tolInputRef.current?.removeEventListener('wheel', handleWheel);
    };
  }, []);

  return (
    <div className="flex flex-col gap-1.5 flex-1">
      <div className="flex items-center gap-1">
        <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{label}</label>
        {helpText && (
          <Tooltip text={helpText}>
            <HelpCircle size={12} className="text-dusty-500 dark:text-midnight-400" />
          </Tooltip>
        )}
      </div>
      <div 
        className="flex items-center bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-md shadow-sm transition-colors focus-within:ring-2 focus-within:ring-teal focus-within:border-teal overflow-hidden"
      >
        <input 
          ref={mainInputRef}
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number.isNaN(value) ? '' : value}
          onChange={(e) => onChange(e.target.value === '' ? NaN : parseFloat(e.target.value))}
          className="flex-1 min-w-0 px-3 py-1.5 bg-transparent border-none focus:ring-0 text-sm text-dusty-100 dark:text-midnight-100 cursor-ns-resize"
        />
        <span className="text-slate-400 font-medium select-none px-0.5">±</span>
        <input 
          ref={tolInputRef}
          type="number"
          min={tolMin}
          max={tolMax}
          step={tolStep}
          value={Number.isNaN(tolValue) ? '' : tolValue}
          onChange={(e) => onTolChange(e.target.value === '' ? NaN : parseFloat(e.target.value))}
          className="w-14 px-1 py-1.5 bg-transparent border-none focus:ring-0 text-sm text-dusty-100 dark:text-midnight-100 text-center cursor-ns-resize"
          placeholder="Tol."
        />
      </div>
    </div>
  );
};

export const InputPanel: React.FC<InputPanelProps> = ({ state, onChange, onCalculate, onRecalculate }) => {
  const { t } = useTranslation();

  const isAchromatic = state.optMode === 'achromatic';
  
  const isStartValid = state.wlStart >= state.wlMin && state.wlStart <= state.wlMax;
  const isEndValid = state.wlEnd >= state.wlMin && state.wlEnd <= state.wlMax;
  const isRangeValid = !isAchromatic || state.wlStart < state.wlEnd;
  
  const isFormValid = isStartValid && (!isAchromatic || isEndValid) && isRangeValid;

  const handleAngleChange = (index: number, val: number) => {
    const newAngles = [...state.angles];
    newAngles[index] = val;
    onChange({ angles: newAngles });
  };

  return (
    <div className="w-full md:w-85 lg:w-96 flex-shrink-0 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm p-5 flex flex-col gap-6 overflow-y-auto max-h-full transition-colors duration-300">
      
      {/* Input State Section */}
      <section className="flex flex-col gap-3">
        <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm border-b border-dusty-600 dark:border-midnight-600 pb-2">{t('lbl_input_state')}</h3>
        <div className="grid grid-cols-2 gap-3">
          <NumberInput label={t('lbl_az_deg')} value={state.inputAzimuth} onChange={v => onChange({ inputAzimuth: Math.max(-90, Math.min(90, v)) })} min={-90} max={90} step={0.1} helpText={t('help_azimuth_input')} />
          <NumberInput label={t('lbl_ell_ba')} value={state.inputEllipticity} onChange={v => onChange({ inputEllipticity: Math.max(-1, Math.min(1, v)) })} min={-1} max={1} step={0.001} helpText={t('help_ellipticity_input')} />
        </div>
      </section>

      {/* Target Polarization Section */}
      <section className="flex flex-col gap-3">
        <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm border-b border-dusty-600 dark:border-midnight-600 pb-2">{t('lbl_target_pol')}</h3>
        <div className="grid grid-cols-2 gap-3">
          <ToleranceInput 
            label={t('lbl_az_deg')} 
            value={state.targetAzimuth} 
            onChange={v => onChange({ targetAzimuth: Math.max(-90, Math.min(90, v)) })} 
            min={-90} max={90} step={0.1} 
            tolValue={state.targetAzimuthDev}
            onTolChange={v => onChange({ targetAzimuthDev: Math.max(0, Math.min(30, v)) })}
            tolMin={0} tolMax={30} tolStep={0.1}
            helpText={t('help_azimuth_input')} 
          />
          <ToleranceInput 
            label={t('lbl_ell_ba')} 
            value={state.targetEllipticity} 
            onChange={v => onChange({ targetEllipticity: Math.max(-1, Math.min(1, v)) })} 
            min={-1} max={1} step={0.001} 
            tolValue={state.targetEllipticityDev}
            onTolChange={v => onChange({ targetEllipticityDev: Math.max(0, Math.min(1, v)) })}
            tolMin={0} tolMax={1} tolStep={0.01}
            helpText={t('help_ellipticity_input')} 
          />
        </div>
      </section>

      {/* Optimization Mode Section */}
      <section className="flex flex-col gap-3">
        <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm border-b border-dusty-600 dark:border-midnight-600 pb-2">{t('lbl_opt_mode')}</h3>
        
        <SelectInput 
          label={t('lbl_mode_selection')} 
          value={state.optMode} 
          onChange={v => onChange({ optMode: v as 'mono' | 'achromatic' })}
          options={[
            { value: 'mono', label: t('mode_mono') },
            { value: 'achromatic', label: t('mode_achromatic') }
          ]} 
        />

        <div className="grid grid-cols-2 gap-3">
          <NumberInput 
            label={isAchromatic 
              ? (state.displayUnit === 'thz' ? t('lbl_start_thz') : t('lbl_start_wl')) 
              : (state.displayUnit === 'thz' ? t('lbl_mono_thz') : t('lbl_wl_mono'))} 
            value={state.wlStart} 
            onChange={v => onChange({ wlStart: v })}
            error={!isStartValid || !isRangeValid}
            min={state.wlMin}
            max={state.wlMax}
            step={0.1}
          />
          {isAchromatic && (
            <NumberInput 
              label={state.displayUnit === 'thz' ? t('lbl_end_thz') : t('lbl_end_wl')} 
              value={state.wlEnd} 
              onChange={v => onChange({ wlEnd: v })} 
              error={!isEndValid || !isRangeValid}
              min={state.wlMin}
              max={state.wlMax}
              step={0.1}
            />
          )}
        </div>
        
        <SelectInput 
          label={
            <div className="flex items-center gap-1">
              <span>{t('lbl_priority')}</span>
              <Tooltip text={t('lbl_priority_tooltip')}>
                <HelpCircle className="w-3.5 h-3.5 text-dusty-400 hover:text-dusty-200 transition-colors" />
              </Tooltip>
            </div>
          }
          value={state.priority} 
          onChange={v => onChange({ priority: v as any })}
          options={[
            { value: 'auto', label: t('lbl_priority_auto') },
            { value: 'accuracy', label: t('lbl_priority_accuracy') },
            { value: 'stability', label: t('lbl_priority_stability') },
            { value: 'custom', label: t('lbl_priority_custom') }
          ]} 
        />
      </section>

      {/* Calculate action */}
      <div className="flex flex-col mt-2">
        <button 
          onClick={onCalculate}
          disabled={!isFormValid}
          className="flex items-center justify-center gap-2 w-full py-2 px-4 bg-teal hover:bg-teal-hover text-white font-semibold rounded-lg shadow-sm transition-colors disabled:bg-dusty-600 dark:disabled:bg-midnight-600 disabled:text-dusty-400 dark:disabled:text-midnight-400 disabled:cursor-not-allowed"
        >
          <Wand2 size={16} />
          {t('btn_calculate')}
        </button>
      </div>

      {/* Plate Orientations Section */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-dusty-600 dark:border-midnight-600 pb-2">
          <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm">{t('lbl_plate_orientations')}</h3>
          {state.autoRecalculate && <span className="text-[10px] font-bold tracking-wider uppercase text-orange-500 bg-orange-50 px-1.5 py-0.5 rounded">Real-time</span>}
        </div>
        {state.angles.map((angle, i) => (
          <AngleInput 
            key={i}
            label={t('lbl_plate_n').replace('{{n}}', (i + 1).toString())} 
            value={angle} 
            onChange={(v: number) => handleAngleChange(i, v)} 
            isSlider={state.autoRecalculate}
          />
        ))}
      </section>

      {/* Recalculate Actions */}
      <div className="flex flex-col gap-2 mt-auto pt-4 border-t border-dusty-600 dark:border-midnight-600 min-h-[48px]">
        {!state.autoRecalculate && (
          <button 
            onClick={() => onRecalculate()}
            disabled={!isFormValid}
            className="flex items-center justify-center gap-2 w-full py-2 px-4 bg-teal hover:bg-teal-hover text-white font-semibold rounded-lg shadow-sm transition-colors disabled:bg-dusty-600 dark:disabled:bg-midnight-600 disabled:text-dusty-400 dark:disabled:text-midnight-400 disabled:cursor-not-allowed"
          >
            <RefreshCw size={16} />
            {t('btn_recalculate')}
          </button>
        )}
      </div>

    </div>
  );
};
