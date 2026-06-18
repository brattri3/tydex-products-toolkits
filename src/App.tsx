import { useEffect, useCallback, useRef, useState, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { MainLayout } from './components/MainLayout';
import { AppState, CalculationRequest, CalculationResult, AppMetrics, LogLevel, LogEntry } from './types';
import { apiRequest } from './lib/api';
import { CalculationResultModel } from './models/ApiResponse';
import { downloadCSV, generateSpectralDataCSV } from './utils/export';
import { useAppStore } from './store/appStore';

// Heavy components - Code Splitting
const InputPanel = lazy(() => import('./components/InputPanel').then(m => ({ default: m.InputPanel })));
const PlotPanel = lazy(() => import('./components/PlotPanel').then(m => ({ default: m.PlotPanel })));
const SettingsPanel = lazy(() => import('./components/SettingsPanel').then(m => ({ default: m.SettingsPanel })));
const MetricsPanel = lazy(() => import('./components/MetricsPanel').then(m => ({ default: m.MetricsPanel })));
const LogPanel = lazy(() => import('./components/LogPanel').then(m => ({ default: m.LogPanel })));
const HelpModal = lazy(() => import('./components/HelpModal').then(m => ({ default: m.HelpModal })));
const WelcomeModal = lazy(() => import('./components/WelcomeModal').then(m => ({ default: m.WelcomeModal })));

const METRIC_THRESHOLDS = {
  rms_ell: [0.005, 0.05] as [number, number],
  rms_az: [1.0, 5.0] as [number, number],
  bw_ell: [95, 80] as [number, number],
  bw_az: [95, 80] as [number, number],
  stab: [0.005, 0.05] as [number, number],
  pur: [0.01, 0.05] as [number, number]
};

let initLogDone = false;

const API_HEADERS = {
  'Content-Type': 'application/json'
};

// Loading fallback component
const ComponentLoader = () => (
  <div className="flex items-center justify-center p-8 w-full h-full min-h-[100px]">
    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal"></div>
  </div>
);

function App() {
  const { t, i18n } = useTranslation();
  
  // Zustand State
  const { 
    appState, setAppState, 
    metrics, setMetrics, 
    calcResult, setCalcResult, 
    status, setStatus, 
    logs, addLog,
    resetZoomTrigger, setResetZoomTrigger,
    resetState
  } = useAppStore();

  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [activeTab, setActiveTab] = useState<'inputs' | 'analysis' | 'logs'>('inputs');
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastLoggedAngles = useRef<string>('');
  const previousSettingsRef = useRef<AppState | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const toggleTheme = useCallback(() => {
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

  // Initial Configuration Fetch and Demo Logs
  useEffect(() => {
    if (!initLogDone) {
      addLog('', 'info', 'log_init_engine');
      
      Promise.all([
        apiRequest<Record<string, any>>('/api/materials', { method: 'GET' }, { retries: 3 }),
        apiRequest<Record<string, any>>('/api/config', { method: 'GET' }, { retries: 3 })
      ]).then(([materialsData, configData]) => {
         setAppState(prev => {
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
                 maxThz: (299.792458 / materialsData.wl_min).toFixed(2)
               });
             }
           }
           
           if (configData) {
             nextState.angleError = configData.angle_error ?? nextState.angleError;
             nextState.targetAzimuthDev = configData.target_az_dev ?? nextState.targetAzimuthDev;
             nextState.targetEllipticityDev = configData.target_ell_dev ?? nextState.targetEllipticityDev;
             nextState.bwThresh = configData.bw_thresh ?? nextState.bwThresh;
             nextState.enableBootstrap = configData.show_bootstrap ?? nextState.enableBootstrap;
           }
           
           addLog('', 'info', 'log_solver_ready');
           handleRecalculate(false, nextState as AppState);
           return nextState;
         });
      }).catch(err => {
        console.error("Failed to load generic material or app config", err);
        addLog('', 'info', 'log_solver_ready');
        handleRecalculate(false);
      });

      initLogDone = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const handleStateChange = (updates: Partial<AppState>) => {
    setAppState(updates);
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
      priority: priorityStr
    });
    
    console.log(">>> INV_TASK_START", {
      timestamp: new Date().toISOString(),
      target: { az: appState.targetAzimuth, ell: appState.targetEllipticity },
      input: { az: appState.inputAzimuth, ell: appState.inputEllipticity },
      wl: { start: appState.wlStart, end: appState.wlEnd },
      mode: appState.optMode,
      priority: appState.priority
    });

    try {
      const c = 299.792458;
      const isThz = appState.displayUnit === 'thz';
      const isMono = appState.optMode === 'mono';
      const reqWlStart = isThz ? (isMono ? c / appState.wlStart : c / appState.wlEnd) : appState.wlStart;
      const reqWlEnd = isThz ? (isMono ? c / appState.wlStart : c / appState.wlStart) : (isMono ? appState.wlStart : appState.wlEnd);
      const reqPlotWlStart = isThz ? c / appState.plotWlEnd : appState.plotWlStart;
      const reqPlotWlEnd = isThz ? c / appState.plotWlStart : appState.plotWlEnd;

      const request: CalculationRequest = {
        wl_start: reqWlStart,
        wl_end: reqWlEnd,
        az_in: appState.inputAzimuth,
        ell_in: appState.inputEllipticity,
        target_az: appState.targetAzimuth,
        target_ell: appState.targetEllipticity,
        target_az_dev: appState.targetAzimuthDev,
        target_ell_dev: appState.targetEllipticityDev,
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
          robustness: appState.useRobustness ? appState.robustnessWeight : 0
        },
        plot_wl_start: reqPlotWlStart,
        plot_wl_end: reqPlotWlEnd,
        plot_wl_points: appState.plotWlPoints
      };

      const rawData = await apiRequest<CalculationResult>('/api/calculate', {
        method: 'POST',
        headers: API_HEADERS,
        body: request
      }, { timeout: 120000, retries: 2 });
      
      const data: CalculationResult = new CalculationResultModel(rawData);
      data.isRecalc = false;

      setAppState({ angles: data.angles });
      const result: AppMetrics = {
        rms_ell: data.metrics.rms_ell,
        rms_az: data.metrics.rms_az,
        avg_az_err_deg: data.metrics.avg_az_err_deg,
        bandwidth_pct: data.metrics.bandwidth_pct,
        bandwidth_ell: data.metrics.bandwidth_ell,
        bandwidth_az: data.metrics.bandwidth_az,
        stability_index: data.metrics.stability_index,
        avg_purity: data.metrics.avg_purity,
        merit_function: data.metrics.merit_function || 0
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
          evals: data.solver_metadata.nfev
        });

        const anglesStr = data.angles.map((a, i) => `φ${i+1}=${a.toFixed(2)}°`).join(', ');
        
        // Цвет лога в зависимости от результата (RMS < 0.005 - отлично)
        const isExcellent = result.rms_ell < 0.005;
        const level: LogLevel = isExcellent ? 'success' : 'info';

        // Итоговое решение
        const isMono = appState.optMode === 'mono';
        const solKey = isMono ? 'log_solution_found_mono' : 'log_solution_found';
        addLog('', level, solKey, { 
          angles: anglesStr,
          az: data.solver_metadata.achieved?.az.toFixed(2) || '?',
          ell: data.solver_metadata.achieved?.ell.toFixed(3) || '?',
          rms_ell: result.rms_ell.toFixed(6),
          rms_az: result.rms_az !== undefined ? result.rms_az.toFixed(4) : '?',
          az_err: result.avg_az_err_deg !== undefined ? result.avg_az_err_deg.toFixed(2) : '?'
        }, appState, data);
      } else {
        addLog('', 'success', 'log_success', { 
          rms_ell: result.rms_ell.toFixed(4),
          rms_az: result.rms_az !== undefined ? result.rms_az.toFixed(2) : '?',
          az_err: result.avg_az_err_deg !== undefined ? result.avg_az_err_deg.toFixed(2) : '?'
        }, appState, data);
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

  const handleRecalculate = async (isAuto = false, stateOverride?: AppState, silent = false) => {
    const currentState = stateOverride || appState;
    if (!isAuto) {
      if (status === 'status_calc') return;
      setStatus('status_calc');
      
      if (!silent) {
        const anglesStr = currentState.angles.map(a => a.toFixed(2)).join(', ');
        addLog('', 'info', 'log_recalc', { 
          angles: anglesStr,
          az: currentState.inputAzimuth,
          ell: currentState.inputEllipticity
        });
      }
      
      console.log(">>> DIRECT_TASK_START", {
        timestamp: new Date().toISOString(),
        angles: currentState.angles,
        input: { az: currentState.inputAzimuth, ell: currentState.inputEllipticity },
        wl: { start: currentState.wlStart, end: currentState.wlEnd }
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
      const reqWlStart = isThz ? (isMono ? c / currentState.wlStart : c / currentState.wlEnd) : currentState.wlStart;
      const reqWlEnd = isThz ? (isMono ? c / currentState.wlStart : c / currentState.wlStart) : (isMono ? currentState.wlStart : currentState.wlEnd);
      const reqPlotWlStart = isThz ? c / currentState.plotWlEnd : currentState.plotWlStart;
      const reqPlotWlEnd = isThz ? c / currentState.plotWlStart : currentState.plotWlEnd;

      const request: CalculationRequest = {
        wl_start: reqWlStart,
        wl_end: reqWlEnd,
        az_in: currentState.inputAzimuth,
        ell_in: currentState.inputEllipticity,
        target_az: currentState.targetAzimuth,
        target_ell: currentState.targetEllipticity,
        target_az_dev: currentState.targetAzimuthDev,
        target_ell_dev: currentState.targetEllipticityDev,
        mode: currentState.optMode,
        priority: currentState.priority,
        current_angles: currentState.angles,
        with_bootstrap: currentState.enableBootstrap,
        bootstrap_iters: currentState.bootstrapIters,
        angle_error: currentState.angleError,
        sparse_pts: currentState.sparsePts,
        plot_wl_start: reqPlotWlStart,
        plot_wl_end: reqPlotWlEnd,
        plot_wl_points: currentState.plotWlPoints
      };

      const rawData = await apiRequest<CalculationResult>('/api/calculate', {
        method: 'POST',
        headers: API_HEADERS,
        body: request,
        signal: isAuto ? abortControllerRef.current?.signal : undefined
      }, { timeout: 30000, retries: isAuto ? 0 : 1 });
      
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
        merit_function: data.metrics.merit_function || 0
      };
      setMetrics(result);
      setCalcResult(data);
      
      if (!isAuto) {
        setStatus('status_idle');
        if (!silent) {
          addLog('', 'success', 'log_success', { 
            rms_ell: result.rms_ell.toFixed(4),
            rms_az: result.rms_az !== undefined ? result.rms_az.toFixed(2) : '?',
            az_err: result.avg_az_err_deg !== undefined ? result.avg_az_err_deg.toFixed(2) : '?'
          }, currentState, data);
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
  };

  // Real-time automatic recalculation with throttled logging
  useEffect(() => {
    if (appState.autoRecalculate) {
      const waitTime = appState.enableBootstrap ? 300 : 50; 
      const timeoutId = setTimeout(() => {
        handleRecalculate(true);
        
        // Only log if angles changed significantly (or just changed at all but debounced)
        const anglesStr = JSON.stringify(appState.angles);
        if (anglesStr !== lastLoggedAngles.current) {
          // We don't log EVERY change to avoid flooding
        }
      }, waitTime);
      return () => clearTimeout(timeoutId);
    }
  }, [appState.angles, appState.autoRecalculate, appState.enableBootstrap, appState.bootstrapIters, appState.angleError, appState.sparsePts]);

  const handleLogAction = useCallback((action: 'export' | 'load_vars', log: LogEntry) => {
    if (action === 'export' && log.resultSnapshot) {
      const state = log.stateSnapshot;
      const csvContent = generateSpectralDataCSV(log.resultSnapshot.plots, log.resultSnapshot.uncertainty, t, i18n.language, state);
      
      const anglesStr = log.resultSnapshot.angles.map((a: number) => a.toFixed(2)).join('_');
      // Format time as hh-mm-ss
      const d = new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const timeStr = `${year}-${month}-${day}_${log.timestamp.replace(/:/g, '-')}`;
      
      const mat = state?.materialName || 'Quartz';
      // Format thicknesses by replacing comma and space with underscore
      const thicks = (state?.thicknessesString || 'Unknown').replace(/,\s*/g, '_').replace(/\s+/g, '_');
      
      const filename = `Tpt_spectra_${anglesStr}_${timeStr}_${mat}_${thicks}.csv`;
      downloadCSV(filename, csvContent);
    } else if (action === 'load_vars' && log.stateSnapshot) {
      const newState = { ...appState, ...log.stateSnapshot };
      if (log.resultSnapshot?.angles) {
        newState.angles = log.resultSnapshot.angles;
      }
      
      setAppState(newState);
      // We defer recalculation slightly to ensure state is flushed.
      Promise.resolve().then(() => handleRecalculate(false, newState as AppState, true));
    }
  }, [addLog, handleRecalculate, appState, setAppState, t, i18n.language]);

  return (
    <MainLayout 
      status={status} 
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onOpenSettings={() => {
        previousSettingsRef.current = appState;
        setShowSettings(true);
      }}
      onOpenHelp={() => setShowHelp(true)}
    >
      <div className={clsx(
        "w-full lg:w-96 flex-shrink-0 transition-all",
        activeTab !== 'inputs' && "hidden lg:block"
      )}>
        <Suspense fallback={<ComponentLoader />}>
          <InputPanel 
            state={appState} 
            onChange={handleStateChange} 
            onCalculate={handleCalculate}
            onRecalculate={handleRecalculate}
          />
        </Suspense>
      </div>

      {/* Right column - Content */}
      <motion.div 
        layout
        className={clsx(
          "flex-1 flex flex-col gap-4 md:gap-6 min-h-0",
          activeTab === 'inputs' && "hidden lg:flex"
        )}
      >
        {/* Metrics Area - Moved UP on mobile */}
        <div className={clsx(
          "order-1 lg:order-2",
          activeTab === 'logs' && "hidden lg:block"
        )}>
          <Suspense fallback={<ComponentLoader />}>
            <MetricsPanel metrics={metrics} thresholds={METRIC_THRESHOLDS} />
          </Suspense>
        </div>

        {/* Plot Area - Moved DOWN on mobile */}
        <div className={clsx(
          "flex flex-col order-2 lg:order-1",
          activeTab === 'logs' && "hidden lg:flex"
        )}>
          <Suspense fallback={<ComponentLoader />}>
            <PlotPanel state={appState} result={calcResult} resetZoomTrigger={resetZoomTrigger} />
          </Suspense>
        </div>
        
        {/* Log Console */}
        <div className={clsx(
          "order-3 transition-all shrink-0",
          activeTab === 'logs' ? "flex-1 min-h-[400px] lg:h-72" : "h-48 lg:h-72",
          activeTab !== 'logs' && "hidden lg:block"
        )}>
          <Suspense fallback={<ComponentLoader />}>
            <LogPanel logs={logs} status={status} onAction={handleLogAction} />
          </Suspense>
        </div>
      </motion.div>

      {/* Modals */}
      <Suspense fallback={null}>
        <WelcomeModal theme={theme} toggleTheme={toggleTheme} changeLanguage={changeLanguage} onOpenSettings={() => setShowSettings(true)} />
      </Suspense>

      {showSettings && (
        <Suspense fallback={null}>
          <SettingsPanel 
            state={appState}
            onChange={handleStateChange}
            onClose={() => setShowSettings(false)}
            onApply={() => {
              console.log("Saving settings to backend...", appState);
              addLog('', 'success', 'status_success');
              
              if (previousSettingsRef.current) {
                const prev = previousSettingsRef.current;
                if (prev.plotWlStart !== appState.plotWlStart ||
                    prev.plotWlEnd !== appState.plotWlEnd ||
                    prev.plotWlPoints !== appState.plotWlPoints) {
                  addLog('', 'info', 'log_plot_range_updated', {
                    start: appState.plotWlStart,
                    end: appState.plotWlEnd,
                    points: appState.plotWlPoints
                  });
                  setResetZoomTrigger(v => v + 1);
                }
              }
              
              setShowSettings(false);
            }}
            onReset={() => {
              resetState();
              addLog('', 'warning', 'log_factory_reset');
            }}
          />
        </Suspense>
      )}

      {showHelp && (
        <Suspense fallback={null}>
          <HelpModal onClose={() => setShowHelp(false)} />
        </Suspense>
      )}
    </MainLayout>
  );
}

export default App;
