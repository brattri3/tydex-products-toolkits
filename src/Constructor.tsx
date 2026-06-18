import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Play, Plus, Minus } from 'lucide-react';
import clsx from 'clsx';
import { AppState, CalculationResult } from './types';
import { apiRequest } from './lib/api';
import { CalculationResultModel } from './models/ApiResponse';
import MainLayout from './components/MainLayout';

const PlotPanel = lazy(() => import('./components/PlotPanel').then(m => ({ default: m.PlotPanel })));
const SettingsPanel = lazy(() => import('./components/SettingsPanel').then(m => ({ default: m.SettingsPanel })));

// A local default state for the constructor
const DEFAULT_CONSTRUCTOR_STATE: AppState = {
  inputAzimuth: 0,
  inputEllipticity: 0,
  targetAzimuth: 0, 
  targetEllipticity: 0, 
  targetAzimuthDev: 1.0, 
  targetEllipticityDev: 0.05,
  optMode: 'achromatic',
  wlStart: 187.0,
  wlEnd: 196.0,
  priority: 'auto',
  angles: [0], 
  
  autoRecalculate: false,
  enableBootstrap: false, 
  enablePoincare: false,
  reachabilityPts: 2000,
  thicknessesString: '1000.0', 
  materialName: 'Quartz',
  bootstrapIters: 200,
  angleError: 0.5,
  sparsePts: 50,
  bwThresh: 0.05,
  optPoints: 15,
  weightEll: 1.0,
  weightAz: 1.0,
  weightPur: 1.0,
  useFlatness: false,
  useRobustness: false,
  flatnessWeight: 0.5,
  robustnessWeight: 0.5,
  plotWlStart: 100.0,
  plotWlEnd: 300.0,
  plotWlPoints: 250,
  
  showExperimentalOverlay: false,
  experimentalData: null,
  experimentalWindowSize: 500,
  useExperimentalGating: true,
  expSourceType: 'tds',
  expAzimuthOffset: 0,
  expAzimuthFlip: false,
  expAzimuthUnfold: false,
  
  e45File: null,
  e315File: null,
  i0File: null,
  i45File: null,
  i90File: null,
  i135File: null,
  
  wlMin: 50.0,
  wlMax: 600.0,
  displayUnit: 'um'
};

export default function Constructor() {
  
  // Custom states for constructor
  const [appState, setAppState] = useState<AppState>(DEFAULT_CONSTRUCTOR_STATE);
  const [thicknesses, setThicknesses] = useState<number[]>([1000]);
  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'calc'>('idle');
  const [showSettings, setShowSettings] = useState(false);
  const [resetZoomTrigger, setResetZoomTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<'inputs' | 'analysis' | 'logs'>('inputs');

  const recalcTimerRef = useRef<any>(null);

  useEffect(() => {
    if (recalcTimerRef.current) clearTimeout(recalcTimerRef.current);
    recalcTimerRef.current = setTimeout(() => {
      handleCalculate();
    }, 150);
  }, [appState.angles, thicknesses, appState.inputAzimuth, appState.inputEllipticity]);

  const handleStateChange = (updates: Partial<AppState>) => {
    setAppState(prev => ({ ...prev, ...updates }));
  };

  const setPlateCount = (count: number) => {
    if (count < 1 || count > 10) return;
    setAppState(prev => {
      const newAngles = [...prev.angles];
      while (newAngles.length < count) newAngles.push(0);
      return { ...prev, angles: newAngles.slice(0, count) };
    });
    setThicknesses(prev => {
      const newThicks = [...prev];
      while (newThicks.length < count) newThicks.push(1000);
      return newThicks.slice(0, count);
    });
  };

  const handleAngleChange = (index: number, val: number) => {
    setAppState(prev => {
      const newAngles = [...prev.angles];
      newAngles[index] = val;
      return { ...prev, angles: newAngles };
    });
  };

  const handleThicknessChange = (index: number, val: number) => {
    setThicknesses(prev => {
      const newThicks = [...prev];
      newThicks[index] = val;
      return newThicks;
    });
  };

  const handleCalculate = async () => {
    setStatus('calc');
    try {
      const c = 299.792458;
      const isThz = appState.displayUnit === 'thz';
      const isMono = appState.optMode === 'mono';
      const reqWlStart = isThz ? (isMono ? c / appState.wlStart : c / appState.wlEnd) : appState.wlStart;
      const reqWlEnd = isThz ? (isMono ? c / appState.wlStart : c / appState.wlStart) : (isMono ? appState.wlStart : appState.wlEnd);
      const reqPlotWlStart = isThz ? c / appState.plotWlEnd : appState.plotWlStart;
      const reqPlotWlEnd = isThz ? c / appState.plotWlStart : appState.plotWlEnd;

      const request = {
        wl_start: reqWlStart,
        wl_end: reqWlEnd,
        az_in: appState.inputAzimuth,
        ell_in: appState.inputEllipticity,
        target_az: 0,
        target_ell: 0,
        target_az_dev: 1,
        target_ell_dev: 0.1,
        mode: appState.optMode,
        priority: 'auto',
        current_angles: appState.angles,
        thicknesses: thicknesses,
        with_bootstrap: false,
        plot_wl_start: reqPlotWlStart,
        plot_wl_end: reqPlotWlEnd,
        plot_wl_points: appState.plotWlPoints
      };

      const rawData = await apiRequest<CalculationResult>('/api/v1/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: request
      }, { timeout: 30000, retries: 1 });

      const data = new CalculationResultModel(rawData);
      data.isRecalc = true;
      setCalcResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setStatus('idle');
    }
  };

  return (
    <MainLayout
      activeTab={activeTab as any}
      onTabChange={setActiveTab as any}
      onOpenSettings={() => setShowSettings(true)}
      title="Converter Constructor"
      isConstructor={true}
    >
      <div className="flex flex-col xl:flex-row gap-4 md:gap-6 flex-1 min-h-0">
        {/* Left column - Inputs for the constructor */}
        <div className={clsx(
          "w-full xl:w-96 flex-shrink-0 flex flex-col gap-4 transition-all",
          activeTab !== 'inputs' && "hidden xl:flex"
        )}>
          <div className="bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm p-4 flex flex-col gap-4">
            <h2 className="text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wide border-b border-dusty-600 dark:border-midnight-600 pb-2">
              Input Polarization
            </h2>
            <div className="grid grid-cols-1 gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">Azimuth (°)</label>
                  <input 
                    type="number" step="0.1" min="-90" max="180"
                    value={appState.inputAzimuth} onChange={e => handleStateChange({inputAzimuth: Number(e.target.value)})}
                    className="w-20 px-2 py-0.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded text-sm text-dusty-100 dark:text-midnight-100 font-mono focus:outline-none focus:ring-1 focus:ring-teal text-right"
                  />
                </div>
                <input
                  type="range"
                  min="-90" max="180" step="0.1"
                  value={appState.inputAzimuth}
                  onChange={e => handleStateChange({inputAzimuth: Number(e.target.value)})}
                  className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal border-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">Ellipticity (-1..1)</label>
                  <input 
                    type="number" step="0.01" min="-1" max="1"
                    value={appState.inputEllipticity} onChange={e => handleStateChange({inputEllipticity: Number(e.target.value)})}
                    className="w-20 px-2 py-0.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded text-sm text-dusty-100 dark:text-midnight-100 font-mono focus:outline-none focus:ring-1 focus:ring-teal text-right"
                  />
                </div>
                <input
                  type="range"
                  min="-1" max="1" step="0.01"
                  value={appState.inputEllipticity}
                  onChange={e => handleStateChange({inputEllipticity: Number(e.target.value)})}
                  className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal border-none"
                />
              </div>
            </div>
            
            <h2 className="text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wide border-b border-dusty-600 dark:border-midnight-600 pb-2 mt-2 flex justify-between items-center">
              <span>Converter Plates</span>
              <div className="flex items-center gap-1 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded p-0.5">
                <button onClick={() => setPlateCount(appState.angles.length - 1)} className="p-1 text-dusty-400 hover:text-teal" disabled={appState.angles.length <= 1}><Minus size={14}/></button>
                <span className="text-xs font-mono font-bold w-6 text-center">{appState.angles.length}</span>
                <button onClick={() => setPlateCount(appState.angles.length + 1)} className="p-1 text-dusty-400 hover:text-teal" disabled={appState.angles.length >= 10}><Plus size={14}/></button>
              </div>
            </h2>
            
            <div className="flex flex-col gap-3 overflow-y-auto max-h-[50vh] pr-1">
              {appState.angles.map((ang, i) => (
                <div key={i} className="flex flex-col gap-3 bg-dusty-900/50 dark:bg-midnight-700/30 p-3 rounded-lg border border-dusty-700 dark:border-midnight-600/50 shadow-sm">
                  <div className="text-dusty-400 dark:text-midnight-400 font-bold font-mono text-xs border-b border-dusty-700/50 dark:border-midnight-600/30 pb-1 mb-1">
                    Plate {i + 1}
                  </div>
                  
                  {/* Thickness Slider */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-dusty-400 uppercase tracking-tight font-semibold">Thickness <span className="normal-case">(µm)</span></label>
                      <input 
                        type="number" step="1" min="500" max="30000"
                        value={thicknesses[i]} 
                        onChange={e => handleThicknessChange(i, Number(e.target.value))}
                        className="w-20 px-2 py-0.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded text-sm text-dusty-100 dark:text-midnight-100 font-mono focus:outline-none focus:ring-1 focus:ring-teal text-right"
                      />
                    </div>
                    <input
                      type="range"
                      min="500" max="30000" step="1"
                      value={thicknesses[i]}
                      onChange={e => handleThicknessChange(i, Number(e.target.value))}
                      className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal border-none"
                    />
                  </div>
                  
                  {/* Angle Slider */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-dusty-400 uppercase tracking-tight font-semibold">Angle (°)</label>
                      <input 
                        type="number" step="0.01" min="0" max="180"
                        value={ang} 
                        onChange={e => handleAngleChange(i, Number(e.target.value))}
                        className="w-20 px-2 py-0.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded text-sm text-dusty-100 dark:text-midnight-100 font-mono focus:outline-none focus:ring-1 focus:ring-teal text-right"
                      />
                    </div>
                    <input
                      type="range"
                      min="0" max="180" step="0.01"
                      value={ang}
                      onChange={e => handleAngleChange(i, Number(e.target.value))}
                      className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-600 rounded-lg appearance-none cursor-pointer accent-teal border-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button 
              onClick={handleCalculate}
              disabled={status === 'calc'}
              className={clsx(
                "mt-4 w-full py-3 px-4 rounded-lg font-bold text-sm tracking-wide transition-all shadow-md flex items-center justify-center gap-2",
                status === 'calc' 
                  ? "bg-dusty-600 dark:bg-midnight-600 text-dusty-400 dark:text-midnight-400 cursor-not-allowed" 
                  : "bg-teal hover:bg-teal/90 text-white shadow-teal/20"
              )}
            >
              {status === 'calc' ? 'Calculating...' : 'Calculate Spectra'}
              {status !== 'calc' && <Play size={16} fill="currentColor" />}
            </button>
          </div>
        </div>

        {/* Right column - Plot area */}
        <div className={clsx(
          "flex-1 flex flex-col min-h-0 bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm overflow-hidden",
          activeTab === 'inputs' && "hidden xl:flex"
        )}>
          <Suspense fallback={<div className="flex-1 flex items-center justify-center font-mono text-teal animate-pulse">Loading Plot Engine...</div>}>
            <PlotPanel state={appState} result={calcResult} resetZoomTrigger={resetZoomTrigger} />
          </Suspense>
        </div>
      </div>

      {/* Settings Modal (Reused) */}
      {showSettings && (
        <Suspense fallback={null}>
          <SettingsPanel 
            state={appState}
            onChange={handleStateChange}
            onClose={() => setShowSettings(false)}
            onApply={() => {
              setResetZoomTrigger(v => v + 1);
              setShowSettings(false);
            }}
            onReset={() => setAppState(DEFAULT_CONSTRUCTOR_STATE)}
          />
        </Suspense>
      )}
    </MainLayout>
  );
}
