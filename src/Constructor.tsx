import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Plus, Minus } from 'lucide-react';
import { Header } from './components/Header';
import { AppNavigation } from './components/AppNavigation';
import { AppState, CalculationResult } from './types';
import { apiRequest } from './lib/api';
import { CalculationResultModel } from './models/ApiResponse';
import { PlotPanel } from './components/PlotPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { AppInput } from './components/ui/AppInput';
import { AppButton } from './components/ui/AppButton';
import { radToDeg, degToRad, rawToAngle, angleToRaw } from './utils/units';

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
  displayUnit: 'um',
  azimuthUnit: 'deg',
  plateAngleUnit: 'deg',
  ellipticityUnit: 'a/b',
};

export default function Constructor() {
  const { i18n } = useTranslation();

  // Custom states for constructor
  const [appState, setAppState] = useState<AppState>(DEFAULT_CONSTRUCTOR_STATE);
  const [thicknesses, setThicknesses] = useState<number[]>([1000]);
  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'calc'>('idle');
  const [showSettings, setShowSettings] = useState(false);
  const [resetZoomTrigger, setResetZoomTrigger] = useState(0);

  const recalcTimerRef = useRef<any>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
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
    setAppState((prev) => ({ ...prev, ...updates }));
  };

  const setPlateCount = (count: number) => {
    if (count < 1 || count > 10) return;
    setAppState((prev) => {
      const newAngles = [...prev.angles];
      while (newAngles.length < count) newAngles.push(0);
      return { ...prev, angles: newAngles.slice(0, count) };
    });
    setThicknesses((prev) => {
      const newThicks = [...prev];
      while (newThicks.length < count) newThicks.push(1000);
      return newThicks.slice(0, count);
    });
  };

  const handleAngleChange = (index: number, val: number) => {
    setAppState((prev) => {
      const newAngles = [...prev.angles];
      newAngles[index] = val;
      return { ...prev, angles: newAngles };
    });
  };

  const handleThicknessChange = (index: number, val: number) => {
    setThicknesses((prev) => {
      const newThicks = [...prev];
      newThicks[index] = val;
      return newThicks;
    });
  };

  const handleCalculate = useCallback(async () => {
    setStatus('calc');
    try {
      const c = 299.792458;
      const isThz = appState.displayUnit === 'thz';
      const isMono = appState.optMode === 'mono';
      const reqWlStart = isThz
        ? isMono
          ? c / appState.wlStart
          : c / appState.wlEnd
        : appState.wlStart;
      const reqWlEnd = isThz
        ? isMono
          ? c / appState.wlStart
          : c / appState.wlStart
        : isMono
          ? appState.wlStart
          : appState.wlEnd;
      const reqPlotWlStart = isThz ? c / appState.plotWlEnd : appState.plotWlStart;
      const reqPlotWlEnd = isThz ? c / appState.plotWlStart : appState.plotWlEnd;

      const isRad = appState.azimuthUnit === 'rad';
      const isPlateRad = appState.plateAngleUnit === 'rad';
      const isRaw = appState.ellipticityUnit === 'deg'; // The default raw ratio is a/b

      const request = {
        wl_start: reqWlStart,
        wl_end: reqWlEnd,
        az_in: isRad ? radToDeg(appState.inputAzimuth) : appState.inputAzimuth,
        ell_in: isRaw ? angleToRaw(appState.inputEllipticity) : appState.inputEllipticity,
        target_az: 0,
        target_ell: 0,
        target_az_dev: 1,
        target_ell_dev: 0.1,
        mode: appState.optMode,
        priority: 'auto',
        current_angles: isPlateRad ? appState.angles.map(radToDeg) : appState.angles,
        thicknesses: thicknesses,
        with_bootstrap: false,
        plot_wl_start: reqPlotWlStart,
        plot_wl_end: reqPlotWlEnd,
        plot_wl_points: appState.plotWlPoints,
      };

      const rawData = await apiRequest<any>(
        '/api/calculate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: request,
        },
        { timeout: 30000, retries: 1 }
      );

      const data = new CalculationResultModel(rawData);
      data.isRecalc = true;
      setCalcResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setStatus('idle');
    }
  }, [appState, thicknesses]);

  useEffect(() => {
    if (recalcTimerRef.current) clearTimeout(recalcTimerRef.current);
    recalcTimerRef.current = setTimeout(() => {
      handleCalculate();
    }, 150);
  }, [
    appState.angles,
    thicknesses,
    appState.inputAzimuth,
    appState.inputEllipticity,
    handleCalculate,
  ]);

  return (
    <div className="flex flex-col min-h-screen lg:h-screen lg:max-h-screen bg-dusty-900 dark:bg-midnight-900 transition-colors duration-300 lg:pl-16 pb-24 lg:pb-0 overflow-x-hidden lg:overflow-hidden">
      <AppNavigation />
      <Header
        onOpenSettings={() => setShowSettings(true)}
        theme={theme}
        toggleTheme={toggleTheme}
        changeLanguage={changeLanguage}
      />

      <main className="flex-1 flex flex-col xl:flex-row p-3 md:p-6 lg:pb-8 gap-4 md:gap-6 max-w-[1536px] w-full mx-auto min-h-[calc(100vh-73px)] xl:h-[calc(100vh-93px)] xl:max-h-[calc(100vh-93px)] xl:min-h-0 transition-colors duration-300">
        {/* Left column - Inputs for the constructor */}
        <div className="w-full xl:w-96 flex-shrink-0 flex flex-col gap-4 xl:h-full xl:overflow-y-auto xl:pr-1 styled-scrollbar">
          <div className="bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm p-5 flex flex-col gap-5">
            <h2 className="text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-widest border-b border-dusty-600 dark:border-midnight-600 pb-3">
              Input Polarization
            </h2>
            <div className="grid grid-cols-1 gap-5">
              <AppInput
                label="Azimuth"
                value={appState.inputAzimuth}
                onChange={(v) => handleStateChange({ inputAzimuth: v })}
                min={-90}
                max={180}
                step={0.1}
                precision={1}
                altMin={-3.142}
                altMax={3.142}
                altStep={0.001}
                altPrecision={3}
                isAltUnit={appState.azimuthUnit === 'rad'}
                unit={appState.azimuthUnit === 'rad' ? 'rad' : 'deg'}
                onUnitChange={() => {
                  const isDeg = appState.azimuthUnit === 'deg';
                  handleStateChange({
                    azimuthUnit: isDeg ? 'rad' : 'deg',
                    inputAzimuth:
                      Math.round(
                        (isDeg
                          ? degToRad(appState.inputAzimuth)
                          : radToDeg(appState.inputAzimuth)) * 1000
                      ) / 1000,
                  });
                }}
              />
              <AppInput
                label="Ellipticity"
                value={appState.inputEllipticity}
                onChange={(v) => handleStateChange({ inputEllipticity: v })}
                min={-1}
                max={1}
                step={0.001}
                precision={3}
                altMin={-45}
                altMax={45}
                altStep={0.1}
                altPrecision={1}
                isAltUnit={appState.ellipticityUnit === 'deg'}
                unit={appState.ellipticityUnit === 'deg' ? '°' : 'a/b'}
                onUnitChange={() => {
                  const isRaw = appState.ellipticityUnit === 'a/b';
                  handleStateChange({
                    ellipticityUnit: isRaw ? 'deg' : 'a/b',
                    inputEllipticity:
                      Math.round(
                        (isRaw
                          ? rawToAngle(appState.inputEllipticity)
                          : angleToRaw(appState.inputEllipticity)) * 1000
                      ) / 1000,
                  });
                }}
              />
            </div>

            <h2 className="text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-widest border-b border-dusty-600 dark:border-midnight-600 pb-3 mt-4 flex justify-between items-center">
              <span>Converter Plates</span>
              <div className="flex items-center gap-1 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded p-0.5">
                <button
                  onClick={() => setPlateCount(appState.angles.length - 1)}
                  className="p-1 text-dusty-400 hover:text-teal disabled:opacity-30"
                  disabled={appState.angles.length <= 1}
                >
                  <Minus size={14} />
                </button>
                <span className="text-xs font-mono font-bold w-6 text-center text-teal">
                  {appState.angles.length}
                </span>
                <button
                  onClick={() => setPlateCount(appState.angles.length + 1)}
                  className="p-1 text-dusty-400 hover:text-teal disabled:opacity-30"
                  disabled={appState.angles.length >= 10}
                >
                  <Plus size={14} />
                </button>
              </div>
            </h2>

            <div className="flex flex-col gap-4 overflow-y-auto max-h-[50vh] pr-1 styled-scrollbar">
              {appState.angles.map((ang, i) => (
                <div
                  key={i}
                  className="flex flex-col gap-4 bg-dusty-900/50 dark:bg-midnight-700/30 p-4 rounded-xl border border-dusty-700 dark:border-midnight-600/50 shadow-sm relative overflow-hidden"
                >
                  <div className="text-[10px] font-bold text-teal dark:text-teal uppercase tracking-[0.2em] mb-1 flex items-center gap-2">
                    <span className="bg-teal/10 px-2 py-0.5 rounded leading-none">
                      Plate {i + 1}
                    </span>
                    <div className="h-px flex-1 bg-teal/10" />
                  </div>

                  <AppInput
                    label="Thickness (µm)"
                    value={thicknesses[i]}
                    onChange={(v) => handleThicknessChange(i, v)}
                    min={500}
                    max={30000}
                    step={1}
                    precision={0}
                  />

                  <AppInput
                    label="Angle"
                    value={ang}
                    onChange={(v) => handleAngleChange(i, v)}
                    min={-180}
                    max={180}
                    step={0.1}
                    precision={1}
                    altMin={-3.142}
                    altMax={3.142}
                    altStep={0.001}
                    altPrecision={3}
                    isAltUnit={appState.plateAngleUnit === 'rad'}
                    unit={appState.plateAngleUnit === 'rad' ? 'rad' : 'deg'}
                    onUnitChange={() => {
                      const isDeg = appState.plateAngleUnit === 'deg';
                      handleStateChange({
                        plateAngleUnit: isDeg ? 'rad' : 'deg',
                        angles: appState.angles.map(
                          (a) => Math.round((isDeg ? degToRad(a) : radToDeg(a)) * 1000) / 1000
                        ),
                      });
                    }}
                  />
                </div>
              ))}
            </div>

            <AppButton
              onClick={handleCalculate}
              isLoading={status === 'calc'}
              variant="primary"
              className="mt-4 w-full h-12 rounded-xl"
              rightIcon={<Play size={18} fill="currentColor" />}
            >
              Calculate Spectra
            </AppButton>
          </div>
        </div>

        {/* Right column - Plot area */}
        <div className="flex-1 flex flex-col min-h-[350px] min-w-0 bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm overflow-hidden transition-all duration-300 xl:h-full xl:overflow-y-auto xl:pr-1 styled-scrollbar">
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
            setResetZoomTrigger((v) => v + 1);
            setShowSettings(false);
          }}
          onReset={() => setAppState(DEFAULT_CONSTRUCTOR_STATE)}
          theme={theme}
          toggleTheme={toggleTheme}
          changeLanguage={changeLanguage}
        />
      )}
    </div>
  );
}
