import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { InputPanel } from './components/InputPanel';
import { PlotPanel } from './components/PlotPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { MetricsPanel } from './components/MetricsPanel';
import { LogPanel } from './components/LogPanel';
import { HelpModal } from './components/HelpModal';
import { Header } from './components/Header';
import { AppNavigation } from './components/AppNavigation';
import {
  AppState,
  AppMetrics,
  LogEntry,
  LogLevel,
  CalculationRequest,
  CalculationResult,
} from './types';
import { apiRequest } from './lib/api';
import { CalculationResultModel } from './models/ApiResponse';
import { downloadCSV, generateSpectralDataCSV } from './utils/export';
import { radToDeg, degToRad, angleToRaw } from './utils/units';

const DEFAULT_STATE: AppState = {
  inputAzimuth: 0,
  inputEllipticity: 0,
  targetAzimuth: 45,
  targetEllipticity: 0.5,
  targetAzimuthDev: 1.0,
  targetEllipticityDev: 0.05,
  optMode: 'achromatic',
  wlStart: 187.0,
  wlEnd: 196.0,
  priority: 'auto',
  angles: [120, 92, 172],

  autoRecalculate: false,
  enableBootstrap: true,
  enablePoincare: false,
  reachabilityPts: 2000,
  thicknessesString: '1229.0, 1229.0, 1229.0',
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
  plotWlStart: 80.0,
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

const METRIC_THRESHOLDS = {
  rms_ell: [0.005, 0.05] as [number, number],
  rms_az: [1.0, 5.0] as [number, number],
  bw_ell: [95, 80] as [number, number],
  bw_az: [95, 80] as [number, number],
  stab: [0.005, 0.05] as [number, number],
  pur: [0.01, 0.05] as [number, number],
};

let initLogDone = false;

const API_HEADERS = {
  'Content-Type': 'application/json',
};

function App() {
  const { t, i18n } = useTranslation();
  const [appState, setAppState] = useState<AppState>(DEFAULT_STATE);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [metrics, setMetrics] = useState<AppMetrics | null>(null);
  const [activeTab, setActiveTab] = useState<'inputs' | 'analysis' | 'logs'>('inputs');

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState('status_initializing');
  const abortControllerRef = useRef<AbortController | null>(null);
  const previousSettingsRef = useRef<AppState | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const toggleTheme = useCallback(() => {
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

  const addLog = useCallback(
    (
      message: string,
      level: LogLevel = 'info',
      key?: string,
      params?: any,
      stateSnapshot?: Partial<AppState>,
      resultSnapshot?: CalculationResult
    ) => {
      setLogs((prev) => {
        if (prev.length > 0) {
          const last = prev[0];
          const sameKey = key && last.key === key;
          const sameMsg = !key && message && last.message === message;
          if (sameKey || sameMsg) {
            if (JSON.stringify(params) === JSON.stringify(last.params)) {
              const updatedLast = {
                ...last,
                count: (last.count || 1) + 1,
                timestamp: new Date().toLocaleTimeString(),
                stateSnapshot: stateSnapshot || last.stateSnapshot,
                resultSnapshot: resultSnapshot || last.resultSnapshot,
              };
              return [updatedLast, ...prev.slice(1)];
            }
          }
        }

        const newLog: LogEntry = {
          id: Math.random().toString(36).substring(7),
          timestamp: new Date().toLocaleTimeString(),
          level,
          message,
          key,
          params,
          count: 1,
          stateSnapshot,
          resultSnapshot,
        };
        return [newLog, ...prev].slice(0, 50); // Keep last 50 logs
      });
    },
    []
  );

  // Initial Configuration Fetch and Demo Logs
  useEffect(() => {
    if (!initLogDone) {
      addLog('', 'info', 'log_init_engine');

      Promise.all([
        apiRequest<any>('/api/materials', { method: 'GET' }, { retries: 3 }),
        apiRequest<any>('/api/config', { method: 'GET' }, { retries: 3 }),
      ])
        .then(([materialsData, configData]) => {
          setAppState((prev) => {
            const nextState = { ...prev };

            if (materialsData && materialsData.wl_min && materialsData.wl_max) {
              nextState.wlMin = materialsData.wl_min;
              nextState.wlMax = materialsData.wl_max;
              nextState.materialName = materialsData.name_en || materialsData.file_name || 'Quartz';

              if (materialsData.file_name && materialsData.supplier) {
                addLog('', 'info', 'log_material_loaded', {
                  supplier: materialsData.supplier,
                  name_ru: materialsData.name_ru,
                  name_en: materialsData.name_en,
                  file_name: materialsData.file_name,
                  minWl: materialsData.wl_min,
                  maxWl: materialsData.wl_max,
                  minThz: (299.792458 / materialsData.wl_max).toFixed(2),
                  maxThz: (299.792458 / materialsData.wl_min).toFixed(2),
                });
              }
            }

            if (configData) {
              nextState.angleError = configData.angle_error ?? nextState.angleError;
              nextState.targetAzimuthDev = configData.target_az_dev ?? nextState.targetAzimuthDev;
              nextState.targetEllipticityDev =
                configData.target_ell_dev ?? nextState.targetEllipticityDev;
              nextState.bwThresh = configData.bw_thresh ?? nextState.bwThresh;
              nextState.enableBootstrap = configData.show_bootstrap ?? nextState.enableBootstrap;
            }

            addLog('', 'info', 'log_solver_ready');
            handleRecalculate(false, nextState);
            return nextState;
          });
        })
        .catch((err) => {
          console.error('Failed to load generic material or app config', err);
          if (err && err.message === 'BACKEND_NOT_RUNNING') {
            addLog('', 'warning', 'log_solver_ready');
          } else {
            addLog('', 'info', 'log_solver_ready');
            handleRecalculate(false);
          }
        });

      initLogDone = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStateChange = (updates: Partial<AppState>) => {
    setAppState((prev) => ({ ...prev, ...updates }));
  };

  const handleCalculate = async () => {
    setStatus('status_optimizing');
    let priorityStr = t(`lbl_priority_${appState.priority}`);
    if (appState.priority === 'custom') {
      const ell = appState.weightEll;
      const az = appState.weightAz;
      const pur = appState.weightPur;
      priorityStr = `${priorityStr} (ell: ${ell}, az: ${az}, pur: ${pur})`;
    }

    const optModeKey = appState.optMode === 'mono' ? 'log_start_opt_mono' : 'log_start_opt';
    addLog('', 'info', optModeKey, {
      mode: t(`mode_${appState.optMode}`),
      azIn: appState.inputAzimuth,
      ellIn: appState.inputEllipticity,
      az: appState.targetAzimuth,
      ell: appState.targetEllipticity,
      wlStart: appState.wlStart,
      wlEnd: appState.wlEnd,
      priority: priorityStr,
    });

    console.log('>>> INV_TASK_START', {
      timestamp: new Date().toISOString(),
      target: { az: appState.targetAzimuth, ell: appState.targetEllipticity },
      input: { az: appState.inputAzimuth, ell: appState.inputEllipticity },
      wl: { start: appState.wlStart, end: appState.wlEnd },
      mode: appState.optMode,
      priority: appState.priority,
    });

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
      const isRaw = appState.ellipticityUnit === 'deg'; // The default raw ratio is a/b

      const request: CalculationRequest = {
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
        priority: appState.priority,
        with_bootstrap: appState.enableBootstrap,
        bootstrap_iters: appState.bootstrapIters,
        angle_error: appState.angleError,
        sparse_pts: appState.sparsePts,
        weights: {
          ell: appState.weightEll,
          az: appState.weightAz,
          purity: appState.weightPur,
          flatness: appState.useFlatness ? appState.flatnessWeight : 0,
          robustness: appState.useRobustness ? appState.robustnessWeight : 0,
        },
        plot_wl_start: reqPlotWlStart,
        plot_wl_end: reqPlotWlEnd,
        plot_wl_points: appState.plotWlPoints,
      };

      const rawData = await apiRequest<any>(
        '/api/calculate',
        {
          method: 'POST',
          headers: API_HEADERS,
          body: request,
        },
        { timeout: 120000, retries: 2 }
      );

      const data: CalculationResult = new CalculationResultModel(rawData);
      data.isRecalc = false;

      setAppState((prev) => ({
        ...prev,
        angles: prev.plateAngleUnit === 'rad' ? data.angles.map(degToRad) : data.angles,
      }));
      const result: AppMetrics = {
        rms_ell: data.metrics.rms_ell,
        rms_az: data.metrics.rms_az,
        avg_az_err_deg: data.metrics.avg_az_err_deg,
        bandwidth_pct: data.metrics.bandwidth_pct,
        bandwidth_ell: data.metrics.bandwidth_ell,
        bandwidth_az: data.metrics.bandwidth_az,
        stability_index: data.metrics.stability_index,
        avg_purity: data.metrics.avg_purity,
        merit_function: data.metrics.merit_function || 0,
      };
      setMetrics(result);
      // Store full result in a ref or state if needed for Plots
      setCalcResult(data);

      setStatus('status_idle');

      if (data.solver_metadata) {
        // Подробный лог об окончании процесса
        addLog('', 'success', 'log_opt_finished', {
          time: data.solver_metadata.duration_s.toFixed(3),
          iters: data.solver_metadata.iterations,
          evals: data.solver_metadata.nfev,
        });

        const anglesStr = data.angles.map((a, i) => `φ${i + 1}=${a.toFixed(2)}°`).join(', ');

        // Цвет лога в зависимости от результата (RMS < 0.005 - отлично)
        const isExcellent = result.rms_ell < 0.005;
        const level: LogLevel = isExcellent ? 'success' : 'info';

        // Итоговое решение
        const isMono = appState.optMode === 'mono';
        const solKey = isMono ? 'log_solution_found_mono' : 'log_solution_found';
        addLog(
          '',
          level,
          solKey,
          {
            angles: anglesStr,
            az: data.solver_metadata.achieved?.az.toFixed(2) || '?',
            ell: data.solver_metadata.achieved?.ell.toFixed(3) || '?',
            rms_ell: result.rms_ell.toFixed(6),
            rms_az: result.rms_az !== undefined ? result.rms_az.toFixed(4) : '?',
            az_err: result.avg_az_err_deg !== undefined ? result.avg_az_err_deg.toFixed(2) : '?',
          },
          appState,
          data
        );
      } else {
        addLog(
          '',
          'success',
          'log_success',
          {
            rms_ell: result.rms_ell.toFixed(4),
            rms_az: result.rms_az !== undefined ? result.rms_az.toFixed(2) : '?',
            az_err: result.avg_az_err_deg !== undefined ? result.avg_az_err_deg.toFixed(2) : '?',
          },
          appState,
          data
        );
      }

      if (data.solver_message !== 'Success' && data.solver_message !== 'None') {
        addLog(data.solver_message, 'warning');
      }
    } catch (error: any) {
      console.error(error);
      addLog(error.message, 'error');
      setStatus('status_idle');
    }
  };

  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);
  const [resetZoomTrigger, setResetZoomTrigger] = useState(0);

  const handleRecalculate = useCallback(
    async (isAuto = false, stateOverride?: AppState, silent = false) => {
      const currentState = stateOverride || appState;
      if (!isAuto) {
        if (status === 'status_calc') return;
        setStatus('status_calc');

        if (!silent) {
          const anglesStr = currentState.angles.map((a) => a.toFixed(2)).join(', ');
          addLog('', 'info', 'log_recalc', {
            angles: anglesStr,
            az: currentState.inputAzimuth,
            ell: currentState.inputEllipticity,
          });
        }

        console.log('>>> DIRECT_TASK_START', {
          timestamp: new Date().toISOString(),
          angles: currentState.angles,
          input: { az: currentState.inputAzimuth, ell: currentState.inputEllipticity },
          wl: { start: currentState.wlStart, end: currentState.wlEnd },
        });
      } else {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        abortControllerRef.current = new AbortController();
      }

      try {
        const c = 299.792458;
        const isThz = currentState.displayUnit === 'thz';
        const isMono = currentState.optMode === 'mono';
        const reqWlStart = isThz
          ? isMono
            ? c / currentState.wlStart
            : c / currentState.wlEnd
          : currentState.wlStart;
        const reqWlEnd = isThz
          ? isMono
            ? c / currentState.wlStart
            : c / currentState.wlStart
          : isMono
            ? currentState.wlStart
            : currentState.wlEnd;
        const reqPlotWlStart = isThz ? c / currentState.plotWlEnd : currentState.plotWlStart;
        const reqPlotWlEnd = isThz ? c / currentState.plotWlStart : currentState.plotWlEnd;

        const isRad = currentState.azimuthUnit === 'rad';
        const isPlateRad = currentState.plateAngleUnit === 'rad';
        const isRaw = currentState.ellipticityUnit === 'deg'; // The default raw ratio is a/b

        const request: CalculationRequest = {
          wl_start: reqWlStart,
          wl_end: reqWlEnd,
          az_in: isRad ? radToDeg(currentState.inputAzimuth) : currentState.inputAzimuth,
          ell_in: isRaw ? angleToRaw(currentState.inputEllipticity) : currentState.inputEllipticity,
          target_az: isRad ? radToDeg(currentState.targetAzimuth) : currentState.targetAzimuth,
          target_ell: isRaw
            ? angleToRaw(currentState.targetEllipticity)
            : currentState.targetEllipticity,
          target_az_dev: isRad
            ? radToDeg(currentState.targetAzimuthDev)
            : currentState.targetAzimuthDev,
          target_ell_dev: isRaw
            ? angleToRaw(currentState.targetEllipticityDev)
            : currentState.targetEllipticityDev,
          mode: currentState.optMode,
          priority: currentState.priority,
          current_angles: isPlateRad ? currentState.angles.map(radToDeg) : currentState.angles,
          with_bootstrap: currentState.enableBootstrap,
          bootstrap_iters: currentState.bootstrapIters,
          angle_error: currentState.angleError,
          sparse_pts: currentState.sparsePts,
          plot_wl_start: reqPlotWlStart,
          plot_wl_end: reqPlotWlEnd,
          plot_wl_points: currentState.plotWlPoints,
        };

        const rawData = await apiRequest<any>(
          '/api/calculate',
          {
            method: 'POST',
            headers: API_HEADERS,
            body: request,
            signal: isAuto ? abortControllerRef.current?.signal : undefined,
          },
          { timeout: 30000, retries: isAuto ? 0 : 1 }
        );

        const data: CalculationResult = new CalculationResultModel(rawData);
        data.isRecalc = true;

        const result: AppMetrics = {
          rms_ell: data.metrics.rms_ell,
          rms_az: data.metrics.rms_az,
          avg_az_err_deg: data.metrics.avg_az_err_deg,
          bandwidth_pct: data.metrics.bandwidth_pct,
          bandwidth_ell: data.metrics.bandwidth_ell,
          bandwidth_az: data.metrics.bandwidth_az,
          stability_index: data.metrics.stability_index,
          avg_purity: data.metrics.avg_purity,
          merit_function: data.metrics.merit_function || 0,
        };
        setMetrics(result);
        setCalcResult(data);

        if (!isAuto) {
          setStatus('status_idle');
          if (!silent) {
            addLog(
              '',
              'success',
              'log_success',
              {
                rms_ell: result.rms_ell.toFixed(4),
                rms_az: result.rms_az !== undefined ? result.rms_az.toFixed(2) : '?',
                az_err:
                  result.avg_az_err_deg !== undefined ? result.avg_az_err_deg.toFixed(2) : '?',
              },
              currentState,
              data
            );
          }
        }
      } catch (error: any) {
        if (error.name === 'AbortError' || error.message === 'AbortError') {
          // Ignored
          return;
        }
        if (!isAuto) {
          console.error(error);
          if (!silent) {
            addLog(error.message, 'error');
          }
          setStatus('status_idle');
        }
      }
    },
    [appState, status, addLog]
  );

  // Real-time automatic recalculation with throttled logging
  useEffect(() => {
    if (appState.autoRecalculate) {
      const waitTime = appState.enableBootstrap ? 300 : 50;
      const timeoutId = setTimeout(() => {
        handleRecalculate(true);
      }, waitTime);
      return () => clearTimeout(timeoutId);
    }
  }, [
    appState.angles,
    appState.autoRecalculate,
    appState.enableBootstrap,
    appState.bootstrapIters,
    appState.angleError,
    appState.sparsePts,
    handleRecalculate,
  ]);

  const handleLogAction = useCallback(
    (action: 'export' | 'load_vars', log: LogEntry) => {
      if (action === 'export' && log.resultSnapshot) {
        const state = log.stateSnapshot;
        const csvContent = generateSpectralDataCSV(
          log.resultSnapshot.plots,
          log.resultSnapshot.uncertainty,
          t,
          i18n.language,
          state
        );

        const anglesStr = log.resultSnapshot.angles.map((a) => a.toFixed(2)).join('_');
        // Format time as hh-mm-ss
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const timeStr = `${year}-${month}-${day}_${log.timestamp.replace(/:/g, '-')}`;

        const mat = state?.materialName || 'Quartz';
        // Format thicknesses by replacing comma and space with underscore
        const thicks = (state?.thicknessesString || 'Unknown')
          .replace(/,\s*/g, '_')
          .replace(/\s+/g, '_');

        const filename = `Tpt_spectra_${anglesStr}_${timeStr}_${mat}_${thicks}.csv`;
        downloadCSV(filename, csvContent);
      } else if (action === 'load_vars' && log.stateSnapshot) {
        setAppState((prev) => {
          const newState = { ...prev, ...log.stateSnapshot };
          if (log.resultSnapshot?.angles) {
            newState.angles = log.resultSnapshot.angles;
          }

          Promise.resolve().then(() => handleRecalculate(false, newState as AppState, true));

          return newState as AppState;
        });
      }
    },
    [handleRecalculate, t, i18n.language]
  );

  return (
    <div className="flex flex-col min-h-screen lg:h-screen lg:max-h-screen bg-dusty-900 dark:bg-midnight-900 transition-colors duration-300 lg:pl-16 pb-24 lg:pb-0 overflow-x-hidden lg:overflow-hidden">
      <AppNavigation />
      {status === 'status_initializing' && (
        <div className="fixed inset-0 z-[100] bg-dusty-900/80 dark:bg-midnight-900/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-teal mb-4"></div>
          <p className="text-dusty-300 dark:text-midnight-300 font-medium animate-pulse">
            {t('status_initializing') || 'Initializing Engine...'}
          </p>
        </div>
      )}
      <Header
        onOpenSettings={() => {
          previousSettingsRef.current = appState;
          setShowSettings(true);
        }}
        onOpenHelp={() => setShowHelp(true)}
        isApp={true}
        theme={theme}
        toggleTheme={toggleTheme}
        changeLanguage={changeLanguage}
      />

      <main className="flex-1 flex flex-col lg:flex-row p-4 lg:pb-4 gap-4 max-w-[1536px] w-full mx-auto min-h-[calc(100vh-64px)] lg:h-[calc(100vh-84px)] lg:max-h-[calc(100vh-84px)] lg:min-h-0 transition-colors duration-300">
        {/* Mobile Tab Switcher */}
        <div className="flex lg:hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 p-1 rounded-xl shadow-sm mb-2 shrink-0">
          <button
            onClick={() => setActiveTab('inputs')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'inputs' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {t('lbl_input_state')}
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'analysis' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {t('lbl_view_spectra')}
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'logs' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {t('tab_logs') || 'LOGS'}
          </button>
        </div>

        {/* Left column - Settings / Input Panel */}
        <div
          className={clsx(
            'w-full lg:w-96 flex-shrink-0 transition-all mx-auto lg:mx-0 max-w-[450px] md:max-w-[480px] lg:max-w-none',
            'lg:h-full lg:overflow-y-auto lg:pr-2 styled-scrollbar',
            activeTab !== 'inputs' && 'hidden lg:block'
          )}
        >
          <InputPanel
            state={appState}
            onChange={handleStateChange}
            onCalculate={handleCalculate}
            onRecalculate={handleRecalculate}
            status={status}
          />
        </div>

        {/* Right column - Content */}
        <div
          className={clsx(
            'flex-1 flex flex-col gap-4 min-h-0',
            'lg:h-full lg:overflow-y-auto lg:pr-2 styled-scrollbar',
            activeTab === 'inputs' && 'hidden lg:flex'
          )}
        >
          {/* Plot Area */}
          <div
            className={clsx(
              'flex flex-col order-2 lg:order-1 min-w-0 shrink-0',
              activeTab === 'logs' && 'hidden lg:flex'
            )}
          >
            <PlotPanel state={appState} result={calcResult} resetZoomTrigger={resetZoomTrigger} />
          </div>

          {/* Metrics Area */}
          <div
            className={clsx(
              'order-1 lg:order-2 shrink-0',
              activeTab === 'logs' && 'hidden lg:block'
            )}
          >
            <MetricsPanel metrics={metrics} thresholds={METRIC_THRESHOLDS} />
          </div>

          {/* Log Console */}
          <div
            className={clsx(
              'order-3 transition-all shrink-0',
              activeTab === 'logs' ? 'flex-1 min-h-[400px] lg:h-72' : 'h-48 lg:h-72',
              activeTab !== 'logs' && 'hidden lg:block'
            )}
          >
            <LogPanel logs={logs} status={status} onAction={handleLogAction} />
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsPanel
          state={appState}
          onChange={handleStateChange}
          onClose={() => setShowSettings(false)}
          onApply={() => {
            if (previousSettingsRef.current) {
              const prev = previousSettingsRef.current;
              if (
                prev.plotWlStart !== appState.plotWlStart ||
                prev.plotWlEnd !== appState.plotWlEnd ||
                prev.plotWlPoints !== appState.plotWlPoints
              ) {
                setResetZoomTrigger((v) => v + 1);
              }
            }
            setShowSettings(false);
          }}
          onReset={() => {
            setAppState(DEFAULT_STATE);
          }}
          theme={theme}
          toggleTheme={toggleTheme}
          changeLanguage={changeLanguage}
        />
      )}

      {/* Help Modal */}
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
    </div>
  );
}

export default App;
