import { create } from 'zustand';
import { AppState, CalculationResult, AppMetrics, LogEntry, LogLevel } from '../types';

export const DEFAULT_STATE: AppState = {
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
  displayUnit: 'um'
};

interface AppStoreState {
  appState: AppState;
  metrics: AppMetrics | null;
  calcResult: CalculationResult | null;
  status: string;
  logs: LogEntry[];
  resetZoomTrigger: number;
  
  setAppState: (updates: Partial<AppState> | ((prev: AppState) => Partial<AppState>)) => void;
  setCalcResult: (result: CalculationResult | null) => void;
  setMetrics: (metrics: AppMetrics | null) => void;
  setStatus: (status: string) => void;
  setResetZoomTrigger: (val: number | ((prev: number) => number)) => void;
  addLog: (message: string, level?: LogLevel, key?: string, params?: any, stateSnapshot?: Partial<AppState>, resultSnapshot?: CalculationResult) => void;
  resetState: () => void;
}

export const useAppStore = create<AppStoreState>((set) => ({
  appState: DEFAULT_STATE,
  metrics: null,
  calcResult: null,
  status: 'status_initializing',
  logs: [],
  resetZoomTrigger: 0,

  setAppState: (updates) => set((state) => ({ 
    appState: { 
      ...state.appState, 
      ...(typeof updates === 'function' ? updates(state.appState) : updates) 
    } 
  })),
  setCalcResult: (calcResult) => set({ calcResult }),
  setMetrics: (metrics) => set({ metrics }),
  setStatus: (status) => set({ status }),
  setResetZoomTrigger: (val) => set((state) => ({ 
    resetZoomTrigger: typeof val === 'function' ? val(state.resetZoomTrigger) : val 
  })),
  
  addLog: (message, level = 'info', key, params, stateSnapshot, resultSnapshot) => 
    set((state) => {
      const prev = state.logs;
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
              resultSnapshot: resultSnapshot || last.resultSnapshot
            };
            return { logs: [updatedLast, ...prev.slice(1)] };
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
        resultSnapshot
      };
      return { logs: [newLog, ...prev].slice(0, 50) };
    }),

  resetState: () => set({ appState: DEFAULT_STATE, metrics: null, calcResult: null }),
}));
