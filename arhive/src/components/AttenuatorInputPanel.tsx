import React from 'react';
import { Play, Settings2 } from 'lucide-react';
import { FormSection, NumberInput, RadioGroup } from './SettingsControls';

export interface AttenuatorInputPanelProps {
  freqTarget: number;
  setFreqTarget: (val: number) => void;
  freqBandwidth: number;
  setFreqBandwidth: (val: number) => void;
  
  inputPolMode: 'unpolarized' | 'partially_polarized' | 'fully_polarized';
  setInputPolMode: (val: 'unpolarized' | 'partially_polarized' | 'fully_polarized') => void;
  
  unpolIntensity: number;
  setUnpolIntensity: (val: number) => void;
  
  stokes: { s0: number, s1: number, s2: number, s3: number };
  setStokes: (val: any) => void;
  
  fullyPol: { intensity: number, azimuth: number, ellipticity: number };
  setFullyPol: (val: any) => void;

  targetMetricMode: 'transmission' | 'attenuation';
  setTargetMetricMode: (val: 'transmission' | 'attenuation') => void;
  
  targetMetricValue: number;
  setTargetMetricValue: (val: number) => void;
  
  referenceMode: 'input' | 'parallel';
  setReferenceMode: (val: 'input' | 'parallel') => void;

  detectorType: 'sensitive' | 'insensitive';
  setDetectorType: (val: 'sensitive' | 'insensitive') => void;

  targetOutputAzimuth: number;
  setTargetOutputAzimuth: (val: number) => void;

  onCalculateOptimizer: () => void;
  disabledOptimizer: boolean;

  alpha1: number;
  setAlpha1: (val: number) => void;
  alpha2: number;
  setAlpha2: (val: number) => void;
  
  onCalculateDirect: () => void;
}

export const AttenuatorInputPanel: React.FC<AttenuatorInputPanelProps> = ({
  freqTarget, setFreqTarget,
  freqBandwidth, setFreqBandwidth,
  inputPolMode, setInputPolMode,
  unpolIntensity, setUnpolIntensity,
  stokes, setStokes,
  fullyPol, setFullyPol,
  targetMetricMode, setTargetMetricMode,
  targetMetricValue, setTargetMetricValue,
  referenceMode, setReferenceMode,
  detectorType, setDetectorType,
  targetOutputAzimuth, setTargetOutputAzimuth,
  onCalculateOptimizer, disabledOptimizer,
  alpha1, setAlpha1,
  alpha2, setAlpha2,
  onCalculateDirect,
}) => {
  // Helpers for dual display
  let secondaryDisplay = '';
  if (targetMetricMode === 'transmission') {
    const db = targetMetricValue > 0 ? 10 * Math.log10(targetMetricValue / 100) : -100;
    secondaryDisplay = `${db.toFixed(1)} dB`;
  } else {
    // attenuation
    const tr = Math.pow(10, targetMetricValue / 10);
    secondaryDisplay = `${(tr * 100).toFixed(1)} %`;
  }

  return (
    <div className="bg-dusty-800 dark:bg-midnight-800 border-x lg:border border-dusty-600 dark:border-midnight-600 lg:rounded-xl shadow-sm flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-6">
        
        {/* BLOCK 1: НАСТРОЙКА ЭКСПЕРИМЕНТА */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-dusty-700/50 dark:border-midnight-600/50">
             <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
               <Settings2 size={13} />
             </div>
             <h3 className="text-sm font-bold text-dusty-100 dark:text-midnight-100">1. Experiment Setup</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <NumberInput 
              label="Cent. Freq. (THz)" 
              value={freqTarget} 
              onChange={setFreqTarget} 
              step={0.05} min={0.1} max={5.0} 
            />
            <NumberInput 
              label="Bandwidth (THz)" 
              value={freqBandwidth} 
              onChange={setFreqBandwidth} 
              step={0.05} min={0.05} max={1.0} 
            />
          </div>

          <FormSection title="Input Polarization">
            <RadioGroup 
              value={inputPolMode} 
              onChange={setInputPolMode as any}
              options={[
                { value: 'unpolarized', label: 'Unpolarized' },
                { value: 'partially_polarized', label: 'Partially Pol.' },
                { value: 'fully_polarized', label: 'Fully Polarized' }
              ]}
              layout="vertical"
            />
          </FormSection>

          {inputPolMode === 'unpolarized' && (
            <NumberInput 
              label="Intensity (W/m²)" 
              value={unpolIntensity} 
              onChange={setUnpolIntensity} 
              step={0.1} min={0} 
            />
          )}

          {inputPolMode === 'partially_polarized' && (
            <div className="grid grid-cols-1 gap-3">
              <NumberInput 
                label="Intensity (S0)" 
                value={stokes.s0} 
                onChange={(v: number) => setStokes({...stokes, s0: v})} 
                step={0.1} 
              />
              <NumberInput 
                label="Linear Horiz/Vert (S1)" 
                value={stokes.s1} 
                onChange={(v: number) => setStokes({...stokes, s1: v})} 
                step={0.1} 
              />
              <NumberInput 
                label="Linear ±45° (S2)" 
                value={stokes.s2} 
                onChange={(v: number) => setStokes({...stokes, s2: v})} 
                step={0.1} 
              />
              <NumberInput 
                label="Circular Right/Left (S3)" 
                value={stokes.s3} 
                onChange={(v: number) => setStokes({...stokes, s3: v})} 
                step={0.1} 
              />
            </div>
          )}

          {inputPolMode === 'fully_polarized' && (
            <div className="grid grid-cols-1 gap-3">
              <NumberInput 
                label="Intensity" 
                value={fullyPol.intensity} 
                onChange={(v: number) => setFullyPol({...fullyPol, intensity: v})} 
                step={0.1} min={0} 
              />
              <div className="grid grid-cols-2 gap-3">
                <NumberInput 
                  label="Azimuth (°)" 
                  value={fullyPol.azimuth} 
                  onChange={(v: number) => setFullyPol({...fullyPol, azimuth: v})} 
                  step={1} 
                />
                <NumberInput 
                  label="Ellipticity (°)" 
                  value={fullyPol.ellipticity} 
                  onChange={(v: number) => setFullyPol({...fullyPol, ellipticity: v})} 
                  step={1} 
                />
              </div>
            </div>
          )}
        </div>

        {/* BLOCK 2: ОПТИМИЗАТОР УГЛОВ */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-dusty-700/50 dark:border-midnight-600/50 mt-4">
             <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
               <Settings2 size={13} />
             </div>
             <h3 className="text-sm font-bold text-dusty-100 dark:text-midnight-100">2. Rotator Optimizer</h3>
          </div>

          <FormSection title="Target Mode">
             <div className="flex w-full bg-dusty-900 dark:bg-midnight-900 p-1 rounded-lg border border-dusty-700 dark:border-midnight-600">
               <button 
                 onClick={() => setTargetMetricMode('transmission')}
                 className={`flex-1 text-[11px] py-1.5 font-bold uppercase rounded transition-colors ${targetMetricMode === 'transmission' ? 'bg-dusty-700 text-white shadow-sm' : 'text-dusty-400 hover:text-dusty-200'}`}
               >
                 Transmission %
               </button>
               <button 
                 onClick={() => setTargetMetricMode('attenuation')}
                 className={`flex-1 text-[11px] py-1.5 font-bold uppercase rounded transition-colors ${targetMetricMode === 'attenuation' ? 'bg-dusty-700 text-white shadow-sm' : 'text-dusty-400 hover:text-dusty-200'}`}
               >
                 Attenuation dB
               </button>
             </div>
          </FormSection>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-end">
              <label className="text-xs font-bold text-dusty-300 dark:text-midnight-200">
                {targetMetricMode === 'transmission' ? 'Goal Transmission (%)' : 'Goal Attenuation (dB)'}
              </label>
              <span className="text-[10px] text-dusty-500 font-mono">equiv. {secondaryDisplay}</span>
            </div>
            <input 
              type="number"
              value={targetMetricValue}
              onChange={(e) => setTargetMetricValue(parseFloat(e.target.value) || 0)}
              step={targetMetricMode === 'transmission' ? 1 : 0.5}
              className="w-full bg-dusty-900 dark:bg-midnight-900 border border-dusty-700 dark:border-midnight-600 text-dusty-100 dark:text-midnight-100 text-sm rounded-lg p-2 focus:outline-none focus:border-teal font-mono placeholder-dusty-600"
            />
          </div>

          <FormSection title="Reference Level">
            <RadioGroup 
              value={referenceMode} 
              onChange={setReferenceMode as any}
              options={[
                { value: 'input', label: 'Rel. to Input Intensity' },
                { value: 'parallel', label: 'Rel. to Parallel Rotators' }
              ]}
              layout="vertical"
            />
          </FormSection>

          <FormSection title="Detector Type">
            <RadioGroup 
              value={detectorType} 
              onChange={setDetectorType as any}
              options={[
                { value: 'sensitive', label: 'Polarization-Sensitive' },
                { value: 'insensitive', label: 'Pol. Insensitive' }
              ]}
              layout="vertical"
            />
          </FormSection>

          <NumberInput 
            label="Target Output Azimuth (°)" 
            value={targetOutputAzimuth} 
            onChange={setTargetOutputAzimuth} 
            step={5} min={-90} max={90} 
            helpText="Orientation of linearly polarized output."
          />

          <button
            onClick={onCalculateOptimizer}
            disabled={disabledOptimizer}
            className="w-full bg-teal text-white hover:bg-teal-hover py-3 px-4 rounded-lg font-bold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
          >
            <Play size={16} fill="currentColor" /> SOLVE INVERSE PROBLEM
          </button>
        </div>

        {/* BLOCK 3: ПРЯМОЕ УПРАВЛЕНИЕ */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-dusty-700/50 dark:border-midnight-600/50 mt-4">
             <div className="w-5 h-5 flex items-center justify-center bg-dusty-600/30 rounded text-dusty-300">
               <Settings2 size={13} />
             </div>
             <h3 className="text-sm font-bold text-dusty-100 dark:text-midnight-100">3. Direct Rotator Control</h3>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <NumberInput 
              label="Rotator 1 Angle (°)" 
              value={alpha1} 
              onChange={setAlpha1} 
              step={1} 
            />
            <NumberInput 
              label="Rotator 2 Angle (°)" 
              value={alpha2} 
              onChange={setAlpha2} 
              step={1} 
            />
          </div>

          <button
            onClick={onCalculateDirect}
            disabled={disabledOptimizer}
            className="w-full bg-dusty-700 text-white hover:bg-dusty-600 dark:bg-midnight-600 dark:hover:bg-midnight-500 py-3 px-4 rounded-lg text-sm font-bold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mt-2"
          >
            RECALCULATE OUTPUT
          </button>
        </div>

      </div>
    </div>
  );
};

