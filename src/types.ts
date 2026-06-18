export type LogLevel = 'info' | 'success' | 'warning' | 'error';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  key?: string;
  params?: Record<string, any>;
  count?: number;
  stateSnapshot?: Partial<AppState>;
  resultSnapshot?: CalculationResult;
}

export interface AppMetrics {
  rms_ell: number;
  rms_az?: number;
  avg_az_err_deg?: number;
  bandwidth_pct: number;
  bandwidth_az?: number;
  bandwidth_ell?: number;
  stability_index: number;
  avg_purity: number;
  merit_function: number;
}

export interface FileData {
  time_ps: number[];
  amplitude: number[];
}

export interface FtirFileData {
  frequency: number[];
  intensity: number[];
}

export interface TdsData {
  frequency_thz: number[];
  S0: number[];
  S1: number[];
  S2: number[];
  S3: number[];
  azimuth_deg: number[];
  ellipticity_deg: number[];
  transmission?: number[];
}

export interface TdsRequest {
  time_ps: number[];
  e45_amplitude: number[];
  e315_amplitude: number[];
  window_size?: number | null;
}

export interface FtirRequest {
  frequency_cm1: number[];
  i_0: number[];
  i_45: number[];
  i_90: number[];
  i_135: number[];
}

export interface AppState {
  inputAzimuth: number;
  inputEllipticity: number;
  targetAzimuth: number;
  targetEllipticity: number;
  targetAzimuthDev: number;
  targetEllipticityDev: number;
  optMode: 'mono' | 'achromatic';
  wlStart: number;
  wlEnd: number;
  priority: 'auto' | 'accuracy' | 'stability' | 'custom';
  angles: number[];

  // Settings
  autoRecalculate: boolean;
  enableBootstrap: boolean;
  enablePoincare: boolean;
  reachabilityPts: number;
  thicknessesString: string;
  materialName: string;
  bootstrapIters: number;
  angleError: number;
  sparsePts: number;
  bwThresh: number;
  optPoints: number;
  weightEll: number;
  weightAz: number;
  weightPur: number;
  useFlatness: boolean;
  useRobustness: boolean;
  flatnessWeight: number;
  robustnessWeight: number;
  plotWlStart: number;
  plotWlEnd: number;
  plotWlPoints: number;

  // License & Pro Mode
  licenseKey?: string;
  proModeEnabled?: boolean;
  
  // Experimental Features
  showExperimentalOverlay: boolean;
  experimentalData: TdsData | null;
  experimentalWindowSize: number;
  useExperimentalGating: boolean;
  expSourceType: 'tds' | 'ftir';
  expAzimuthOffset: number;
  expAzimuthFlip: boolean;
  expAzimuthUnfold: boolean;

  // Experimental Raw File Data for Persistence
  e45File?: FileData | null;
  e315File?: FileData | null;
  i0File?: FtirFileData | null;
  i45File?: FtirFileData | null;
  i90File?: FtirFileData | null;
  i135File?: FtirFileData | null;

  wlMin: number;
  wlMax: number;
  displayUnit: 'um' | 'thz';
}

// --- API CONTRACT TYPES ---

export interface OptimizationWeights {
  ell: number;
  az: number;
  purity: number;
  flatness?: number;
  robustness?: number;
}

export interface CalculationRequest {
  wl_start: number;
  wl_end: number;
  az_in: number;
  ell_in: number;
  target_az?: number;
  target_ell?: number;
  target_az_dev?: number;
  target_ell_dev?: number;
  mode: 'achromatic' | 'mono';
  priority: 'auto' | 'stability' | 'accuracy' | 'transmission' | 'custom';
  current_angles?: number[];
  with_bootstrap: boolean;
  bootstrap_iters?: number;
  angle_error?: number;
  sparse_pts?: number;
  weights?: OptimizationWeights;
  plot_wl_start?: number;
  plot_wl_end?: number;
  plot_wl_points?: number;
  thicknesses?: number[];
}

export interface SpectralData {
  wavelengths: number[];
  azimuth: number[];
  ellipticity: number[];
  retardation?: number[];
  eoa?: number[];
  purity?: number[];
  transmission?: number[];
  poincare_path?: { az: number; ell: number; type?: string }[];
}

export interface UncertaintyBounds {
  min: number[];
  max: number[];
}

export interface UncertaintyData {
  wl: number[];
  ellipticity: UncertaintyBounds;
  azimuth: UncertaintyBounds;
  retardation: UncertaintyBounds;
  eoa: UncertaintyBounds;
}

export interface CalculationResult {
  angles: number[];
  metrics: AppMetrics;
  plots: SpectralData;
  uncertainty?: UncertaintyData;
  solver_message: string;
  solver_metadata?: Record<string, any>;
  isRecalc?: boolean;
}

export interface ReachabilityRequest {
  az_in: number;
  ell_in: number;
  wavelength: number;
  n_samples: number;
}

export interface ReachabilityResponse {
  points: number[][]; // [x, y, z][]
}

export interface AttenuatorCalibrateRequest {
  freq_target?: number;
  freq_bandwidth?: number;
  serial?: string;
  noise_method?: 'dark' | 'hf';
}

export interface AttenuatorCalibrateResponse {
  angles: number[];
  transmissions: number[];
  tp: number;
  ts: number;
  alpha0: number;
  dynamic_range?: number;
  freqs: number[];
  spectra: Record<string, number[]>;
  dr_spectrum: number[];
}

export interface AttenuatorApplyRequest {
  tp: number;
  ts: number;
  S_in: number[];
  target_metric_mode: 'transmission' | 'attenuation';
  target_metric_value: number;
  reference_mode: 'input' | 'parallel';
  detector_type: 'sensitive' | 'insensitive';
  target_azimuth: number;
}

export interface AttenuatorDirectRequest {
  tp: number;
  ts: number;
  S_in: number[];
  alpha1: number;
  alpha2: number;
  detector_type: 'sensitive' | 'insensitive';
  target_azimuth: number;
}

export interface AttenuatorApplyResponse {
  alpha1: number;
  alpha2: number;
  S_out: number[];
  actual_intensity: number;
  goal_intensity: number;
}

// Constants moved to a dynamic fetch, no longer hardcoded
// export const WL_MIN = 49.57;
// export const WL_MAX = 31228.38;
