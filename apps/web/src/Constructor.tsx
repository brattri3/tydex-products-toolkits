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
import { AppDualInput } from './components/ui/AppDualInput';
import { AppButton } from './components/ui/AppButton';
import { radToDeg, degToRad, rawToAngle, angleToRaw } from './utils/units';
import { cn } from './lib/utils';

interface PolPreset {
  id: string;
  label: string;
  azDeg: number;
  ellRaw: number;
  title: string;
}

const POL_PRESETS: PolPreset[] = [
  { id: 'h', label: 'H', azDeg: 0, ellRaw: 0, title: 'Horizontal: Azimuth 0°, Ellipticity 0' },
  { id: 'v', label: 'V', azDeg: 90, ellRaw: 0, title: 'Vertical: Azimuth 90°, Ellipticity 0' },
  {
    id: 'p45',
    label: '+45°',
    azDeg: 45,
    ellRaw: 0,
    title: '+45° Diagonal: Azimuth 45°, Ellipticity 0',
  },
  {
    id: 'rcp',
    label: 'RCP',
    azDeg: 0,
    ellRaw: 1,
    title: 'Right Circular: Azimuth 0°, Ellipticity +1.0',
  },
  {
    id: 'lcp',
    label: 'LCP',
    azDeg: 0,
    ellRaw: -1,
    title: 'Left Circular: Azimuth 0°, Ellipticity -1.0',
  },
];

// A local default state for the constructor
const DEFAULT_CONSTRUCTOR_STATE: AppState = {
  inputAzimuth: 0,
  inputEllipticity: 0,
  targetAzimuth: 0,
  targetEllipticity: -1.0, // Linear to Circular (LCP)
  targetAzimuthDev: 1.0,
  targetEllipticityDev: 0.04, // ±4%
  optMode: 'achromatic',
  wlStart: 42.0,
  wlEnd: 72.0,
  priority: 'auto',
  angles: [0.12, 0.6, 1.75], // 3 plates default

  autoRecalculate: false,
  enableBootstrap: false, // Direct fast calculation
  enablePoincare: false,
  reachabilityPts: 2000,
  thicknessesString: '478.0, 478.0, 239.0',
  materialName: 'Quartz',
  bootstrapIters: 200,
  angleError: 0.5,
  sparsePts: 50,
  bwThresh: 0.04,
  optPoints: 15,
  weightEll: 1.0,
  weightAz: 1.0,
  weightPur: 1.0,
  useFlatness: false,
  useRobustness: false,
  flatnessWeight: 0.5,
  robustnessWeight: 0.5,
  plotWlStart: 42.0,
  plotWlEnd: 72.0,
  plotWlPoints: 50,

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

  wlMin: 20.0,
  wlMax: 1000.0,
  displayUnit: 'um',
  azimuthUnit: 'deg',
  plateAngleUnit: 'rad',
  ellipticityUnit: 'a/b',
};

export default function Constructor() {
  const { i18n } = useTranslation();

  // Custom states for constructor
  const [appState, setAppState] = useState<AppState>(DEFAULT_CONSTRUCTOR_STATE);
  const [thicknesses, setThicknesses] = useState<number[]>([478, 478, 239]);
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

  const getPresetValues = (preset: PolPreset, azimuthUnit: string, ellipticityUnit: string) => {
    const az =
      azimuthUnit === 'rad' ? Math.round(degToRad(preset.azDeg) * 1000) / 1000 : preset.azDeg;
    const ell =
      ellipticityUnit === 'deg'
        ? Math.round(rawToAngle(preset.ellRaw) * 1000) / 1000
        : preset.ellRaw;
    return { az, ell };
  };

  const handleApplyInputPreset = (preset: PolPreset) => {
    const { az, ell } = getPresetValues(preset, appState.azimuthUnit, appState.ellipticityUnit);
    handleStateChange({
      inputAzimuth: az,
      inputEllipticity: ell,
    });
  };

  const handleApplyTargetPreset = (preset: PolPreset) => {
    const { az, ell } = getPresetValues(preset, appState.azimuthUnit, appState.ellipticityUnit);
    handleStateChange({
      targetAzimuth: az,
      targetEllipticity: ell,
    });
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
        target_az: isRad ? radToDeg(appState.targetAzimuth) : appState.targetAzimuth,
        target_ell: isRaw ? angleToRaw(appState.targetEllipticity) : appState.targetEllipticity,
        target_az_dev: isRad ? radToDeg(appState.targetAzimuthDev) : appState.targetAzimuthDev,
        target_ell_dev: isRaw
          ? angleToRaw(appState.targetEllipticityDev)
          : appState.targetEllipticityDev,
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
    appState.targetAzimuth,
    appState.targetEllipticity,
    appState.targetEllipticityDev,
    appState.wlStart,
    appState.wlEnd,
    appState.plotWlPoints,
    appState.displayUnit,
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
        <div className="w-full xl:w-96 flex-shrink-0 flex flex-col xl:h-full min-h-0">
          <div className="bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm p-4 md:p-5 flex flex-col xl:h-full min-h-0 gap-4">
            {/* Scrollable inputs container */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-1 styled-scrollbar flex flex-col gap-3.5">
              {/* Spectral Range Section */}
              <div className="flex-shrink-0 flex flex-col gap-2 bg-dusty-900/30 dark:bg-midnight-950/20 p-2.5 rounded-xl border border-dusty-700/60 dark:border-midnight-600/40">
                <div className="flex items-center justify-between border-b border-dusty-600/60 dark:border-midnight-600/60 pb-1.5">
                  <h2 className="text-xs font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                    Spectral Range
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const c = 299.792458;
                      const newUnit = appState.displayUnit === 'thz' ? 'um' : 'thz';
                      handleStateChange({
                        displayUnit: newUnit,
                        wlStart: Math.round((c / appState.wlEnd) * 1000) / 1000,
                        wlEnd: Math.round((c / appState.wlStart) * 1000) / 1000,
                        plotWlStart: Math.round((c / appState.plotWlEnd) * 1000) / 1000,
                        plotWlEnd: Math.round((c / appState.plotWlStart) * 1000) / 1000,
                      });
                    }}
                    className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded bg-dusty-900 dark:bg-midnight-700 text-teal border border-dusty-600 dark:border-midnight-600 hover:border-teal transition-colors"
                    title="Toggle unit between µm and THz"
                  >
                    {appState.displayUnit === 'thz' ? 'THz' : 'µm'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <AppInput
                    label="Min λ"
                    value={appState.wlStart}
                    onChange={(v) => handleStateChange({ wlStart: v, plotWlStart: v })}
                    min={1}
                    max={30000}
                    step={appState.displayUnit === 'thz' ? 0.01 : 0.1}
                    precision={appState.displayUnit === 'thz' ? 3 : 1}
                    unit={appState.displayUnit === 'thz' ? 'THz' : 'µm'}
                  />
                  <AppInput
                    label="Max λ"
                    value={appState.wlEnd}
                    onChange={(v) => handleStateChange({ wlEnd: v, plotWlEnd: v })}
                    min={1}
                    max={30000}
                    step={appState.displayUnit === 'thz' ? 0.01 : 0.1}
                    precision={appState.displayUnit === 'thz' ? 3 : 1}
                    unit={appState.displayUnit === 'thz' ? 'THz' : 'µm'}
                  />
                  <AppInput
                    label="Points"
                    value={appState.plotWlPoints}
                    onChange={(v) => handleStateChange({ plotWlPoints: v })}
                    min={10}
                    max={1000}
                    step={1}
                    precision={0}
                  />
                </div>
              </div>

              {/* Target Polarization Section */}
              <div className="flex-shrink-0 flex flex-col gap-2 bg-dusty-900/30 dark:bg-midnight-950/20 p-2.5 rounded-xl border border-dusty-700/60 dark:border-midnight-600/40">
                <div className="flex items-center justify-between border-b border-dusty-600/60 dark:border-midnight-600/60 pb-1.5">
                  <h2 className="text-xs font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                    Target Polarization
                  </h2>
                  <div className="flex items-center gap-1">
                    {POL_PRESETS.map((preset) => {
                      const { az, ell } = getPresetValues(
                        preset,
                        appState.azimuthUnit,
                        appState.ellipticityUnit
                      );
                      const isActive =
                        Math.abs(appState.targetAzimuth - az) < 0.001 &&
                        Math.abs(appState.targetEllipticity - ell) < 0.001;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyTargetPreset(preset)}
                          title={preset.title}
                          className={cn(
                            'px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded transition-all focus:outline-none focus:ring-1 focus:ring-teal border leading-none',
                            isActive
                              ? 'bg-teal text-white border-teal shadow-xs'
                              : 'bg-dusty-900 dark:bg-midnight-700 text-dusty-300 dark:text-midnight-300 border-dusty-600 dark:border-midnight-600 hover:border-dusty-500 dark:hover:border-midnight-500 hover:text-teal'
                          )}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <AppDualInput
                    label="Ellipticity"
                    value={appState.targetEllipticity}
                    tolerance={appState.targetEllipticityDev}
                    onChange={(v, tol) =>
                      handleStateChange({ targetEllipticity: v, targetEllipticityDev: tol })
                    }
                    min={-1}
                    max={1}
                    altMin={-45}
                    altMax={45}
                    tolMin={0}
                    tolMax={1}
                    altTolMin={0}
                    altTolMax={45}
                    step={0.001}
                    altStep={0.1}
                    tolStep={0.01}
                    altTolStep={0.1}
                    precision={3}
                    altPrecision={1}
                    tolPrecision={3}
                    altTolPrecision={1}
                    isAltUnit={appState.ellipticityUnit === 'deg'}
                    unit={appState.ellipticityUnit === 'deg' ? '°' : 'a/b'}
                    onUnitChange={() => {
                      const isRaw = appState.ellipticityUnit === 'a/b';
                      handleStateChange({
                        ellipticityUnit: isRaw ? 'deg' : 'a/b',
                        targetEllipticity:
                          Math.round(
                            (isRaw
                              ? rawToAngle(appState.targetEllipticity)
                              : angleToRaw(appState.targetEllipticity)) * 1000
                          ) / 1000,
                        targetEllipticityDev:
                          Math.round(
                            (isRaw
                              ? rawToAngle(appState.targetEllipticityDev)
                              : angleToRaw(appState.targetEllipticityDev)) * 1000
                          ) / 1000,
                      });
                    }}
                    helperText="Target Ellipticity & Tolerance: e.g. ±0.04 (±4%)"
                  />
                  <AppDualInput
                    label="Azimuth"
                    value={appState.targetAzimuth}
                    tolerance={appState.targetAzimuthDev}
                    onChange={(v, tol) =>
                      handleStateChange({ targetAzimuth: v, targetAzimuthDev: tol })
                    }
                    min={-90}
                    max={90}
                    altMin={-1.571}
                    altMax={1.571}
                    tolMin={0}
                    tolMax={30}
                    altTolMin={0}
                    altTolMax={0.524}
                    step={0.1}
                    altStep={0.001}
                    tolStep={0.1}
                    altTolStep={0.001}
                    precision={1}
                    altPrecision={3}
                    tolPrecision={1}
                    altTolPrecision={3}
                    isAltUnit={appState.azimuthUnit === 'rad'}
                    unit={appState.azimuthUnit === 'rad' ? 'rad' : 'deg'}
                    onUnitChange={() => {
                      const isDeg = appState.azimuthUnit === 'deg';
                      handleStateChange({
                        azimuthUnit: isDeg ? 'rad' : 'deg',
                        targetAzimuth:
                          Math.round(
                            (isDeg
                              ? degToRad(appState.targetAzimuth)
                              : radToDeg(appState.targetAzimuth)) * 1000
                          ) / 1000,
                        targetAzimuthDev:
                          Math.round(
                            (isDeg
                              ? degToRad(appState.targetAzimuthDev)
                              : radToDeg(appState.targetAzimuthDev)) * 1000
                          ) / 1000,
                      });
                    }}
                    helperText="Target Azimuth & Tolerance"
                  />
                </div>
              </div>

              {/* Input Polarization Section */}
              <div className="flex-shrink-0 flex flex-col gap-2 bg-dusty-900/30 dark:bg-midnight-950/20 p-2.5 rounded-xl border border-dusty-700/60 dark:border-midnight-600/40">
                <div className="flex items-center justify-between border-b border-dusty-600/60 dark:border-midnight-600/60 pb-1.5">
                  <h2 className="text-xs font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                    Input Polarization
                  </h2>
                  <div className="flex items-center gap-1">
                    {POL_PRESETS.map((preset) => {
                      const { az, ell } = getPresetValues(
                        preset,
                        appState.azimuthUnit,
                        appState.ellipticityUnit
                      );
                      const isActive =
                        Math.abs(appState.inputAzimuth - az) < 0.001 &&
                        Math.abs(appState.inputEllipticity - ell) < 0.001;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyInputPreset(preset)}
                          title={preset.title}
                          className={cn(
                            'px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded transition-all focus:outline-none focus:ring-1 focus:ring-teal border leading-none',
                            isActive
                              ? 'bg-teal text-white border-teal shadow-xs'
                              : 'bg-dusty-900 dark:bg-midnight-700 text-dusty-300 dark:text-midnight-300 border-dusty-600 dark:border-midnight-600 hover:border-dusty-500 dark:hover:border-midnight-500 hover:text-teal'
                          )}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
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
              </div>

              {/* Converter Plates Section */}
              <div className="flex flex-col gap-2.5">
                <div className="flex-shrink-0 border-b border-dusty-600 dark:border-midnight-600 pb-1.5 flex justify-between items-center">
                  <h2 className="text-xs font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                    Converter Plates
                  </h2>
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
                </div>

                <div className="flex flex-col gap-2.5">
                  {appState.angles.map((ang, i) => (
                    <div
                      key={i}
                      className="flex flex-col gap-2 bg-dusty-900/50 dark:bg-midnight-700/30 p-3 rounded-xl border border-dusty-700 dark:border-midnight-600/50 shadow-sm relative flex-shrink-0"
                    >
                      <div className="text-[10px] font-bold text-teal dark:text-teal uppercase tracking-[0.2em] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="bg-teal/10 px-2 py-0.5 rounded leading-none">
                            Plate {i + 1}
                          </span>
                          <div className="h-px w-12 bg-teal/10" />
                        </div>
                        {appState.angles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newAngles = appState.angles.filter((_, idx) => idx !== i);
                              const newThick = thicknesses.filter((_, idx) => idx !== i);
                              setThicknesses(newThick);
                              handleStateChange({ angles: newAngles });
                            }}
                            className="text-dusty-400 hover:text-red-400 dark:text-midnight-400 dark:hover:text-red-400 p-0.5 rounded hover:bg-red-500/10 transition-colors"
                            title={`Remove plate ${i + 1}`}
                          >
                            <Minus size={12} strokeWidth={2.5} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <AppInput
                          label="Thickness"
                          unit="µm"
                          value={thicknesses[i]}
                          onChange={(v) => handleThicknessChange(i, v)}
                          min={10}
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
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Fixed Action Button */}
            <div className="flex-shrink-0 pt-1">
              <AppButton
                onClick={handleCalculate}
                isLoading={status === 'calc'}
                variant="primary"
                className="w-full h-11 rounded-xl"
                rightIcon={<Play size={18} fill="currentColor" />}
              >
                Calculate Spectra
              </AppButton>
            </div>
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
