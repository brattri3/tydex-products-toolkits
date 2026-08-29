import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { apiRequest } from './lib/api';
import { propagateUncertainty } from './utils/physicsUtils';
import {
  AttenuatorCalibrateRequest,
  AttenuatorCalibrateResponse,
  AttenuatorApplyResponse,
} from './types';
import { AttenuatorSettingsPanel } from './components/AttenuatorSettingsPanel';
import { AttenuatorInputPanel } from './components/AttenuatorInputPanel';
import { AttenuatorPassportPanel } from './components/AttenuatorPassportPanel';
import { AttenuatorDirectTaskPanel } from './components/AttenuatorDirectTaskPanel';
import { Header } from './components/Header';
import { AppNavigation } from './components/AppNavigation';
import { AppTabs } from './components/ui/AppTabs';
import { AppStatCard } from './components/ui/AppStatCard';
import {
  FileText,
  LayoutDashboard,
  Download,
  Activity,
  Settings,
  Zap,
  ShieldCheck,
  Maximize2,
  Eye,
} from 'lucide-react';
import hardwareSpecs from './data/hardware_models.json';

export default function Attenuator() {
  const [calibratedDs, setCalibratedDs] = useState<AttenuatorCalibrateResponse | null>(null);
  const [loadingCal, setLoadingCal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noiseMethod, setNoiseMethod] = useState<'dark' | 'hf'>('dark');

  // Settings Mode
  const [showSettings, setShowSettings] = useState(false);

  const [activeTab, setActiveTab] = useState<'inputs' | 'analysis' | 'direct' | 'passport'>(
    'inputs'
  );

  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'en';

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

  // Units Toggle States
  const [isFreqAlt, setIsFreqAlt] = useState(false); // true = µm, false = THz
  const [isIntensityAlt, setIsIntensityAlt] = useState(false); // true = mW/cm², false = W/m²
  const [isSolverAlt, setIsSolverAlt] = useState(false); // true = %, false = dB
  const [isManualAlt, setIsManualAlt] = useState(false); // true = rad, false = deg
  const [isEllipticityAlt, setIsEllipticityAlt] = useState(false); // true = deg, false = a/b
  const [isAzimuthAlt, setIsAzimuthAlt] = useState(false); // true = rad, false = deg
  const [angleTolerance, setAngleTolerance] = useState(0.15); // degrees
  const [intensityNoise, setIntensityNoise] = useState(0.5); // %
  const [dashboardDimension, setDashboardDimension] = useState<'percent' | 'db'>('percent');
  const [autoScale, setAutoScale] = useState(false);
  const [showNoise, setShowNoise] = useState(false);

  // Interface v2 States
  const [activeInterfaceMode, setActiveInterfaceMode] = useState<'v1' | 'v2'>('v2');
  const [useCaseScenario, setUseCaseScenario] = useState<
    'tds_pca' | 'golay_monochrom' | 'golay_thermal'
  >('tds_pca');
  const [attenuationDisplayMode, setAttenuationDisplayMode] = useState<'absolute' | 'relative'>(
    'absolute'
  );
  const [pcaConfigMode, setPcaConfigMode] = useState<'horizontal' | 'vertical' | 'custom'>(
    'horizontal'
  );
  const [customEmitterAngle, setCustomEmitterAngle] = useState(0);
  const [customDetectorAngle, setCustomDetectorAngle] = useState(0);

  const [freqTarget, setFreqTarget] = useState(1.0);
  const [freqBandwidth, setFreqBandwidth] = useState(0.2);
  const [inputPolMode, setInputPolMode] = useState<
    'unpolarized' | 'fully_polarized' | 'partially_polarized'
  >('partially_polarized');
  const [parPolSubMode, setParPolSubMode] = useState<'parameterized' | 'absolute' | 'normalized'>(
    'parameterized'
  );
  const [unpolIntensity, setUnpolIntensity] = useState(1.0);
  const [fullyPol, setFullyPol] = useState({ intensity: 1.0, azimuth: 0, ellipticity: 0 });

  const [targetMetricValue, setTargetMetricValue] = useState(-10);

  const [referenceMode, setReferenceMode] = useState<'input' | 'parallel'>('input');
  const [detectorType, setDetectorType] = useState<'sensitive' | 'insensitive'>('sensitive');
  const [targetOutputAzimuth, setTargetOutputAzimuth] = useState(0);

  const [alpha1, setAlpha1] = useState(0);
  const [alpha2, setAlpha2] = useState(0);

  // default stokes to half unpolarized, half right-circular as user requested
  const [stokes, setStokes] = useState({ s0: 1, s1: 0, s2: 0, s3: 0.5 });

  const [applyResult, setApplyResult] = useState<AttenuatorApplyResponse | null>(null);

  const [licenseKey, setLicenseKey] = useState<string>(() => {
    const saved = localStorage.getItem('tydex_license_key');
    if (saved) return saved;
    const appState = localStorage.getItem('appState_v1');
    if (appState) {
      try {
        const parsed = JSON.parse(appState);
        if (parsed.licenseKey) return parsed.licenseKey;
      } catch (e) {
        console.warn('Failed restoring state', e);
      }
    }
    return 'demo';
  });

  // Calculated Metrics for Dashboard (Frequency dependent)
  const dashboardMetrics = useMemo(() => {
    if (!calibratedDs || !calibratedDs.freqs) return { tp: 0, ts: 0, dr: 0, er: 0 };

    // Find index for freqTarget
    let idx = calibratedDs.freqs.findIndex((f) => f >= freqTarget);
    if (idx === -1) idx = calibratedDs.freqs.length - 1;

    // In a real app, we would average over freqBandwidth
    const tp = calibratedDs.spectra['0']
      ? Math.pow(10, calibratedDs.spectra['0'][idx] / 10)
      : calibratedDs.tp;
    const ts = calibratedDs.spectra['90']
      ? Math.pow(10, calibratedDs.spectra['90'][idx] / 10)
      : calibratedDs.ts;
    const dr = calibratedDs.dr_spectrum
      ? Math.abs(calibratedDs.dr_spectrum[idx])
      : (calibratedDs.dynamic_range ?? 0);
    const er = tp / Math.max(ts, 1e-12);

    return { tp, ts, dr, er };
  }, [calibratedDs, freqTarget]);

  // Detect hardware spec
  const hwSpec = useMemo(() => {
    return hardwareSpecs[licenseKey as keyof typeof hardwareSpecs] || hardwareSpecs['demo'];
  }, [licenseKey]);

  const handleCalibrate = useCallback(async () => {
    setLoadingCal(true);
    setError(null);
    try {
      const data = await apiRequest<AttenuatorCalibrateResponse>('/api/attenuator/calibrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          freq_target: freqTarget,
          freq_bandwidth: freqBandwidth,
          serial: licenseKey,
          noise_method: noiseMethod,
        } as AttenuatorCalibrateRequest,
      });
      setCalibratedDs(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingCal(false);
    }
  }, [freqTarget, freqBandwidth, noiseMethod, licenseKey]);

  useEffect(() => {
    handleCalibrate();
  }, [handleCalibrate]);

  const effectiveEmitterAngle = useMemo(() => {
    if (pcaConfigMode === 'horizontal') return 0;
    if (pcaConfigMode === 'vertical') return 90;
    return customEmitterAngle;
  }, [pcaConfigMode, customEmitterAngle]);

  const effectiveDetectorAngle = useMemo(() => {
    if (pcaConfigMode === 'horizontal') return 0;
    if (pcaConfigMode === 'vertical') return 90;
    return customDetectorAngle;
  }, [pcaConfigMode, customDetectorAngle]);

  const getStokesInput = useCallback(() => {
    if (activeInterfaceMode === 'v2') {
      // For v2 TDS, we assume fully linear polarization at emitter angle
      const psi = (effectiveEmitterAngle * Math.PI) / 180;
      return [1.0, Math.cos(2 * psi), Math.sin(2 * psi), 0.0];
    }

    let S_in = [1, 0, 0, 0];
    if (inputPolMode === 'unpolarized') {
      S_in = [unpolIntensity, 0, 0, 0];
    } else if (inputPolMode === 'partially_polarized') {
      S_in = [stokes.s0, stokes.s1, stokes.s2, stokes.s3];
    } else {
      const s0 = fullyPol.intensity;
      const chi = (fullyPol.ellipticity * Math.PI) / 180;
      const psi = (fullyPol.azimuth * Math.PI) / 180;
      S_in = [
        s0,
        s0 * Math.cos(2 * chi) * Math.cos(2 * psi),
        s0 * Math.cos(2 * chi) * Math.sin(2 * psi),
        s0 * Math.sin(2 * chi),
      ];
    }
    return S_in;
  }, [activeInterfaceMode, inputPolMode, unpolIntensity, stokes, fullyPol, effectiveEmitterAngle]);

  const liveUncertainty = useMemo(() => {
    if (!calibratedDs) return null;
    const S_in = getStokesInput();
    const tp = dashboardMetrics.tp ?? 1.0;
    const ts = dashboardMetrics.ts ?? 0.0;
    const detType = activeInterfaceMode === 'v2' ? 'sensitive' : detectorType;
    const detAz = activeInterfaceMode === 'v2' ? effectiveDetectorAngle : targetOutputAzimuth;
    return propagateUncertainty(
      S_in,
      alpha1,
      alpha2,
      tp,
      ts,
      detType,
      detAz,
      angleTolerance,
      intensityNoise
    );
  }, [
    calibratedDs,
    alpha1,
    alpha2,
    dashboardMetrics,
    detectorType,
    targetOutputAzimuth,
    angleTolerance,
    intensityNoise,
    getStokesInput,
    activeInterfaceMode,
    effectiveDetectorAngle,
  ]);

  const displayIntensity = useMemo(() => {
    const actual = applyResult?.actual_intensity ?? 0;
    const ref =
      activeInterfaceMode === 'v2' && attenuationDisplayMode === 'relative'
        ? (applyResult?.reference_intensity ?? 1)
        : 1.0;
    return actual / ref;
  }, [applyResult, attenuationDisplayMode, activeInterfaceMode]);

  const displayUncertainty = useMemo(() => {
    if (!liveUncertainty) return null;
    const ref =
      activeInterfaceMode === 'v2' && attenuationDisplayMode === 'relative'
        ? (applyResult?.reference_intensity ?? 1)
        : 1.0;

    const normNominal = liveUncertainty.nominalIntensity / ref;
    const normTotalError = liveUncertainty.totalError / ref;
    const normMin = Math.max(0, normNominal - normTotalError);
    const normMax = normNominal + normTotalError;
    const normErrorPercent = normNominal > 0 ? (normTotalError / normNominal) * 100 : 0;

    const normDbValue = normNominal > 0 ? 10 * Math.log10(normNominal) : -75;

    return {
      nominalIntensity: normNominal,
      totalError: normTotalError,
      minIntensity: normMin,
      maxIntensity: normMax,
      errorPercent: normErrorPercent,
      dbValue:
        activeInterfaceMode === 'v2' && attenuationDisplayMode === 'relative'
          ? (applyResult?.actual_db_relative ?? normDbValue)
          : liveUncertainty.dbValue,
      dbError: liveUncertainty.dbError,
    };
  }, [liveUncertainty, applyResult, attenuationDisplayMode, activeInterfaceMode]);

  const handleApplyOptimizer = async () => {
    if (!calibratedDs) return;
    setError(null);
    try {
      const S_in = getStokesInput();
      const detType = activeInterfaceMode === 'v2' ? 'sensitive' : detectorType;
      const detAz = activeInterfaceMode === 'v2' ? effectiveDetectorAngle : targetOutputAzimuth;

      const data = await apiRequest<AttenuatorApplyResponse>('/api/attenuator/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          tp: calibratedDs.tp,
          ts: calibratedDs.ts,
          S_in: S_in,
          target_metric_mode: isSolverAlt ? 'transmission' : 'attenuation',
          target_metric_value: targetMetricValue,
          reference_mode:
            activeInterfaceMode === 'v2'
              ? attenuationDisplayMode === 'relative'
                ? 'zero_angle'
                : 'input'
              : referenceMode,
          detector_type: detType,
          target_azimuth: detAz,
          freq_THz: freqTarget,
          use_case_scenario: activeInterfaceMode === 'v2' ? useCaseScenario : null,
          angle_offset: calibratedDs.alpha0,
        },
      });
      setApplyResult(data);
      setAlpha1(data.alpha1);
      setAlpha2(data.alpha2);

      if (window.innerWidth < 1024) setActiveTab('analysis');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleApplyDirect = async () => {
    if (!calibratedDs) return;
    setError(null);
    try {
      const S_in = getStokesInput();
      const detType = activeInterfaceMode === 'v2' ? 'sensitive' : detectorType;
      const detAz = activeInterfaceMode === 'v2' ? effectiveDetectorAngle : targetOutputAzimuth;

      const data = await apiRequest<AttenuatorApplyResponse>('/api/attenuator/direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          tp: calibratedDs.tp,
          ts: calibratedDs.ts,
          S_in: S_in,
          alpha1: alpha1,
          alpha2: alpha2,
          detector_type: detType,
          target_azimuth: detAz,
          freq_THz: freqTarget,
          use_case_scenario: activeInterfaceMode === 'v2' ? useCaseScenario : null,
          angle_offset: calibratedDs.alpha0,
        },
      });
      setApplyResult(data);
      if (window.innerWidth < 1024) setActiveTab('analysis');
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Bidirectional auto calculations for v2
  const recalculateFromTarget = useCallback(
    async (targetAtt: number) => {
      if (!calibratedDs) return;
      setError(null);
      try {
        const psi = (effectiveEmitterAngle * Math.PI) / 180;
        const S_in = [1.0, Math.cos(2 * psi), Math.sin(2 * psi), 0.0];

        const data = await apiRequest<AttenuatorApplyResponse>('/api/attenuator/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: {
            tp: dashboardMetrics.tp ?? calibratedDs.tp,
            ts: dashboardMetrics.ts ?? calibratedDs.ts,
            S_in: S_in,
            target_metric_mode: isSolverAlt ? 'transmission' : 'attenuation',
            target_metric_value: targetAtt,
            reference_mode:
              activeInterfaceMode === 'v2'
                ? attenuationDisplayMode === 'relative'
                  ? 'zero_angle'
                  : 'input'
                : 'input',
            detector_type: 'sensitive',
            target_azimuth: effectiveDetectorAngle,
            freq_THz: freqTarget,
            use_case_scenario: activeInterfaceMode === 'v2' ? useCaseScenario : null,
            angle_offset: calibratedDs.alpha0,
          },
        });
        setApplyResult(data);
        setAlpha1(data.alpha1);
        setAlpha2(data.alpha2);
      } catch (err: any) {
        setError(err.message);
      }
    },
    [
      calibratedDs,
      isSolverAlt,
      dashboardMetrics,
      effectiveEmitterAngle,
      effectiveDetectorAngle,
      freqTarget,
      useCaseScenario,
      activeInterfaceMode,
      attenuationDisplayMode,
    ]
  );

  const recalculateFromManual = useCallback(
    async (a1: number, a2: number) => {
      if (!calibratedDs) return;
      setError(null);
      try {
        const psi = (effectiveEmitterAngle * Math.PI) / 180;
        const S_in = [1.0, Math.cos(2 * psi), Math.sin(2 * psi), 0.0];

        const data = await apiRequest<AttenuatorApplyResponse>('/api/attenuator/direct', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: {
            tp: dashboardMetrics.tp ?? calibratedDs.tp,
            ts: dashboardMetrics.ts ?? calibratedDs.ts,
            S_in: S_in,
            alpha1: a1,
            alpha2: a2,
            detector_type: 'sensitive',
            target_azimuth: effectiveDetectorAngle,
            freq_THz: freqTarget,
            use_case_scenario: activeInterfaceMode === 'v2' ? useCaseScenario : null,
            angle_offset: calibratedDs.alpha0,
          },
        });
        setApplyResult(data);
        const actualIntensity = data.actual_intensity;
        const attDb = actualIntensity > 0 ? 10 * Math.log10(actualIntensity) : -75;

        if (isSolverAlt) {
          setTargetMetricValue(Number((actualIntensity * 100).toFixed(4)));
        } else {
          setTargetMetricValue(Number(attDb.toFixed(2)));
        }
        setTargetOutputAzimuth(a2);
      } catch (err: any) {
        setError(err.message);
      }
    },
    [
      calibratedDs,
      isSolverAlt,
      dashboardMetrics,
      effectiveEmitterAngle,
      effectiveDetectorAngle,
      freqTarget,
      useCaseScenario,
      activeInterfaceMode,
    ]
  );

  const angularChartData = useMemo(() => {
    if (!calibratedDs) return [];

    const expMap = new Map<number, number[]>();
    const angles = calibratedDs.angles || [];
    const transmissions = calibratedDs.transmissions || [];

    angles.forEach((ang, i) => {
      const absAng = Math.round(Math.abs(ang) * 10) / 10;
      if (!expMap.has(absAng)) expMap.set(absAng, []);
      if (transmissions[i] !== undefined) {
        expMap.get(absAng)!.push(transmissions[i]);
      }
    });

    const isPct = dashboardDimension === 'percent';

    const theoretical = [];
    for (let a = 0; a <= 90; a += 1) {
      const radPos = ((a - calibratedDs.alpha0) * Math.PI) / 180;
      const radNeg = ((-a - calibratedDs.alpha0) * Math.PI) / 180;

      const tPos =
        calibratedDs.tp * Math.pow(Math.cos(radPos), 4) +
        calibratedDs.ts * Math.pow(Math.sin(radPos), 4);
      const tNeg =
        calibratedDs.tp * Math.pow(Math.cos(radNeg), 4) +
        calibratedDs.ts * Math.pow(Math.sin(radNeg), 4);

      const tAvg = (tPos + tNeg) / 2;

      theoretical.push({
        angle: a,
        theory: isPct ? tAvg * 100 : 10 * Math.log10(Math.max(tAvg, 1e-12)),
      });
    }

    const merged = theoretical.map((t) => {
      const expVals = expMap.get(Math.round(t.angle * 10) / 10);
      let expVal: number | null = null;
      if (expVals && expVals.length > 0) {
        const avgExp = expVals.reduce((a, b) => a + b, 0) / expVals.length;
        expVal = isPct ? avgExp * 100 : 10 * Math.log10(Math.max(avgExp, 1e-12));
      }
      return {
        ...t,
        exp: expVal,
        noise: isPct
          ? calibratedDs.dynamic_range
            ? Math.pow(10, -Math.abs(calibratedDs.dynamic_range) / 10) * 100
            : 0
          : calibratedDs.dynamic_range
            ? -Math.abs(calibratedDs.dynamic_range)
            : null,
      };
    });

    return merged;
  }, [calibratedDs, dashboardDimension]);

  const noiseLevel = useMemo(() => {
    if (!calibratedDs || !calibratedDs.dynamic_range) return null;
    const dr = Math.abs(calibratedDs.dynamic_range);
    return dashboardDimension === 'percent' ? Math.pow(10, -dr / 10) * 100 : -dr;
  }, [calibratedDs, dashboardDimension]);

  const spectralChartData = useMemo(() => {
    if (!calibratedDs || !calibratedDs.freqs) return [];

    return calibratedDs.freqs.map((f, idx) => {
      const tp_f = calibratedDs.spectra['0']
        ? Math.pow(10, calibratedDs.spectra['0'][idx] / 10)
        : calibratedDs.tp;
      const ts_f = calibratedDs.spectra['90']
        ? Math.pow(10, calibratedDs.spectra['90'][idx] / 10)
        : calibratedDs.ts;

      const rad1 = ((alpha1 - effectiveEmitterAngle) * Math.PI) / 180;
      const rad2 = ((alpha2 - alpha1) * Math.PI) / 180;
      const radDet = ((effectiveDetectorAngle - alpha2) * Math.PI) / 180;

      const t_val =
        tp_f *
          Math.pow(Math.cos(rad1), 2) *
          Math.pow(Math.cos(rad2), 2) *
          Math.pow(Math.cos(radDet), 2) +
        ts_f;

      return {
        freq: f,
        transmission:
          dashboardDimension === 'percent' ? t_val * 100 : 10 * Math.log10(Math.max(t_val, 1e-12)),
      };
    });
  }, [
    calibratedDs,
    alpha1,
    alpha2,
    effectiveEmitterAngle,
    effectiveDetectorAngle,
    dashboardDimension,
  ]);

  const currentTransVal = useMemo(() => {
    return isSolverAlt ? targetMetricValue : Math.pow(10, targetMetricValue / 10) * 100;
  }, [targetMetricValue, isSolverAlt]);

  return (
    <div className="flex flex-col min-h-screen lg:h-screen lg:max-h-screen bg-dusty-900 dark:bg-midnight-900 transition-colors duration-300 lg:pl-16 pb-24 lg:pb-0 overflow-x-hidden lg:overflow-hidden">
      <AppNavigation />
      <Header
        onOpenSettings={() => setShowSettings(true)}
        isApp={true}
        theme={theme}
        toggleTheme={toggleTheme}
        changeLanguage={changeLanguage}
      />

      <main className="flex-1 flex flex-col lg:flex-row p-3 md:p-6 lg:pb-8 gap-4 md:gap-6 max-w-[1536px] w-full mx-auto min-h-[calc(100vh-73px)] lg:h-[calc(100vh-93px)] lg:max-h-[calc(100vh-93px)] lg:min-h-0 transition-colors duration-300">
        {/* Mobile Tab Switcher */}
        <div className="flex lg:hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 p-1 rounded-xl shadow-sm mb-2 shrink-0">
          <button
            onClick={() => setActiveTab('inputs')}
            className={`flex-1 py-2 px-1 text-[11px] font-bold rounded-lg transition-all uppercase tracking-wider ${activeTab === 'inputs' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {currentLang === 'ru' ? 'Инпут' : 'Input'}
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`flex-1 py-2 px-1 text-[11px] font-bold rounded-lg transition-all uppercase tracking-wider ${activeTab === 'analysis' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {currentLang === 'ru' ? 'Анализ' : 'Analysis'}
          </button>
          <button
            onClick={() => setActiveTab('direct')}
            className={`flex-1 py-2 px-1 text-[11px] font-bold rounded-lg transition-all uppercase tracking-wider ${activeTab === 'direct' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {currentLang === 'ru' ? 'Прямая задача' : 'Direct Task'}
          </button>
          <button
            onClick={() => setActiveTab('passport')}
            className={`flex-1 py-2 px-1 text-[11px] font-bold rounded-lg transition-all uppercase tracking-wider ${activeTab === 'passport' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            {currentLang === 'ru' ? 'Паспорт изделия' : 'Passport'}
          </button>
        </div>

        {/* Left column - Settings / Input Panel */}
        <div
          className={clsx(
            'w-full lg:w-80 xl:w-96 flex-shrink-0 transition-all',
            'lg:h-full lg:overflow-y-auto lg:pr-2 styled-scrollbar',
            activeTab !== 'inputs' && 'hidden lg:block'
          )}
        >
          <AttenuatorInputPanel
            freqTarget={freqTarget}
            setFreqTarget={setFreqTarget}
            freqBandwidth={freqBandwidth}
            setFreqBandwidth={setFreqBandwidth}
            inputPolMode={inputPolMode}
            setInputPolMode={setInputPolMode}
            unpolIntensity={unpolIntensity}
            setUnpolIntensity={setUnpolIntensity}
            stokes={stokes}
            setStokes={setStokes}
            fullyPol={fullyPol}
            setFullyPol={setFullyPol}
            parPolSubMode={parPolSubMode}
            setParPolSubMode={setParPolSubMode}
            targetMetricValue={targetMetricValue}
            setTargetMetricValue={setTargetMetricValue}
            referenceMode={referenceMode}
            setReferenceMode={setReferenceMode}
            detectorType={detectorType}
            setDetectorType={setDetectorType}
            targetOutputAzimuth={targetOutputAzimuth}
            setTargetOutputAzimuth={setTargetOutputAzimuth}
            alpha1={alpha1}
            setAlpha1={setAlpha1}
            alpha2={alpha2}
            setAlpha2={setAlpha2}
            isFreqAlt={isFreqAlt}
            setIsFreqAlt={setIsFreqAlt}
            isIntensityAlt={isIntensityAlt}
            setIsIntensityAlt={setIsIntensityAlt}
            isSolverAlt={isSolverAlt}
            setIsSolverAlt={setIsSolverAlt}
            isManualAlt={isManualAlt}
            setIsManualAlt={setIsManualAlt}
            isEllipticityAlt={isEllipticityAlt}
            setIsEllipticityAlt={setIsEllipticityAlt}
            isAzimuthAlt={isAzimuthAlt}
            setIsAzimuthAlt={setIsAzimuthAlt}
            onCalculateOptimizer={handleApplyOptimizer}
            onCalculateDirect={handleApplyDirect}
            disabledOptimizer={!calibratedDs}
            angleTolerance={angleTolerance}
            setAngleTolerance={setAngleTolerance}
            intensityNoise={intensityNoise}
            setIntensityNoise={setIntensityNoise}
            activeInterfaceMode={activeInterfaceMode}
            setActiveInterfaceMode={setActiveInterfaceMode}
            useCaseScenario={useCaseScenario}
            setUseCaseScenario={setUseCaseScenario}
            attenuationDisplayMode={attenuationDisplayMode}
            setAttenuationDisplayMode={setAttenuationDisplayMode}
            pcaConfigMode={pcaConfigMode}
            setPcaConfigMode={setPcaConfigMode}
            customEmitterAngle={customEmitterAngle}
            setCustomEmitterAngle={setCustomEmitterAngle}
            customDetectorAngle={customDetectorAngle}
            setCustomDetectorAngle={setCustomDetectorAngle}
            recalculateFromTarget={recalculateFromTarget}
            recalculateFromManual={recalculateFromManual}
          />
        </div>

        {/* Right column - Content */}
        <div
          className={clsx(
            'flex-1 flex flex-col gap-4 md:gap-6 min-w-0 min-h-0 container-query',
            'lg:h-full lg:overflow-y-auto lg:pr-2 styled-scrollbar',
            activeTab === 'inputs' && 'hidden lg:flex'
          )}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="hidden lg:block">
              <AppTabs
                tabs={[
                  {
                    id: 'analysis',
                    label: currentLang === 'ru' ? 'Анализ' : 'Analysis',
                    icon: <LayoutDashboard className="w-4 h-4" />,
                  },
                  {
                    id: 'direct',
                    label: currentLang === 'ru' ? 'Прямая задача' : 'Direct Task',
                    icon: <Zap className="w-4 h-4" />,
                  },
                  {
                    id: 'passport',
                    label: currentLang === 'ru' ? 'Паспорт изделия' : 'Product Passport',
                    icon: <FileText className="w-4 h-4" />,
                  },
                ]}
                activeTab={activeTab === 'inputs' ? 'analysis' : activeTab}
                onChange={(v) => setActiveTab(v as any)}
              />
            </div>
            {activeTab === 'passport' && (
              <button className="flex items-center justify-center gap-2 px-4 py-2 bg-teal hover:bg-teal-600 text-white rounded-lg text-sm font-bold transition-all shadow-sm w-full lg:w-auto">
                <Download className="w-4 h-4" />
                {currentLang === 'ru' ? 'СКАЧАТЬ PDF' : 'DOWNLOAD PDF'}
              </button>
            )}
          </div>
          {error && (
            <div className="bg-red-500/10 text-red-500 dark:text-red-400 p-4 rounded-xl border border-red-500/20 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Loading Skeleton */}
          {(activeTab === 'analysis' || activeTab === 'inputs') && loadingCal && !calibratedDs && (
            <div className="flex flex-col items-center justify-center p-16 bg-dusty-800 dark:bg-midnight-800 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm gap-4 animate-pulse">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-teal"></div>
              <p className="text-sm font-medium text-dusty-400 dark:text-midnight-400">
                {t('status_calibrating') || 'Calibrating THz instrument model & TDS spectra...'}
              </p>
            </div>
          )}

          {/* DASHBOARD TAB */}
          {(activeTab === 'analysis' || activeTab === 'inputs') &&
            calibratedDs &&
            activeInterfaceMode === 'v1' && (
              <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
                  {/* 1. OUTPUT CHARACTERISTICS */}
                  <div className="flex flex-col gap-4 xl:col-span-1 h-full order-1">
                    <div className="bg-teal/5 dark:bg-teal/10 p-5 rounded-xl border border-teal/20 shadow-sm flex flex-col gap-4 h-full">
                      <div className="flex justify-between items-center pb-2 border-b border-teal/10">
                        <h3 className="text-[10px] font-bold text-teal uppercase tracking-widest flex items-center gap-2">
                          <Activity className="w-3 h-3" />
                          Output Beam State
                        </h3>
                        <div className="flex bg-teal/10 rounded-lg p-0.5 border border-teal/20 text-[9px] font-mono shrink-0">
                          <button
                            onClick={() => setDashboardDimension('percent')}
                            className={clsx(
                              'px-2.5 py-1 rounded-md transition-all font-bold',
                              dashboardDimension === 'percent'
                                ? 'bg-teal text-white shadow'
                                : 'text-teal/60 hover:text-teal'
                            )}
                          >
                            %
                          </button>
                          <button
                            onClick={() => setDashboardDimension('db')}
                            className={clsx(
                              'px-2.5 py-1 rounded-md transition-all font-bold',
                              dashboardDimension === 'db'
                                ? 'bg-teal text-white shadow'
                                : 'text-teal/60 hover:text-teal'
                            )}
                          >
                            dB
                          </button>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="flex flex-col border-b border-teal/10 pb-2">
                          <div className="flex justify-between items-end">
                            <span className="text-[9px] text-teal/70 uppercase">
                              {dashboardDimension === 'percent'
                                ? 'Transmission (Power)'
                                : 'Attenuation (dB)'}
                            </span>
                            <span className="text-[9px] text-teal/40 font-mono uppercase bg-teal/5 px-2 py-0.5 rounded border border-teal/10">
                              ± live uncertainty
                            </span>
                          </div>

                          {dashboardDimension === 'percent' ? (
                            <div className="flex flex-col mt-1">
                              <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-mono font-bold text-teal">
                                  {((displayIntensity ?? 0) * 100).toFixed(2)} %
                                </span>
                                <span className="text-xs font-mono font-bold text-teal/80">
                                  ± {((displayUncertainty?.totalError ?? 0) * 100).toFixed(2)} %
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-teal/60 mt-0.5">
                                Interval: [
                                {((displayUncertainty?.minIntensity ?? 0) * 100).toFixed(2)}% —{' '}
                                {((displayUncertainty?.maxIntensity ?? 0) * 100).toFixed(2)}%]
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col mt-1">
                              <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-mono font-bold text-teal">
                                  {displayUncertainty
                                    ? displayUncertainty.dbValue.toFixed(2)
                                    : '-0.0'}{' '}
                                  dB
                                </span>
                                <span className="text-xs font-mono font-bold text-teal/80">
                                  ±{' '}
                                  {displayUncertainty
                                    ? displayUncertainty.dbError.toFixed(2)
                                    : '0.0'}{' '}
                                  dB
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-teal/60 mt-0.5">
                                Interval: [
                                {displayUncertainty
                                  ? (
                                      displayUncertainty.dbValue - displayUncertainty.dbError
                                    ).toFixed(2)
                                  : '-0.0'}{' '}
                                dB —{' '}
                                {displayUncertainty
                                  ? (
                                      displayUncertainty.dbValue + displayUncertainty.dbError
                                    ).toFixed(2)
                                  : '-0.0'}{' '}
                                dB]
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col border-b border-teal/10 pb-2">
                          <span className="text-[9px] text-teal/70 uppercase">
                            {attenuationDisplayMode === 'relative'
                              ? 'Output Intensity (Relative)'
                              : 'Output Intensity (Normalized)'}
                          </span>
                          <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-xl font-mono font-bold text-teal">
                              {(displayIntensity ?? 0).toFixed(5)}
                            </span>
                            <span className="text-xs font-mono text-teal/80">
                              ± {(displayUncertainty?.totalError ?? 0).toFixed(5)}
                            </span>
                          </div>
                          <div className="text-[9px] font-mono text-teal/60 mt-0.5">
                            Bounds: [{(displayUncertainty?.minIntensity ?? 0).toFixed(5)} —{' '}
                            {(displayUncertainty?.maxIntensity ?? 0).toFixed(5)}]
                          </div>
                        </div>

                        <div className="flex flex-col">
                          <span className="text-[9px] text-teal/70 uppercase mb-1">
                            Output Azimuth
                          </span>
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full border-2 border-teal/30 relative overflow-hidden flex items-center justify-center">
                              <motion.div
                                className="absolute w-full h-[1px] bg-teal"
                                animate={{ rotate: -(alpha2 || 0) }}
                                transition={{ type: 'spring', stiffness: 100 }}
                              />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-2xl font-mono font-bold text-teal">
                                {(alpha2 || 0).toFixed(1)}°
                              </span>
                              <span className="text-[9px] font-mono text-teal/50">
                                locked to target ± {angleTolerance}°
                              </span>
                            </div>
                          </div>
                        </div>

                        {liveUncertainty && liveUncertainty.errorPercent > 10 && (
                          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-lg text-[10px] space-y-0.5 leading-snug">
                            <span className="font-bold uppercase tracking-wider block">
                              High Sensitivity Alert:
                            </span>
                            <p>
                              At current parameters, rotation mechanical error (±{angleTolerance}°)
                              generates a substantial (±{liveUncertainty.errorPercent.toFixed(1)}%)
                              relative output variation.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 2. MALUS LAW PERFORMANCE */}
                  <div className="xl:col-span-2 bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex flex-col min-h-[460px] order-2">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                      <div className="flex flex-col gap-1">
                        <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100 italic">
                          Malus Law Performance
                        </h2>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-teal font-mono font-bold uppercase tracking-tighter bg-teal/10 px-2 py-0.5 rounded border border-teal/20">
                            {dashboardDimension === 'percent'
                              ? 'Transmission (%)'
                              : 'Attenuation (dB)'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:self-center">
                        <div className="flex items-center gap-2 px-3 py-1 bg-dusty-700/50 rounded-full text-[10px] font-mono text-dusty-400 border border-dusty-600/50">
                          INPUT α₁: {alpha1.toFixed(1)}°
                        </div>

                        {/* Autoscale toggle */}
                        <button
                          onClick={() => setAutoScale(!autoScale)}
                          className={clsx(
                            'px-2.5 py-1 rounded-md text-[10px] font-mono border transition-all duration-200 flex items-center gap-1 uppercase tracking-wider font-bold',
                            autoScale
                              ? 'bg-teal/20 border-teal text-teal shadow-sm shadow-teal/10'
                              : 'bg-dusty-700 hover:bg-dusty-600 border-dusty-600/50 text-dusty-400 hover:text-dusty-200'
                          )}
                          title="Toggle Y-Axis Autoscale"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Autoscale: {autoScale ? 'ON' : 'OFF'}</span>
                        </button>

                        {/* Noise floor toggle */}
                        <button
                          onClick={() => setShowNoise(!showNoise)}
                          className={clsx(
                            'px-2.5 py-1 rounded-md text-[10px] font-mono border transition-all duration-200 flex items-center gap-1 uppercase tracking-wider font-bold',
                            showNoise
                              ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow-sm shadow-rose-500/10'
                              : 'bg-dusty-700 hover:bg-dusty-600 border-dusty-600/50 text-dusty-400 hover:text-dusty-200'
                          )}
                          title="Toggle Noise Floor / Dynamic Range Limit Line"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Noise: {showNoise ? 'SHOW' : 'HIDE'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="relative w-full h-[350px] text-xs">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={angularChartData}
                          margin={{ top: 15, right: 15, left: 0, bottom: 15 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#475569"
                            className="opacity-20"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="angle"
                            type="number"
                            domain={[0, 90]}
                            ticks={[0, 15, 30, 45, 60, 75, 90]}
                            stroke="#64748b"
                            tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                          />
                          <YAxis
                            domain={
                              autoScale
                                ? ['auto', 'auto']
                                : dashboardDimension === 'percent'
                                  ? [0, 100]
                                  : [-60, 0]
                            }
                            stroke="#64748b"
                            tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'monospace' }}
                            tickFormatter={(val) => Number(val).toFixed(1)}
                            unit={dashboardDimension === 'percent' ? '%' : ' dB'}
                          />
                          <RechartsTooltip
                            cursor={{ stroke: '#2dd4bf', strokeWidth: 1, strokeDasharray: '4 4' }}
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              borderColor: '#334155',
                              borderRadius: '12px',
                              padding: '12px',
                              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
                            }}
                            labelFormatter={(label) => `Rotator Angle: ${label}°`}
                            formatter={(value: any) => [
                              `${Number(value).toFixed(2)}${dashboardDimension === 'percent' ? '%' : ' dB'}`,
                              'Power Ratio',
                            ]}
                          />

                          {/* Pointer to current alpha1 angle */}
                          <ReferenceLine
                            x={Math.abs(alpha1) % 90}
                            stroke="#06b6d4"
                            strokeWidth={2}
                            strokeDasharray="3 3"
                            label={{
                              value: `Rotator 1: ${alpha1.toFixed(1)}°`,
                              position: 'top',
                              fill: '#2dd4bf',
                              fontSize: 10,
                              fontWeight: 'bold',
                              fontFamily: 'monospace',
                            }}
                          />

                          {/* Horizontal threshold line for current Noise Floor */}
                          {showNoise && noiseLevel !== null && (
                            <ReferenceLine
                              y={noiseLevel}
                              stroke="#f43f5e"
                              strokeDasharray="4 4"
                              strokeWidth={1.5}
                              label={{
                                value: `NOISE FLOOR (${noiseLevel.toFixed(1)}${dashboardDimension === 'percent' ? '%' : ' dB'})`,
                                fill: '#f43f5e',
                                fontSize: 9,
                                fontFamily: 'monospace',
                                position: 'insideBottomLeft',
                              }}
                            />
                          )}

                          <Line
                            type="monotone"
                            dataKey="theory"
                            stroke="#2dd4bf"
                            strokeWidth={2.5}
                            dot={false}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="exp"
                            stroke="#ef4444"
                            strokeWidth={0}
                            dot={{ r: 4, fill: '#ef4444', stroke: '#ef4444', strokeWidth: 1 }}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* 3. DEVICE IDENTIFICATION */}
                  <div className="xl:col-span-1 bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700/50 dark:border-midnight-600/50 shadow-sm flex flex-col h-full order-3">
                    <h3 className="text-[10px] font-bold text-dusty-400 uppercase tracking-widest mb-4 flex items-center gap-2 pb-2 border-b border-dusty-700/50">
                      <Settings size={3} />
                      {t('att_device_id') || 'Device Identification'}
                    </h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center group">
                        <span className="text-[11px] text-dusty-500 uppercase">
                          {t('att_model_series') || 'Model Series'}
                        </span>
                        <span className="text-sm font-bold text-dusty-200">{hwSpec.model}</span>
                      </div>
                      <div className="flex justify-between items-center group">
                        <span className="text-[11px] text-dusty-500 uppercase">
                          {t('att_serial_number') || 'Serial Number'}
                        </span>
                        <span className="text-sm font-mono font-bold text-teal">
                          {hwSpec.serial_number}
                        </span>
                      </div>
                      <div className="flex justify-between items-center group">
                        <span className="text-[11px] text-dusty-500 uppercase">
                          {t('att_clear_aperture') || 'Clear Aperture'}
                        </span>
                        <span className="text-sm font-bold text-dusty-200">
                          {hwSpec.clear_aperture}
                        </span>
                      </div>
                      <div className="mt-4 pt-4 border-t border-dusty-700/50">
                        <div className="flex items-center gap-2 text-[10px] text-dusty-500 italic">
                          <ShieldCheck className="w-3 h-3 text-teal" />
                          <span>
                            {t('att_calib_dataset') || 'Calibration dataset'}:{' '}
                            {licenseKey.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. SYSTEM PERFORMANCE METRICS */}
                  <div className="xl:col-span-2 bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex flex-col order-4">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-[10px] font-bold text-teal uppercase tracking-widest flex items-center gap-2">
                          <Zap className="w-3 h-3" />
                          {t('att_specifications') || 'System Performance Specifications'}
                        </h3>
                        <p className="text-[11px] text-dusty-500">
                          {t('att_spec_desc') ||
                            'Real-time instrument capabilities based on current setup'}
                        </p>
                      </div>
                      <div className="flex bg-dusty-700/50 rounded-lg p-0.5 border border-dusty-600/50 text-[9px] font-mono">
                        <button
                          onClick={() => setDashboardDimension('percent')}
                          className={clsx(
                            'px-2 py-1 rounded-md transition-all',
                            dashboardDimension === 'percent'
                              ? 'bg-teal text-white shadow'
                              : 'text-dusty-400'
                          )}
                        >
                          %
                        </button>
                        <button
                          onClick={() => setDashboardDimension('db')}
                          className={clsx(
                            'px-2 py-1 rounded-md transition-all',
                            dashboardDimension === 'db'
                              ? 'bg-teal text-white shadow'
                              : 'text-dusty-400'
                          )}
                        >
                          dB
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <AppStatCard
                        title={t('att_max_trans') || 'Max Trans.'}
                        value={
                          dashboardDimension === 'percent'
                            ? (dashboardMetrics.tp * 100).toFixed(2)
                            : (10 * Math.log10(Math.max(dashboardMetrics.tp, 1e-12))).toFixed(2)
                        }
                        unit={dashboardDimension === 'percent' ? '%' : 'dB'}
                        description={`At ${freqTarget.toFixed(2)} THz`}
                        className="bg-dusty-900 dark:bg-midnight-900/50 border-dusty-700 dark:border-midnight-700/50"
                        valueClassName="text-teal"
                      />
                      <AppStatCard
                        title={t('att_extinction') || 'Extinction Ratio'}
                        value={dashboardMetrics.er.toExponential(1)}
                        description={t('att_extinction_desc') || 'Polarization contrast'}
                        className="bg-dusty-900 dark:bg-midnight-900/50 border-dusty-700 dark:border-midnight-700/50"
                        valueClassName="text-teal"
                      />
                      <AppStatCard
                        title={t('att_min_trans') || 'Min Trans.'}
                        value={
                          dashboardDimension === 'percent'
                            ? (dashboardMetrics.ts * 100).toExponential(2)
                            : (10 * Math.log10(Math.max(dashboardMetrics.ts, 1e-12))).toFixed(1)
                        }
                        unit={dashboardDimension === 'percent' ? '%' : 'dB'}
                        description={t('att_min_trans_desc') || 'Crossed state leak'}
                        className="bg-dusty-900 dark:bg-midnight-900/50 border-dusty-700 dark:border-midnight-700/50"
                        valueClassName="text-teal"
                      />
                      <AppStatCard
                        title={t('att_dyn_range') || 'Dyn. Range'}
                        value={dashboardMetrics.dr.toFixed(1)}
                        unit="dB"
                        description={t('att_dyn_range_desc') || 'Effective range'}
                        className="bg-dusty-900 dark:bg-midnight-900/50 border-dusty-700 dark:border-midnight-700/50"
                        valueClassName="text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

          {/* NEW DASHBOARD TAB V2 */}
          {(activeTab === 'analysis' || activeTab === 'inputs') &&
            calibratedDs &&
            activeInterfaceMode === 'v2' && (
              <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
                  {/* 1. CALIBRATED STATUS & OUTPUT SUMMARY */}
                  <div className="flex flex-col gap-4 xl:col-span-1">
                    <div className="bg-teal/5 dark:bg-teal/10 p-5 rounded-xl border border-teal/20 shadow-sm flex flex-col gap-4 h-full">
                      <div className="pb-2 border-b border-teal/10">
                        <h3 className="text-[10px] font-bold text-teal uppercase tracking-widest flex items-center gap-2">
                          <Activity className="w-3 h-3" />
                          {t('att_calibrated_status', { freq: freqTarget.toFixed(2) }) ||
                            `Calibrated Status (f = ${freqTarget.toFixed(2)} THz)`}
                        </h3>
                      </div>

                      <div className="space-y-4">
                        <div className="flex justify-between items-center py-1.5 border-b border-dusty-700/35">
                          <span className="text-[11px] text-dusty-400 uppercase">
                            {t('att_max_trans_tp') || 'Max Trans. (Tp)'}
                          </span>
                          <span className="text-sm font-mono font-bold text-teal">
                            {(dashboardMetrics.tp * 100).toFixed(2)}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-dusty-700/35">
                          <span className="text-[11px] text-dusty-400 uppercase">
                            {t('att_min_trans_ts') || 'Min Trans. (Ts)'}
                          </span>
                          <span className="text-sm font-mono font-bold text-rose-400">
                            {(dashboardMetrics.ts * 100).toExponential(2)}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-dusty-700/35">
                          <span className="text-[11px] text-dusty-400 uppercase">
                            {t('att_angular_offset') || 'Angular Offset (α₀)'}
                          </span>
                          <span className="text-sm font-mono font-bold text-amber-400">
                            {calibratedDs.alpha0.toFixed(2)}°
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-1.5">
                          <span className="text-[11px] text-dusty-400 uppercase">
                            {t('att_extinction') || 'Extinction Ratio'}
                          </span>
                          <span className="text-sm font-mono font-bold text-white">
                            {dashboardMetrics.er.toExponential(1)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-auto pt-4 border-t border-teal/10">
                        <div className="flex flex-col gap-1 bg-teal/5 p-3 rounded-lg border border-teal/15">
                          <span className="text-[9px] text-teal/70 uppercase">
                            {t('att_calculated_output_attenuation') ||
                              'Calculated Output Attenuation'}
                          </span>
                          <span className="text-2xl font-mono font-bold text-teal">
                            {displayUncertainty ? displayUncertainty.dbValue.toFixed(2) : '-0.0'} dB
                          </span>
                          <span className="text-[9px] text-teal/50">
                            {t('att_transmission_label') || 'Transmission'}:{' '}
                            {(displayIntensity * 100).toFixed(3)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. SPECTRAL TRANSMISSION */}
                  <div className="xl:col-span-2 bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex flex-col min-h-[300px]">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-bold text-dusty-100 dark:text-midnight-100">
                        {t('att_spectral_transmission') ||
                          'Spectral Transmission / Transfer Function (0.2–3.0 THz)'}
                      </h3>
                      <span className="text-[9px] font-mono px-2 py-0.5 bg-teal/10 text-teal rounded border border-teal/20">
                        {t('att_integration_band') || 'Integration Band'}:{' '}
                        {(freqTarget - freqBandwidth / 2).toFixed(2)} –{' '}
                        {(freqTarget + freqBandwidth / 2).toFixed(2)} THz
                      </span>
                    </div>
                    <div className="relative w-full h-[220px] text-xs">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={spectralChartData}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#475569"
                            className="opacity-20"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="freq"
                            type="number"
                            domain={[0.2, 3.0]}
                            ticks={[0.2, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0]}
                            tickFormatter={(val) => `${Number(val).toFixed(1)}`}
                            unit=" THz"
                            stroke="#64748b"
                            tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }}
                          />
                          <YAxis
                            stroke="#64748b"
                            tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }}
                            unit="%"
                          />
                          <RechartsTooltip
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              borderColor: '#334155',
                              borderRadius: '8px',
                            }}
                            labelFormatter={(label) => `Freq: ${Number(label).toFixed(3)} THz`}
                          />
                          <ReferenceArea
                            x1={Math.max(0.2, freqTarget - freqBandwidth / 2)}
                            x2={Math.min(3.0, freqTarget + freqBandwidth / 2)}
                            fill="#2dd4bf"
                            fillOpacity={0.15}
                            stroke="#2dd4bf"
                            strokeOpacity={0.3}
                          />
                          <Line
                            type="monotone"
                            dataKey="transmission"
                            stroke="#2dd4bf"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* 3. INTEGRATED TRANSMISSION VS WGP1 ANGLE */}
                <div className="bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex flex-col min-h-[380px]">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold text-dusty-100 dark:text-midnight-100">
                      {t('att_integrated_transmission_vs_angle') ||
                        'Integrated Transmission vs WGP1 Angle'}
                    </h3>
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-500/20">
                      {t('att_current_point', {
                        angle: alpha1.toFixed(1),
                        trans: currentTransVal.toFixed(3),
                      }) ||
                        `Current Point: WGP1 = ${alpha1.toFixed(1)}° | Trans = ${currentTransVal.toFixed(3)}%`}
                    </span>
                  </div>
                  <div className="relative w-full h-[280px] text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={angularChartData}
                        margin={{ top: 10, right: 15, left: -20, bottom: 5 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#475569"
                          className="opacity-20"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="angle"
                          type="number"
                          domain={[0, 90]}
                          ticks={[0, 15, 30, 45, 60, 75, 90]}
                          tickFormatter={(val) => `${val}°`}
                          stroke="#64748b"
                          tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }}
                        />
                        <YAxis
                          stroke="#64748b"
                          tick={{ fontSize: 9, fill: '#94a3b8', fontFamily: 'monospace' }}
                          unit="%"
                        />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '8px',
                          }}
                          labelFormatter={(label) => `WGP1 Angle: ${label}°`}
                        />
                        <ReferenceLine
                          x={Math.abs(alpha1) % 90}
                          stroke="#2dd4bf"
                          strokeWidth={1.5}
                          strokeDasharray="3 3"
                        />
                        <ReferenceLine
                          y={currentTransVal}
                          stroke="#eab308"
                          strokeWidth={1.5}
                          strokeDasharray="3 3"
                        />
                        <Line
                          type="monotone"
                          dataKey="theory"
                          stroke="#eab308"
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

          {/* DIRECT TASK TAB */}
          {activeTab === 'direct' && (
            <AttenuatorDirectTaskPanel
              calibratedDs={calibratedDs}
              alpha1={alpha1}
              setAlpha1={setAlpha1}
              alpha2={alpha2}
              setAlpha2={setAlpha2}
              detectorType={detectorType}
              setDetectorType={setDetectorType}
              targetOutputAzimuth={targetOutputAzimuth}
              setTargetOutputAzimuth={setTargetOutputAzimuth}
              angleTolerance={angleTolerance}
              intensityNoise={intensityNoise}
              getStokesInput={getStokesInput}
              isManualAlt={isManualAlt}
              setIsManualAlt={setIsManualAlt}
              isAzimuthAlt={isAzimuthAlt}
              setIsAzimuthAlt={setIsAzimuthAlt}
            />
          )}

          {/* PASSPORT TAB */}
          {activeTab === 'passport' && (
            <div className="flex flex-col gap-6 mb-8">
              <AttenuatorPassportPanel
                calibratedDs={calibratedDs}
                loadingCal={loadingCal}
                freqTarget={freqTarget}
                freqBandwidth={freqBandwidth}
                isFreqAlt={isFreqAlt}
                licenseKey={licenseKey}
              />
            </div>
          )}
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <AttenuatorSettingsPanel
          noiseMethod={noiseMethod}
          licenseKey={licenseKey}
          onChange={(updates) => {
            if (updates.noiseMethod !== undefined) setNoiseMethod(updates.noiseMethod);
            if (updates.licenseKey !== undefined) {
              const trimmed = updates.licenseKey.trim();
              setLicenseKey(trimmed || 'demo');
              localStorage.setItem('tydex_license_key', trimmed || 'demo');

              // update state cache
              const appState = localStorage.getItem('appState_v1') || '{}';
              try {
                const parsed = JSON.parse(appState);
                parsed.licenseKey = trimmed || 'demo';
                parsed.proModeEnabled = trimmed !== 'demo' && trimmed !== '';
                localStorage.setItem('appState_v1', JSON.stringify(parsed));
              } catch (e) {
                console.warn('Failed syncing app state cache', e);
              }
            }
          }}
          onClose={() => setShowSettings(false)}
          theme={theme}
          toggleTheme={toggleTheme}
          changeLanguage={changeLanguage}
        />
      )}
    </div>
  );
}
