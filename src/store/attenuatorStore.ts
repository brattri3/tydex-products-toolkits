import { create } from 'zustand';
import { AttenuatorCalibrateResponse, AttenuatorApplyResponse } from '../types';

interface AttenuatorStoreState {
  calibratedDs: AttenuatorCalibrateResponse | null;
  loadingCal: boolean;
  error: string | null;
  noiseMethod: 'dark' | 'hf';
  freqTarget: number;
  freqBandwidth: number;
  
  inputPolMode: 'unpolarized' | 'partially_polarized' | 'fully_polarized';
  unpolIntensity: number;
  fullyPol: { intensity: number; azimuth: number; ellipticity: number };
  stokes: { s0: number; s1: number; s2: number; s3: number };
  
  targetMetricMode: 'transmission' | 'attenuation';
  targetMetricValue: number;
  referenceMode: 'input' | 'parallel';
  detectorType: 'sensitive' | 'insensitive';
  targetOutputAzimuth: number;
  
  alpha1: number;
  alpha2: number;
  applyResult: AttenuatorApplyResponse | null;
  
  setCalibratedDs: (data: AttenuatorCalibrateResponse | null) => void;
  setLoadingCal: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setNoiseMethod: (method: 'dark' | 'hf') => void;
  setFreqTarget: (freq: number) => void;
  setFreqBandwidth: (bw: number) => void;
  
  setInputPolMode: (mode: 'unpolarized' | 'partially_polarized' | 'fully_polarized') => void;
  setUnpolIntensity: (val: number) => void;
  setFullyPol: (val: { intensity: number; azimuth: number; ellipticity: number }) => void;
  setStokes: (val: { s0: number; s1: number; s2: number; s3: number }) => void;
  
  setTargetMetricMode: (mode: 'transmission' | 'attenuation') => void;
  setTargetMetricValue: (val: number) => void;
  setReferenceMode: (mode: 'input' | 'parallel') => void;
  setDetectorType: (type: 'sensitive' | 'insensitive') => void;
  setTargetOutputAzimuth: (az: number) => void;
  
  setAlpha1: (a1: number) => void;
  setAlpha2: (a2: number) => void;
  setApplyResult: (res: AttenuatorApplyResponse | null) => void;
}

export const useAttenuatorStore = create<AttenuatorStoreState>((set) => ({
  calibratedDs: null,
  loadingCal: false,
  error: null,
  noiseMethod: 'dark',
  freqTarget: 1.0,
  freqBandwidth: 0.2,
  
  inputPolMode: 'partially_polarized',
  unpolIntensity: 1.0,
  fullyPol: { intensity: 1.0, azimuth: 0, ellipticity: 0 },
  stokes: { s0: 1, s1: 0, s2: 0, s3: 0.5 },
  
  targetMetricMode: 'transmission',
  targetMetricValue: -10,
  referenceMode: 'input',
  detectorType: 'sensitive',
  targetOutputAzimuth: 0,
  
  alpha1: 0,
  alpha2: 0,
  applyResult: null,
  
  setCalibratedDs: (calibratedDs) => set({ calibratedDs }),
  setLoadingCal: (loadingCal) => set({ loadingCal }),
  setError: (error) => set({ error }),
  setNoiseMethod: (noiseMethod) => set({ noiseMethod }),
  setFreqTarget: (freqTarget) => set({ freqTarget }),
  setFreqBandwidth: (freqBandwidth) => set({ freqBandwidth }),
  
  setInputPolMode: (inputPolMode) => set({ inputPolMode }),
  setUnpolIntensity: (unpolIntensity) => set({ unpolIntensity }),
  setFullyPol: (fullyPol) => set({ fullyPol }),
  setStokes: (stokes) => set({ stokes }),
  
  setTargetMetricMode: (targetMetricMode) => set({ targetMetricMode }),
  setTargetMetricValue: (targetMetricValue) => set({ targetMetricValue }),
  setReferenceMode: (referenceMode) => set({ referenceMode }),
  setDetectorType: (detectorType) => set({ detectorType }),
  setTargetOutputAzimuth: (targetOutputAzimuth) => set({ targetOutputAzimuth }),
  
  setAlpha1: (alpha1) => set({ alpha1 }),
  setAlpha2: (alpha2) => set({ alpha2 }),
  setApplyResult: (applyResult) => set({ applyResult }),
}));
