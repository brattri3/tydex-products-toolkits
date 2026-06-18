import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings, Play, ArrowLeft, Plus, Minus, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AppState, CalculationResult } from './types';
import { apiRequest } from './lib/api';
import { CalculationResultModel } from './models/ApiResponse';
import { PlotPanel } from './components/PlotPanel';
import { SettingsPanel } from './components/SettingsPanel';

// A local default state for the constructor
const DEFAULT_CONSTRUCTOR_STATE: AppState = {
  inputAzimuth: 0,
  inputEllipticity: 0,
  targetAzimuth: 0, // Ignored in direct problem but required by AppState
  targetEllipticity: 0, // Ignored
  targetAzimuthDev: 1.0, 
  targetEllipticityDev: 0.05,
  optMode: 'achromatic',
  wlStart: 187.0,
  wlEnd: 196.0,
  priority: 'auto',
  angles: [0], // 1 plate default
  
  autoRecalculate: false,
  enableBootstrap: false, // Direct fast calculation
  enablePoincare: false,
  reachabilityPts: 2000,
  thicknessesString: '1000.0', // Not strictly used for constructor arrays if we manage state separately, but kept for type compatibility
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
  const { t, i18n } = useTranslation();
  
  // Custom states for constructor
  const [appState, setAppState] = useState<AppState>(DEFAULT_CONSTRUCTOR_STATE);
  const [thicknesses, setThicknesses] = useState<number[]>([1000]);
  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'calc'>('idle');
  const [showSettings, setShowSettings] = useState(false);
  const [resetZoomTrigger, setResetZoomTrigger] = useState(0);

  const recalcTimerRef = useRef<any>(null);

  useEffect(() => {
    if (recalcTimerRef.current) clearTimeout(recalcTimerRef.current);
    recalcTimerRef.current = setTimeout(() => {
      handleCalculate();
    }, 150);
  }, [appState.angles, thicknesses, appState.inputAzimuth, appState.inputEllipticity]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const toggleTheme = React.useCallback(() => {
    setTheme(prev => {
      const newTheme = prev === 'light' ? 'dark' : 'light';
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
        localStorage.theme = 'dark';
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.theme = 'light';
      }
      return newTheme;
    });
  }, []);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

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

      const rawData = await apiRequest<CalculationResult>('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: request
      }, { timeout: 30000, retries: 1 });

      const data = new CalculationResultModel(rawData);
      data.isRecalc = true;
      setCalcResult(data);
    } catch (err) {
      console.error(err);
      // Fallback logging if needed
    } finally {
      setStatus('idle');
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-dusty-900 dark:bg-midnight-900 min-w-[420px] transition-colors duration-300">
      {/* Header */}
      <header className="bg-dusty-800 dark:bg-midnight-800 border-b border-dusty-600 dark:border-midnight-600 px-4 lg:px-6 py-3 lg:py-4 flex items-center justify-between transition-colors duration-300">
        <div className="flex items-center gap-4">
          <Link to="/" className="p-2 bg-dusty-700 dark:bg-midnight-700 hover:bg-dusty-600 dark:hover:bg-midnight-600 rounded-lg text-dusty-100 dark:text-midnight-100 transition-colors" title="Back to Main App">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex flex-col">
            <div className="font-bold text-lg lg:text-xl text-teal tracking-tight">{t('app_brand') || 'TYDEX'} Constructor</div>
            <div className="text-dusty-400 dark:text-midnight-400 font-medium text-xs">Direct polarization converter constructor</div>
          </div>
        </div>
        <div className="flex items-center gap-2 lg:gap-4">
           {/* Theme Switcher */}
           <button
             onClick={toggleTheme}
             className="p-1.5 bg-dusty-700 dark:bg-midnight-700 text-teal hover:text-teal/80 rounded-lg border border-transparent dark:border-midnight-600/50 transition-colors flex items-center justify-center"
             title={theme === 'light' ? 'Dark mode' : 'Light mode'}
           >
             {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
           </button>
           
           {/* Language Switcher */}
           <div className="flex items-center gap-1 bg-dusty-700 dark:bg-midnight-700 p-1 rounded-lg border border-transparent dark:border-midnight-600/50">
             <button 
               onClick={() => changeLanguage('ru')}
               className={`px-3 py-1 rounded text-sm font-medium transition-colors ${i18n.language === 'ru' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
             >
               RU
             </button>
             <button 
               onClick={() => changeLanguage('en')}
               className={`px-3 py-1 rounded text-sm font-medium transition-colors ${i18n.language === 'en' ? 'bg-dusty-800 dark:bg-midnight-600 shadow-sm text-dusty-100 dark:text-midnight-100' : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'}`}
             >
               EN
             </button>
           </div>
           
           {/* Settings Button */}
           <button 
             onClick={() => setShowSettings(true)}
             className="p-2 text-dusty-400 dark:text-midnight-400 hover:text-teal dark:hover:text-teal hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-lg transition-colors"
             title={t('btn_settings')}
           >
             <Settings size={20} />
           </button>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col xl:flex-row p-3 md:p-6 lg:pb-8 gap-4 md:gap-6 max-w-[1536px] w-full mx-auto min-h-[calc(100vh-73px)] transition-colors duration-300">
        
        {/* Left column - Inputs for the constructor */}
        <div className="w-full xl:w-96 flex-shrink-0 flex flex-col gap-4">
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
        <div className="flex-1 flex flex-col min-h-0 bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm overflow-hidden">
          <PlotPanel state={appState} result={calcResult} resetZoomTrigger={resetZoomTrigger} />
        </div>
      </main>

      {/* Settings Modal (Reused) */}
      {showSettings && (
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
      )}
    </div>
  );
}
