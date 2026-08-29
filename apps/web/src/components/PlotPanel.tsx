import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import {
  LayoutGrid,
  Columns,
  Info,
  FoldVertical,
  Maximize,
  ArrowLeftRight,
  HelpCircle,
  Activity,
} from 'lucide-react';
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Area,
  ComposedChart,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { AppState, CalculationResult } from '../types';
import { Tooltip as UITooltip } from './Tooltip';
import { apiRequest } from '../lib/api';
import { ReachabilityResponseModel } from '../models/ApiResponse';

const PoincareSphere = React.lazy(() =>
  import('./PoincareSphere').then((m) => ({ default: m.PoincareSphere }))
);
const PolarizationPlane = React.lazy(() =>
  import('./PolarizationPlane').then((m) => ({ default: m.PolarizationPlane }))
);
const PolarizationEllipses = React.lazy(() =>
  import('./PolarizationEllipses').then((m) => ({ default: m.PolarizationEllipses }))
);

interface PlotPanelProps {
  state: AppState;
  result: CalculationResult | null;
  resetZoomTrigger?: number;
}

const CustomTooltip = ({ active, payload, label, state, showUncertainty }: any) => {
  const { t } = useTranslation();
  if (active && payload && payload.length) {
    const isThz = state.displayUnit === 'thz';
    const altValue = 299.792458 / label;
    return (
      <div className="bg-dusty-900/95 dark:bg-midnight-800/95 backdrop-blur-sm p-2 border border-dusty-600 dark:border-midnight-600 shadow-xl rounded text-xs font-mono z-50">
        <p className="font-bold text-dusty-100 dark:text-midnight-100 mb-1">
          {label.toFixed(isThz ? 3 : 2)} {isThz ? 'THz' : 'µm'}
          <span className="text-dusty-400 dark:text-midnight-400 font-normal ml-2">
            ({altValue.toFixed(isThz ? 1 : 2)} {isThz ? 'µm' : 'THz'})
          </span>
        </p>
        {payload
          .filter(
            (entry: any) =>
              !entry.dataKey ||
              (!entry.dataKey.endsWith('_max') &&
                !entry.dataKey.endsWith('_min') &&
                !entry.dataKey.endsWith('_range'))
          )
          .map((entry: any, index: number) => {
            const key = entry.dataKey;
            const val = entry.value;
            const d = entry.payload;

            const hasUncertainty = d[`${key}_min`] !== undefined && d[`${key}_max`] !== undefined;

            return (
              <div key={index} className="flex flex-col mb-1 last:mb-0">
                <p style={{ color: entry.color }} className="flex justify-between gap-4">
                  <span>{entry.name}:</span>
                  <span>
                    {typeof val === 'number'
                      ? val.toFixed(4)
                      : val !== null && val !== undefined
                        ? String(val)
                        : ''}
                  </span>
                </p>
                {hasUncertainty && showUncertainty && (
                  <p className="flex justify-between gap-4 text-[10px] text-dusty-400 dark:text-midnight-400 ml-2">
                    <span>{t('tooltip_err_range') || '±Err (95%):'}</span>
                    <span>
                      [{d[`${key}_min`].toFixed(3)}, {d[`${key}_max`].toFixed(3)}]
                    </span>
                  </p>
                )}
              </div>
            );
          })}
      </div>
    );
  }
  return null;
};

const PlotHeader = ({
  title,
  range,
  rightElement,
}: {
  title: string;
  range?: string;
  rightElement?: React.ReactNode;
}) => (
  <div className="flex justify-between items-center px-0.5 mb-0.5 min-h-[20px]">
    <span className="text-dusty-100 dark:text-midnight-100 font-bold text-[10px] uppercase tracking-tight">
      {title}
    </span>
    {rightElement ? (
      rightElement
    ) : range ? (
      <span className="text-[9px] text-dusty-400 dark:text-midnight-400 font-mono tracking-tight">
        {range}
      </span>
    ) : null}
  </div>
);

const RangeToggle = ({
  mode,
  onChange,
}: {
  mode: '-90_90' | '0_180';
  onChange: (m: '-90_90' | '0_180') => void;
}) => {
  const { t } = useTranslation();
  return (
    <button
      onClick={() => onChange(mode === '-90_90' ? '0_180' : '-90_90')}
      className="flex items-center text-[9px] font-bold tracking-widest text-dusty-400 dark:text-midnight-400 bg-gradient-to-b from-dusty-800 to-dusty-900 dark:from-midnight-700 dark:to-midnight-800 border border-dusty-600 dark:border-midnight-600 shadow-sm hover:border-teal hover:text-teal dark:hover:border-teal dark:hover:text-teal transition-all px-2 py-0.5 rounded-md cursor-pointer"
      title={t('lbl_toggle_range_mode')}
    >
      <ArrowLeftRight size={10} className="mr-1 inline-block opacity-70" />
      {mode === '-90_90' ? '[-90, 90]°' : '[0, 180]°'}
    </button>
  );
};

const DualRangeSlider = ({
  min,
  max,
  step,
  value,
  onChange,
}: {
  min: number;
  max: number;
  step: number;
  value: [number, number];
  onChange: (val: [number, number]) => void;
}) => {
  const [minVal, maxVal] = value;

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.min(Number(e.target.value), maxVal - step);
    onChange([val, maxVal]);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.max(Number(e.target.value), minVal + step);
    onChange([minVal, val]);
  };

  const minPercent = ((minVal - min) / (max - min)) * 100;
  const maxPercent = ((maxVal - min) / (max - min)) * 100;

  return (
    <div className="relative w-full px-[24px] h-[32px] flex items-center justify-center my-1 z-10">
      {/* Container exactly representing the track from 0 to 100% */}
      <div className="relative w-full h-[8px] bg-dusty-800 dark:bg-midnight-700 ring-1 ring-dusty-600 dark:ring-midnight-600 rounded-full shadow-inner flex items-center">
        {/* Grey inner fill */}
        <div
          className="absolute h-[6px] bg-dusty-600 dark:bg-midnight-600 pointer-events-none rounded-full top-[1px]"
          style={{ left: `${minPercent}%`, width: `${maxPercent - minPercent}%` }}
        />

        {/* Texts outside the pipe */}
        <div
          className="absolute h-full flex items-center text-dusty-400 dark:text-midnight-400 text-xs sm:text-sm font-semibold italic pointer-events-none z-[100]"
          style={{ left: `${minPercent}%`, transform: 'translateX(calc(-100% - 10px))' }}
        >
          {step < 1 ? minVal.toFixed(2) : Math.round(minVal)}
        </div>
        <div
          className="absolute h-full flex items-center text-dusty-400 dark:text-midnight-400 text-xs sm:text-sm font-semibold italic pointer-events-none z-[100]"
          style={{ left: `${maxPercent}%`, transform: 'translateX(10px)' }}
        >
          {step < 1 ? maxVal.toFixed(2) : Math.round(maxVal)}
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={minVal}
        onChange={handleMinChange}
        className="dual-range-slider absolute inset-0 w-[calc(100%-48px)] mx-[24px] h-full m-0 p-0"
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={maxVal}
        onChange={handleMaxChange}
        className="dual-range-slider absolute inset-0 w-[calc(100%-48px)] mx-[24px] h-full m-0 p-0"
      />
    </div>
  );
};

const interpolateTdsData = (
  freqs: number[] | undefined,
  values: number[] | undefined,
  targetFreq: number
): number | null => {
  if (!freqs || !values || freqs.length === 0 || values.length === 0) return null;
  if (targetFreq < freqs[0] || targetFreq > freqs[freqs.length - 1]) {
    return null;
  }
  let low = 0;
  let high = freqs.length - 1;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (freqs[mid] <= targetFreq) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const f0 = freqs[low];
  const f1 = freqs[high];
  const v0 = values[low];
  const v1 = values[high];
  if (f1 === f0) return v0;
  return v0 + ((v1 - v0) * (targetFreq - f0)) / (f1 - f0);
};

export const PlotPanel = React.memo<PlotPanelProps>(({ state, result, resetZoomTrigger }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'advanced' | 'visualization'>(
    'dashboard'
  );
  const [poincareMode, setPoincareMode] = useState<'3d' | '2d'>('3d');
  const [advancedGridMode, setAdvancedGridMode] = useState<'grid' | 'list'>('grid');
  const [autoScaleX, setAutoScaleX] = useState(false);
  const [showUncertainty, setShowUncertainty] = useState(true);
  const [xDomain, setXDomain] = useState<[number, number] | null>(null);

  const [azRangeMode, setAzRangeMode] = useState<'-90_90' | '0_180'>('-90_90');
  const [eoaRangeMode, setEoaRangeMode] = useState<'-90_90' | '0_180'>('0_180');

  const [reachabilityPoints, setReachabilityPoints] = useState<number[][] | null>(null);
  const [loadingReachability, setLoadingReachability] = useState(false);
  const reachKey = useMemo(
    () =>
      `${state.inputAzimuth}_${state.inputEllipticity}_${state.wlStart}_${state.reachabilityPts}`,
    [state.inputAzimuth, state.inputEllipticity, state.wlStart, state.reachabilityPts]
  );
  const lastReachKey = React.useRef('');

  useEffect(() => {
    if (
      state.enablePoincare &&
      activeTab === 'visualization' &&
      !loadingReachability &&
      lastReachKey.current !== reachKey
    ) {
      setLoadingReachability(true);
      lastReachKey.current = reachKey;
      const c = 299.792458;
      const isThz = state.displayUnit === 'thz';
      const isMono = state.optMode === 'mono';
      const reqWlStart = isThz ? (isMono ? c / state.wlStart : c / state.wlEnd) : state.wlStart;

      apiRequest<any>('/api/reachability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          az_in: state.inputAzimuth,
          ell_in: state.inputEllipticity,
          wavelength: reqWlStart,
          n_samples: state.reachabilityPts,
        },
      })
        .then((resRaw) => {
          const res = new ReachabilityResponseModel(resRaw);
          console.log(
            'Reachability loaded:',
            res.points?.length,
            'points. Sample 0:',
            res.points?.[0]
          );
          setReachabilityPoints(res.points);
        })
        .catch((err) => {
          console.error('Reachability load failed', err);
          setReachabilityPoints(null);
        })
        .finally(() => {
          setLoadingReachability(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    reachKey,
    state.inputAzimuth,
    state.inputEllipticity,
    state.wlStart,
    state.wlEnd,
    state.displayUnit,
    state.enablePoincare,
    state.optMode,
    state.reachabilityPts,
  ]);

  const wrapAngle = (val: number | null | undefined, mode: '-90_90' | '0_180') => {
    if (val === null || val === undefined) return val;
    if (mode === '0_180') {
      return ((val % 180) + 180) % 180;
    } else {
      const unmodded = ((((val + 90) % 180) + 180) % 180) - 90;
      return unmodded === -90 && val > 0 ? 90 : unmodded;
    }
  };

  useEffect(() => {
    if (resetZoomTrigger && resetZoomTrigger > 0) {
      setAutoScaleX(false);
      if (result && result.plots.wavelengths.length > 0) {
        const isThz = state.displayUnit === 'thz';
        const vals = result.plots.wavelengths.map((w) => (isThz ? 299.792458 / w : w));
        setXDomain([Math.min(...vals), Math.max(...vals)]);
      }
    }
  }, [resetZoomTrigger, result, state.displayUnit]); // Act as an event, but require context for unit/data

  useEffect(() => {
    if (result && result.plots.wavelengths.length > 0) {
      const isThz = state.displayUnit === 'thz';
      const vals = result.plots.wavelengths.map((w) => (isThz ? 299.792458 / w : w));
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      if (xDomain === null) {
        setXDomain([min, max]);
      } else {
        // Simple reset domain when result or unit changes
        setXDomain([min, max]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, state.displayUnit]);

  const tabs = [
    { id: 'dashboard', label: t('tab_dashboard') || 'Dashboard' },
    { id: 'advanced', label: t('tab_advanced') || 'Physics' },
    { id: 'visualization', label: t('tab_visualization') || 'Visualization' },
  ] as const;

  const chartData = useMemo(() => {
    if (!result) return [];

    const { plots, uncertainty } = result;
    const { wavelengths, ellipticity, azimuth, retardation, eoa, transmission } = plots;
    const isThz = state.displayUnit === 'thz';

    // Find singularity frequency for experimental data unfolding
    let singularityThz = 0;
    if (state.experimentalData && state.experimentalData.frequency_thz) {
      let maxEll = -1;
      state.experimentalData.ellipticity_deg.forEach((ell, i) => {
        if (Math.abs(ell) > maxEll) {
          maxEll = Math.abs(ell);
          singularityThz = state.experimentalData!.frequency_thz[i];
        }
      });
    }

    return wavelengths.map((wl, i) => {
      const thz = 299.792458 / wl;

      const azCenter = azimuth[i];
      const azWrapped = wrapAngle(azCenter, azRangeMode) as number;
      const eoaCenter = eoa ? eoa[i] : null;
      const eoaWrapped = wrapAngle(eoaCenter, eoaRangeMode);

      const d: any = {
        wl,
        thz,
        xVal: isThz ? thz : wl,
        ell: ellipticity[i],
        az: azWrapped,
        ret: retardation ? retardation[i] : null,
        eoa: eoaWrapped,
        transmission: transmission ? transmission[i] : null,
      };

      if (uncertainty) {
        const azDeltaMin = uncertainty.azimuth.min[i] - azCenter;
        const azDeltaMax = uncertainty.azimuth.max[i] - azCenter;

        const eoaDeltaMin = eoaCenter !== null ? uncertainty.eoa.min[i] - eoaCenter : null;
        const eoaDeltaMax = eoaCenter !== null ? uncertainty.eoa.max[i] - eoaCenter : null;

        d.ell_min = uncertainty.ellipticity.min[i];
        d.ell_max = uncertainty.ellipticity.max[i];
        d.ell_range = [d.ell_min, d.ell_max];
        d.az_min = azWrapped + azDeltaMin;
        d.az_max = azWrapped + azDeltaMax;
        d.az_range = [d.az_min, d.az_max];
        d.ret_min = uncertainty.retardation.min[i];
        d.ret_max = uncertainty.retardation.max[i];
        d.ret_range = [d.ret_min, d.ret_max];
        d.eoa_min =
          typeof eoaWrapped === 'number' && eoaDeltaMin !== null ? eoaWrapped + eoaDeltaMin : null;
        d.eoa_max =
          typeof eoaWrapped === 'number' && eoaDeltaMax !== null ? eoaWrapped + eoaDeltaMax : null;
        d.eoa_range = d.eoa_min !== null && d.eoa_max !== null ? [d.eoa_min, d.eoa_max] : null;
      }

      // Merge experimental data by interpolating onto the theoretical x-axis points
      if (state.showExperimentalOverlay && state.experimentalData) {
        const exp = state.experimentalData;

        const interpEll = interpolateTdsData(exp.frequency_thz, exp.ellipticity_deg, thz);
        if (interpEll !== null) {
          d.exp_ell = Math.tan((interpEll * Math.PI) / 180);
        } else {
          d.exp_ell = null;
        }

        const interpAz = interpolateTdsData(exp.frequency_thz, exp.azimuth_deg, thz);
        if (interpAz !== null) {
          let adjustedAz = interpAz;
          if (state.expAzimuthFlip) {
            adjustedAz = -adjustedAz;
          }
          if (state.expAzimuthUnfold && thz > singularityThz) {
            adjustedAz = 180 - adjustedAz;
          }
          adjustedAz += state.expAzimuthOffset || 0;
          d.exp_az = wrapAngle(adjustedAz, azRangeMode) as number;
        } else {
          d.exp_az = null;
        }

        if (exp.transmission) {
          d.exp_transmission = interpolateTdsData(exp.frequency_thz, exp.transmission, thz);
        } else {
          d.exp_transmission = null;
        }
      } else {
        d.exp_ell = null;
        d.exp_az = null;
        d.exp_transmission = null;
      }

      if (state.ellipticityUnit === 'deg') {
        const toDeg = (val: number | null | undefined) =>
          val != null ? (Math.atan(val) * 180) / Math.PI : val;
        d.ell = toDeg(d.ell);
        if (d.ell_min != null) d.ell_min = toDeg(d.ell_min);
        if (d.ell_max != null) d.ell_max = toDeg(d.ell_max);
        if (d.ell_range) d.ell_range = [d.ell_min, d.ell_max];
        d.exp_ell = toDeg(d.exp_ell);
      }

      if (state.azimuthUnit === 'rad') {
        const toRad = (val: number | null | undefined) =>
          val != null ? (val * Math.PI) / 180 : val;
        d.az = toRad(d.az);
        if (d.az_min != null) d.az_min = toRad(d.az_min);
        if (d.az_max != null) d.az_max = toRad(d.az_max);
        if (d.az_range) d.az_range = [d.az_min, d.az_max];
        d.exp_az = toRad(d.exp_az);
      }

      return d;
    });
  }, [
    result,
    state.displayUnit,
    state.azimuthUnit,
    state.ellipticityUnit,
    azRangeMode,
    eoaRangeMode,
    state.showExperimentalOverlay,
    state.experimentalData,
    state.expAzimuthFlip,
    state.expAzimuthOffset,
    state.expAzimuthUnfold,
  ]);

  const isMono = state.optMode === 'mono';

  const renderChart = (
    key: string,
    label: string,
    color: string,
    domain: [any, any],
    target?: number
  ) => {
    if (!result)
      return (
        <div className="flex flex-col items-center justify-center h-full text-dusty-400 dark:text-midnight-400">
          <div className="w-12 h-1 bg-dusty-700 dark:bg-midnight-700 rounded mb-2 overflow-hidden">
            <motion.div
              animate={{ x: [-48, 48] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
              className="w-12 h-full bg-dusty-600 dark:bg-midnight-600"
            />
          </div>
          <span className="text-[10px] uppercase tracking-widest">{t('status_idle')}</span>
        </div>
      );

    let currentDomain = [...domain];

    if (autoScaleX && xDomain) {
      const [xMin, xMax] = xDomain;
      let yMin = Infinity;
      let yMax = -Infinity;

      chartData.forEach((d) => {
        if (d.xVal >= xMin && d.xVal <= xMax) {
          const val = d[key as keyof typeof d] as number | undefined;
          if (val !== undefined && val !== null) {
            if (val < yMin) yMin = val;
            if (val > yMax) yMax = val;
          }
          if (showUncertainty) {
            const maxVal = d[`${key}_max` as keyof typeof d] as number | undefined;
            const minVal = d[`${key}_min` as keyof typeof d] as number | undefined;
            if (maxVal !== undefined && maxVal !== null && maxVal > yMax) yMax = maxVal;
            if (minVal !== undefined && minVal !== null && minVal < yMin) yMin = minVal;
          }
        }
      });

      if (yMin !== Infinity && yMax !== -Infinity) {
        if (yMin === yMax) {
          yMin -= 1;
          yMax += 1;
        } else {
          const pad = (yMax - yMin) * 0.1;
          yMin -= pad;
          yMax += pad;
        }
        currentDomain = [yMin, yMax];
      }
    } else {
      if (currentDomain[1] === 'auto') {
        let autoMax = 0;
        chartData.forEach((d) => {
          const val = d[key as keyof typeof d] as number | undefined;
          if (val !== undefined && val > autoMax) autoMax = val;
        });
        currentDomain[1] = autoMax;
      }
    }

    return (
      <div
        className="w-full h-full relative"
        style={{ minHeight: '230px', height: '100%', minWidth: '0' }}
      >
        <ResponsiveContainer width="100%" height="100%" debounce={150}>
          <ComposedChart data={chartData} margin={{ top: 15, right: 15, left: 10, bottom: 12 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="currentColor"
              className="text-dusty-600 dark:text-midnight-600 opacity-50"
            />
            {key === 'ell' && (
              <ReferenceLine
                xAxisId="bottom"
                yAxisId="left"
                y={0}
                stroke="currentColor"
                className="text-dusty-600 dark:text-midnight-600 opacity-50"
                strokeWidth={1}
                isFront={false}
              />
            )}
            <XAxis
              xAxisId="bottom"
              dataKey="xVal"
              type="number"
              domain={xDomain || ['dataMin', 'dataMax']}
              allowDataOverflow={true}
              allowDecimals={true}
              tickCount={8}
              interval="preserveStartEnd"
              minTickGap={0}
              label={{
                value: state.displayUnit === 'thz' ? t('unit_thz') : t('unit_um'),
                position: 'insideBottomRight',
                offset: 0,
                fill: 'currentColor',
                fontSize: 10,
                fontWeight: 'lighter',
                fontStyle: 'italic',
                className: 'text-dusty-400 dark:text-midnight-400 opacity-80',
              }}
              tickFormatter={(val) => val.toFixed(state.displayUnit === 'thz' ? 2 : 0)}
              tick={{
                fill: 'currentColor',
                fontSize: 10,
                className: 'text-dusty-400 dark:text-midnight-400',
              }}
              tickMargin={8}
              tickLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
            />
            <XAxis
              xAxisId="top"
              orientation="top"
              dataKey="xVal"
              type="number"
              domain={xDomain || ['dataMin', 'dataMax']}
              allowDataOverflow={true}
              allowDecimals={true}
              tickCount={8}
              interval="preserveStartEnd"
              minTickGap={0}
              label={{
                value: state.displayUnit === 'thz' ? t('unit_um') : t('unit_thz'),
                position: 'insideTopRight',
                offset: 0,
                fill: 'currentColor',
                fontSize: 10,
                fontWeight: 'lighter',
                fontStyle: 'italic',
                className: 'text-dusty-400 dark:text-midnight-400 opacity-80',
              }}
              tickFormatter={(val) => {
                const altValue = 299.792458 / val;
                return altValue.toFixed(state.displayUnit === 'thz' ? 0 : 2);
              }}
              tick={{
                fill: 'currentColor',
                fontSize: 9,
                className: 'text-dusty-400 dark:text-midnight-400',
              }}
              tickMargin={8}
              tickLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
            />
            <YAxis
              yAxisId="left"
              fontSize={10}
              stroke="currentColor"
              className="text-dusty-400 dark:text-midnight-400 text-[10px]"
              domain={currentDomain}
              allowDataOverflow={true}
              allowDecimals={true}
              tickCount={6}
              interval="preserveStartEnd"
              minTickGap={2}
              width={35}
              tickFormatter={(val) => val.toFixed(key === 'ell' ? 2 : 0)}
              tickMargin={8}
              tick={{
                fill: 'currentColor',
                fontSize: 10,
                className: 'text-dusty-400 dark:text-midnight-400',
              }}
              tickLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={currentDomain}
              allowDataOverflow={true}
              allowDecimals={true}
              tickCount={6}
              interval="preserveStartEnd"
              minTickGap={2}
              width={35}
              tickFormatter={(val) => {
                if (key === 'ell') {
                  return `${((Math.atan(val) * 180) / Math.PI).toFixed(0)}°`;
                }
                return '';
              }}
              tickMargin={key === 'ell' ? 2 : 0}
              tick={{
                fill: 'currentColor',
                fontSize: 10,
                className: 'text-dusty-400 dark:text-midnight-400',
              }}
              tickLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
              axisLine={{
                stroke: 'currentColor',
                className: 'text-dusty-400/40 dark:text-midnight-600 opacity-50',
              }}
            />
            <RechartsTooltip
              content={<CustomTooltip state={state} showUncertainty={showUncertainty} />}
            />

            {/* Target Range */}
            {isMono
              ? (() => {
                  const targetXMono = state.wlStart;
                  if (xDomain) {
                    const [xMin, xMax] = xDomain;
                    if (targetXMono < xMin || targetXMono > xMax) return null;
                  }
                  return (
                    <ReferenceLine
                      xAxisId="bottom"
                      yAxisId="left"
                      x={targetXMono}
                      stroke="currentColor"
                      className="text-dusty-400 dark:text-midnight-400 opacity-50"
                      strokeDasharray="3 3"
                    />
                  );
                })()
              : (() => {
                  const targetX1 = Math.min(state.wlStart, state.wlEnd);
                  const targetX2 = Math.max(state.wlStart, state.wlEnd);

                  let clampedX1 = targetX1;
                  let clampedX2 = targetX2;

                  if (xDomain) {
                    const [xMin, xMax] = xDomain;
                    if (targetX2 < xMin || targetX1 > xMax) return null;
                    clampedX1 = Math.max(targetX1, xMin);
                    clampedX2 = Math.min(targetX2, xMax);
                  }

                  if (clampedX1 >= clampedX2) return null;

                  return (
                    <ReferenceArea
                      xAxisId="bottom"
                      yAxisId="left"
                      x1={clampedX1}
                      x2={clampedX2}
                      fill="currentColor"
                      className="text-teal"
                      fillOpacity={0.15}
                    />
                  );
                })()}

            {/* Bandwidth Window (Y-axis) */}
            {!isMono &&
              target !== undefined &&
              key === 'ell' &&
              (() => {
                const y1 = Math.max(-1, target - state.targetEllipticityDev);
                const y2 = Math.min(1, target + state.targetEllipticityDev);
                const currentYMin = currentDomain[0] as number;
                const currentYMax = currentDomain[1] as number;

                if (y2 < currentYMin || y1 > currentYMax) return null;

                const clampedY1 = Math.max(y1, currentYMin);
                const clampedY2 = Math.min(y2, currentYMax);

                if (clampedY1 >= clampedY2) return null;

                return (
                  <ReferenceArea
                    xAxisId="bottom"
                    yAxisId="left"
                    y1={clampedY1}
                    y2={clampedY2}
                    fill="#aec6cf"
                    fillOpacity={0.3}
                  />
                );
              })()}
            {!isMono &&
              target !== undefined &&
              key === 'az' &&
              (() => {
                const dMin = domain[0] as number;
                const dMax = domain[1] as number;
                const y1 = target - state.targetAzimuthDev;
                const y2 = target + state.targetAzimuthDev;

                const currentYMin = currentDomain[0] as number;
                const currentYMax = currentDomain[1] as number;

                const getWrappedIntervals = (w1: number, w2: number): [number, number][] => {
                  const width = dMax - dMin;
                  if (w1 < dMin) {
                    return [
                      [w1 + width, dMax],
                      [dMin, w2],
                    ];
                  } else if (w2 > dMax) {
                    return [
                      [w1, dMax],
                      [dMin, w2 - width],
                    ];
                  } else {
                    return [[w1, w2]];
                  }
                };

                const clampedIntervals: [number, number][] = [];
                getWrappedIntervals(y1, y2).forEach(([a, b]) => {
                  const intersectMin = Math.max(a, currentYMin);
                  const intersectMax = Math.min(b, currentYMax);
                  if (intersectMin < intersectMax) {
                    clampedIntervals.push([intersectMin, intersectMax]);
                  }
                });

                if (clampedIntervals.length === 0) return null;

                return (
                  <>
                    {clampedIntervals.map(([minY, maxY], idx) => (
                      <ReferenceArea
                        key={idx}
                        xAxisId="bottom"
                        yAxisId="left"
                        y1={minY}
                        y2={maxY}
                        fill="#aec6cf"
                        fillOpacity={0.3}
                      />
                    ))}
                  </>
                );
              })()}

            {/* Bootstrap Shadow Area */}
            {showUncertainty && result?.uncertainty && (
              <>
                <Area
                  xAxisId="bottom"
                  yAxisId="left"
                  type="monotone"
                  dataKey={`${key}_range`}
                  stroke="none"
                  fill={color}
                  fillOpacity={0.3}
                  isAnimationActive={false}
                  connectNulls
                />
                <Line
                  xAxisId="bottom"
                  yAxisId="left"
                  type="monotone"
                  dataKey={`${key}_min`}
                  stroke={color}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
                <Line
                  xAxisId="bottom"
                  yAxisId="left"
                  type="monotone"
                  dataKey={`${key}_max`}
                  stroke={color}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  dot={false}
                  isAnimationActive={false}
                  connectNulls
                />
              </>
            )}

            {/* Main Line */}
            <Line
              xAxisId="bottom"
              yAxisId="left"
              type="monotone"
              dataKey={key}
              stroke={color}
              strokeWidth={2}
              dot={false}
              name={label}
              isAnimationActive={false}
            />

            {/* Experimental Data Line */}
            {state.showExperimentalOverlay &&
              state.experimentalData !== null &&
              ['ell', 'az', 'transmission'].includes(key) && (
                <Line
                  xAxisId="bottom"
                  yAxisId="left"
                  type="monotone"
                  dataKey={`exp_${key}`}
                  stroke="#eab308"
                  strokeWidth={1.5}
                  dot={false}
                  name={`${label} (Exp)`}
                  isAnimationActive={false}
                  connectNulls={true}
                />
              )}

            {/* Target Reference Line */}
            {target !== undefined && (
              <ReferenceLine
                xAxisId="bottom"
                yAxisId="left"
                y={target}
                stroke="currentColor"
                className="text-dusty-400 dark:text-midnight-400 opacity-50"
                strokeDasharray="5 5"
                label={{
                  value: target.toFixed(2),
                  position: 'right',
                  fontSize: 10,
                  fill: 'currentColor',
                  className: 'text-dusty-400 dark:text-midnight-400',
                }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <div className="flex flex-col shrink-0 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm overflow-hidden transition-colors duration-300">
      {/* Header controls */}
      <div className="px-4 py-3 border-b border-dusty-600 dark:border-midnight-600 flex flex-wrap items-center justify-between gap-2 bg-dusty-900/80 dark:bg-midnight-900/80 min-h-[56px] transition-colors duration-300">
        <div className="flex items-center flex-wrap gap-1 bg-dusty-700/50 dark:bg-midnight-700/50 p-1 rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-2 md:px-3 py-1.5 rounded-md text-xs md:text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-dusty-800 shadow-sm text-dusty-100 dark:bg-midnight-600 dark:text-midnight-100'
                  : 'text-dusty-400 hover:text-dusty-100 dark:text-midnight-400 dark:hover:text-midnight-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Dynamic Controls based on Tab */}
        <div className="flex items-center gap-2">
          {(activeTab === 'dashboard' || activeTab === 'advanced') && (
            <div className="flex items-center gap-1 text-dusty-400 dark:text-midnight-400 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded p-0.5">
              {result?.uncertainty && (
                <button
                  onClick={() => setShowUncertainty(!showUncertainty)}
                  className={`p-1.5 rounded transition-colors ${showUncertainty ? 'text-amber-600 bg-amber-500/10 dark:text-amber-400 dark:bg-amber-400/10 shadow-sm' : 'hover:bg-dusty-700 dark:hover:bg-midnight-700'}`}
                  title={t('btn_toggle_uncertainty') || 'Toggle Bootstrap Confidence Interval'}
                >
                  <Activity size={16} />
                </button>
              )}
              <button
                onClick={() => setAutoScaleX(!autoScaleX)}
                className={`p-1.5 rounded transition-colors ${autoScaleX ? 'text-teal bg-teal-light dark:bg-teal-dark shadow-sm' : 'hover:bg-dusty-700 dark:hover:bg-midnight-700'}`}
                title={t('btn_autoscale_y') || 'Autoscale Y'}
              >
                <FoldVertical size={16} />
              </button>
              <button
                onClick={() => {
                  setAutoScaleX(false);
                  if (result && result.plots.wavelengths.length > 0) {
                    const isThz = state.displayUnit === 'thz';
                    const vals = result.plots.wavelengths.map((w) => (isThz ? 299.792458 / w : w));
                    setXDomain([Math.min(...vals), Math.max(...vals)]);
                  }
                }}
                className="p-1.5 rounded hover:bg-dusty-700 dark:hover:bg-midnight-700 transition-colors"
                title={t('btn_reset_zoom') || 'Reset X Zoom'}
              >
                <Maximize size={16} />
              </button>
            </div>
          )}

          {activeTab === 'advanced' && (
            <div className="hidden md:flex items-center gap-1 text-dusty-400 dark:text-midnight-400 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded p-0.5">
              <button
                onClick={() => setAdvancedGridMode('grid')}
                className={`p-1.5 rounded transition-colors ${advancedGridMode === 'grid' ? 'text-teal bg-teal-light dark:bg-teal-dark' : 'hover:bg-dusty-700 dark:hover:bg-midnight-700'}`}
                title={t('mode_grid') || 'Grid 2x2'}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                onClick={() => setAdvancedGridMode('list')}
                className={`p-1.5 rounded transition-colors ${advancedGridMode === 'list' ? 'text-teal bg-teal-light dark:bg-teal-dark' : 'hover:bg-dusty-700 dark:hover:bg-midnight-700'}`}
                title={t('mode_list') || 'List 1x4'}
              >
                <Columns size={14} />
              </button>
            </div>
          )}

          {activeTab === 'visualization' && (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-midnight-700/50 p-1 rounded-lg border border-slate-200 dark:border-transparent dark:border-midnight-600/50 transition-colors duration-300">
              <button
                onClick={() => setPoincareMode('3d')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase transition-colors duration-300 ${poincareMode === '3d' ? 'bg-white border border-slate-200 shadow-sm text-teal dark:bg-midnight-600 dark:border-midnight-500 dark:text-midnight-100' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 dark:text-midnight-400 dark:hover:text-midnight-100 dark:hover:bg-midnight-600/50'}`}
              >
                3D
              </button>
              <button
                onClick={() => setPoincareMode('2d')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase transition-colors duration-300 ${poincareMode === '2d' ? 'bg-white border border-slate-200 shadow-sm text-teal dark:bg-midnight-600 dark:border-midnight-500 dark:text-midnight-100' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 dark:text-midnight-400 dark:hover:text-midnight-100 dark:hover:bg-midnight-600/50'}`}
              >
                2D
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Plot Content Area */}
      <div className="flex flex-col bg-dusty-800 dark:bg-midnight-800 transition-colors duration-300">
        <div className="flex flex-col p-4">
          {activeTab === 'dashboard' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-2"
            >
              {/* Ellipticity Chart */}
              <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-lg flex flex-col pt-1 pb-1 px-2 h-[270px] transition-colors duration-300">
                <PlotHeader
                  title={t('chart_ell')}
                  range={state.ellipticityUnit === 'deg' ? '[-45°, 45°]' : '[-1, 1]'}
                />
                <div className="flex-1 min-h-0">
                  {renderChart(
                    'ell',
                    t('chart_ell') + (state.ellipticityUnit === 'deg' ? ' (°)' : ''),
                    '#2563eb',
                    state.ellipticityUnit === 'deg' ? [-45, 45] : [-1, 1],
                    state.targetEllipticity
                  )}
                </div>
              </div>

              {/* Slider for Domain Range */}
              {result && xDomain && (
                <div className="bg-transparent py-1 z-10 relative">
                  <DualRangeSlider
                    min={Math.min(
                      ...(state.displayUnit === 'thz'
                        ? chartData.map((d) => d.thz)
                        : chartData.map((d) => d.wl))
                    )}
                    max={Math.max(
                      ...(state.displayUnit === 'thz'
                        ? chartData.map((d) => d.thz)
                        : chartData.map((d) => d.wl))
                    )}
                    step={state.displayUnit === 'thz' ? 0.01 : 1}
                    value={xDomain}
                    onChange={setXDomain}
                  />
                </div>
              )}

              {/* Azimuth Chart */}
              <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-lg flex flex-col pt-1 pb-1 px-2 h-[270px] transition-colors duration-300">
                <PlotHeader
                  title={t('chart_az')}
                  rightElement={<RangeToggle mode={azRangeMode} onChange={setAzRangeMode} />}
                />
                <div className="flex-1 min-h-0">
                  {renderChart(
                    'az',
                    t('chart_az') + (state.azimuthUnit === 'rad' ? ' (rad)' : ' (°)'),
                    '#059669',
                    state.azimuthUnit === 'rad'
                      ? azRangeMode === '-90_90'
                        ? [-Math.PI / 2, Math.PI / 2]
                        : [0, Math.PI]
                      : azRangeMode === '-90_90'
                        ? [-90, 90]
                        : [0, 180],
                    wrapAngle(state.targetAzimuth, azRangeMode) as number
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'advanced' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col gap-2"
            >
              {/* Slider for Domain Range */}
              {result && xDomain && (
                <div className="bg-transparent py-1 z-10 relative">
                  <DualRangeSlider
                    min={Math.min(
                      ...(state.displayUnit === 'thz'
                        ? chartData.map((d) => d.thz)
                        : chartData.map((d) => d.wl))
                    )}
                    max={Math.max(
                      ...(state.displayUnit === 'thz'
                        ? chartData.map((d) => d.thz)
                        : chartData.map((d) => d.wl))
                    )}
                    step={state.displayUnit === 'thz' ? 0.01 : 1}
                    value={xDomain}
                    onChange={setXDomain}
                  />
                </div>
              )}

              <div
                className={
                  advancedGridMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-2'
                    : 'flex flex-col gap-2'
                }
              >
                {/* Retardation Chart */}
                <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-lg flex flex-col pt-1 pb-0 px-2 h-[260px] transition-colors duration-300">
                  <PlotHeader title={t('chart_ret')} range="[deg]" />
                  <div className="flex-1 min-h-0">
                    {renderChart('ret', t('chart_ret'), '#7c3aed', [0, 'auto'])}
                  </div>
                </div>

                {/* EOA Chart */}
                <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-lg flex flex-col pt-1 pb-0 px-2 h-[260px] transition-colors duration-300">
                  <PlotHeader
                    title={t('chart_eoa')}
                    rightElement={<RangeToggle mode={eoaRangeMode} onChange={setEoaRangeMode} />}
                  />
                  <div className="flex-1 min-h-0">
                    {renderChart(
                      'eoa',
                      t('chart_eoa'),
                      '#d97706',
                      eoaRangeMode === '-90_90' ? [-90, 90] : [0, 180]
                    )}
                  </div>
                </div>

                {/* Transmission Chart */}
                <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-lg flex flex-col pt-1 pb-0 px-2 h-[260px] transition-colors duration-300">
                  <PlotHeader
                    title={t('chart_transmission') || 'Transmission (%)'}
                    range="[0, 100]"
                  />
                  <div className="flex-1 min-h-0">
                    {renderChart(
                      'transmission',
                      t('chart_transmission') || 'Transmission (%)',
                      '#f59e0b',
                      [0, 100]
                    )}
                  </div>
                </div>

                {/* Purity Chart (Stub) */}
                <div className="bg-dusty-900/50 dark:bg-midnight-900/50 border border-dusty-600 dark:border-midnight-600 border-dashed rounded-lg flex flex-col items-center justify-center pt-1 pb-0 px-2 text-center h-[260px]">
                  <PlotHeader title={t('chart_purity') || 'Degree of Polarization'} range="" />
                  <div className="w-8 h-8 bg-dusty-700 dark:bg-midnight-700 rounded-full flex items-center justify-center text-dusty-400 dark:text-midnight-400 mb-2 mt-1">
                    <Info size={16} />
                  </div>
                  <p className="text-[10px] text-dusty-400 dark:text-midnight-400 max-w-[150px]">
                    Purity/DOP chart implementation pending API support.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'visualization' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {/* Poincare Container with Toggle */}
              <div className="bg-gradient-to-br from-dusty-800 to-dusty-900 dark:from-midnight-800 dark:to-midnight-950 border border-dusty-600 dark:border-midnight-600 shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] dark:shadow-[inset_0_2px_15px_rgba(0,0,0,0.2)] rounded-lg flex flex-col p-4 h-[400px] items-center justify-center text-center relative overflow-hidden transition-colors duration-300">
                <div className="absolute top-4 left-4 z-10 flex items-center gap-2 pointer-events-auto">
                  <h4 className="text-sm font-bold uppercase text-dusty-100 dark:text-midnight-100 drop-shadow-sm">
                    {t('vis_poincare_title') || 'Poincare Sphere'} ({poincareMode.toUpperCase()})
                  </h4>
                  <UITooltip
                    text={
                      t('vis_poincare_desc') || 'Visualization of states on the Poincare Sphere'
                    }
                  >
                    <HelpCircle
                      size={14}
                      className="text-dusty-400 hover:text-dusty-200 dark:text-midnight-400 dark:hover:text-midnight-200 cursor-help"
                    />
                  </UITooltip>
                </div>
                <div className="w-full h-full">
                  <React.Suspense
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-dusty-500">
                        Loading visualization...
                      </div>
                    }
                  >
                    {poincareMode === '3d' ? (
                      <PoincareSphere
                        input={{ az: state.inputAzimuth || 0, ell: state.inputEllipticity || 0 }}
                        target={{ az: state.targetAzimuth, ell: state.targetEllipticity }}
                        targetTolerance={{
                          az: state.targetAzimuthDev,
                          ell: state.targetEllipticityDev,
                        }}
                        track={result?.plots.poincare_path || []}
                        reachabilityPoints={state.enablePoincare ? reachabilityPoints || [] : []}
                        spectralData={result?.plots || null}
                        optMode={state.optMode}
                        wlStart={state.wlStart}
                        wlEnd={state.wlEnd}
                        displayUnit={state.displayUnit}
                        azimuthUnit={state.azimuthUnit}
                        ellipticityUnit={state.ellipticityUnit}
                      />
                    ) : (
                      <PolarizationPlane
                        input={{ az: state.inputAzimuth || 0, ell: state.inputEllipticity || 0 }}
                        target={{ az: state.targetAzimuth, ell: state.targetEllipticity }}
                        targetTolerance={{
                          az: state.targetAzimuthDev,
                          ell: state.targetEllipticityDev,
                        }}
                        track={result?.plots.poincare_path || []}
                        reachabilityPoints={state.enablePoincare ? reachabilityPoints || [] : []}
                        spectralData={result?.plots || null}
                        optMode={state.optMode}
                        wlStart={state.wlStart}
                        wlEnd={state.wlEnd}
                        displayUnit={state.displayUnit}
                        azimuthUnit={state.azimuthUnit}
                        ellipticityUnit={state.ellipticityUnit}
                      />
                    )}
                  </React.Suspense>
                </div>
              </div>

              {/* Ellipses */}
              <div className="bg-gradient-to-br from-dusty-800 to-dusty-900 dark:from-midnight-800 dark:to-midnight-950 border border-dusty-600 dark:border-midnight-600 shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] dark:shadow-[inset_0_2px_15px_rgba(0,0,0,0.2)] rounded-lg flex flex-col p-4 h-[400px] items-center justify-center text-center relative overflow-hidden transition-colors duration-300">
                <div className="absolute top-4 left-4 z-10 flex items-center gap-2 pointer-events-auto">
                  <h4 className="text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase drop-shadow-sm">
                    {t('vis_ellipses_title') || 'Polarization Ellipses'}
                  </h4>
                  <UITooltip
                    text={
                      t('vis_ellipses_desc') ||
                      'Visualization of polarization ellipses across the spectrum'
                    }
                  >
                    <HelpCircle
                      size={14}
                      className="text-dusty-400 hover:text-dusty-200 dark:text-midnight-400 dark:hover:text-midnight-200 cursor-help"
                    />
                  </UITooltip>
                </div>
                <div className="w-full h-full">
                  <React.Suspense
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-dusty-500">
                        Loading visualization...
                      </div>
                    }
                  >
                    <PolarizationEllipses
                      input={{ az: state.inputAzimuth || 0, ell: state.inputEllipticity || 0 }}
                      target={{ az: state.targetAzimuth, ell: state.targetEllipticity }}
                      spectralData={result?.plots || null}
                      wlStart={state.wlStart}
                      wlEnd={state.wlEnd}
                      optMode={state.optMode}
                      displayUnit={state.displayUnit}
                    />
                  </React.Suspense>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
});
