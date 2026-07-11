import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AppInput } from './ui/AppInput';
import { AppButton } from './ui/AppButton';
import { FormSection, RadioGroup } from './SettingsControls';
import {
  forwardAdvancedTS,
  propagateUncertainty,
  getRotatedPolarizer,
  multiplyMatrixVector,
} from '../utils/physicsUtils';
import { Activity, Zap, Layers } from 'lucide-react';
import { motion } from 'motion/react';

interface AttenuatorDirectTaskPanelProps {
  // Calibration parameters
  calibratedDs: any;

  // State from parent
  alpha1: number;
  setAlpha1: (val: number) => void;
  alpha2: number;
  setAlpha2: (val: number) => void;

  detectorType: 'sensitive' | 'insensitive';
  setDetectorType: (val: 'sensitive' | 'insensitive') => void;
  targetOutputAzimuth: number;
  setTargetOutputAzimuth: (val: number) => void;

  angleTolerance: number;
  intensityNoise: number;

  // Input beam state helpers
  getStokesInput: () => number[];
  isManualAlt: boolean;
  setIsManualAlt: (val: boolean) => void;
  isAzimuthAlt: boolean;
  setIsAzimuthAlt: (val: boolean) => void;
}

function getEllipseParams(S: number[]) {
  const S0 = S[0];
  const S1 = S[1];
  const S2 = S[2];
  const S3 = S[3];

  const Spol = Math.sqrt(S1 * S1 + S2 * S2 + S3 * S3);
  const P = S0 > 0 ? Spol / S0 : 0;

  const psi = 0.5 * Math.atan2(S2, S1); // rad
  const psiDeg = (psi * 180) / Math.PI;

  const chi = Spol > 0 ? 0.5 * Math.asin(Math.max(-1, Math.min(1, S3 / Spol))) : 0; // rad
  const chiDeg = (chi * 180) / Math.PI;

  return {
    P,
    psiDeg,
    chiDeg,
    ellipticityRatio: Math.tan(chi),
  };
}

export const AttenuatorDirectTaskPanel: React.FC<AttenuatorDirectTaskPanelProps> = ({
  calibratedDs,
  alpha1,
  setAlpha1,
  alpha2,
  setAlpha2,
  detectorType,
  setDetectorType,
  targetOutputAzimuth,
  setTargetOutputAzimuth,
  angleTolerance,
  intensityNoise,
  getStokesInput,
  isManualAlt,
  setIsManualAlt,
  isAzimuthAlt,
  setIsAzimuthAlt,
}) => {
  const { t } = useTranslation();

  const Tp = calibratedDs?.tp ?? 1.0;
  const Ts = calibratedDs?.ts ?? 0.0;

  // Real-time physics calculations on client
  const S_in = useMemo(() => getStokesInput(), [getStokesInput]);

  const S_out = useMemo(() => {
    return forwardAdvancedTS(S_in, alpha1, alpha2, Tp, Ts, detectorType, targetOutputAzimuth);
  }, [S_in, alpha1, alpha2, Tp, Ts, detectorType, targetOutputAzimuth]);

  // Intermediate states for visualization
  const S_after_m1 = useMemo(() => {
    const M1 = getRotatedPolarizer(alpha1, Tp, Ts);
    return multiplyMatrixVector(M1, S_in);
  }, [S_in, alpha1, Tp, Ts]);

  const S_after_m2 = useMemo(() => {
    const M1 = getRotatedPolarizer(alpha1, Tp, Ts);
    const M2 = getRotatedPolarizer(alpha2, Tp, Ts);
    return multiplyMatrixVector(M2, multiplyMatrixVector(M1, S_in));
  }, [S_in, alpha1, alpha2, Tp, Ts]);

  const liveUncertainty = useMemo(() => {
    return propagateUncertainty(
      S_in,
      alpha1,
      alpha2,
      Tp,
      Ts,
      detectorType,
      targetOutputAzimuth,
      angleTolerance,
      intensityNoise
    );
  }, [
    S_in,
    alpha1,
    alpha2,
    Tp,
    Ts,
    detectorType,
    targetOutputAzimuth,
    angleTolerance,
    intensityNoise,
  ]);

  // Polarization parameters at each stage
  const paramsIn = useMemo(() => getEllipseParams(S_in), [S_in]);
  const paramsAfterM1 = useMemo(() => getEllipseParams(S_after_m1), [S_after_m1]);
  const paramsAfterM2 = useMemo(() => getEllipseParams(S_after_m2), [S_after_m2]);
  const paramsOut = useMemo(() => getEllipseParams(S_out), [S_out]);

  const wrapAngle = (a: number) => ((a % 360) + 360) % 360;
  const wrapRad = (r: number) => ((r % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

  // SVG Ellipse drawing helper
  const renderEllipseSVG = (
    psiDeg: number,
    chiDeg: number,
    intensity: number,
    colorClass: string
  ) => {
    const maxRadius = 22;
    const normInt = Math.min(1, Math.max(0.1, intensity / (S_in[0] || 1.0)));
    const scale = maxRadius * Math.sqrt(normInt);

    const chiRad = (chiDeg * Math.PI) / 180;
    const rx = scale * Math.abs(Math.cos(chiRad));
    const ry = scale * Math.abs(Math.sin(chiRad));

    return (
      <svg viewBox="-30 -30 60 60" className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md">
        {/* Grid lines */}
        <line
          x1="-30"
          y1="0"
          x2="30"
          y2="0"
          stroke="currentColor"
          strokeWidth="0.5"
          className="text-slate-200 dark:text-slate-800"
          strokeDasharray="2 2"
        />
        <line
          x1="0"
          y1="-30"
          x2="0"
          y2="30"
          stroke="currentColor"
          strokeWidth="0.5"
          className="text-slate-200 dark:text-slate-800"
          strokeDasharray="2 2"
        />
        {/* Polarizer Line if linear */}
        {Math.abs(chiDeg) < 1 && (
          <line
            x1={-rx}
            y1="0"
            x2={rx}
            y2="0"
            stroke="currentColor"
            strokeWidth="1"
            className="text-slate-300 dark:text-slate-700"
            transform={`rotate(${-psiDeg})`}
          />
        )}
        {/* The Ellipse itself */}
        <motion.ellipse
          cx="0"
          cy="0"
          animate={{ rx, ry }}
          transition={{ type: 'spring', stiffness: 100, damping: 15 }}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={colorClass}
          transform={`rotate(${-psiDeg})`}
        />
        {/* Arrow for rotation direction if circular/elliptical */}
        {Math.abs(chiDeg) >= 1 && (
          <path
            d={chiDeg > 0 ? 'M 0,-5 A 5,5 0 1,1 -0.1,-5' : 'M 0,-5 A 5,5 0 1,0 0.1,-5'}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            className={colorClass}
            strokeDasharray="1 1"
          />
        )}
      </svg>
    );
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* SECTION 1: TWO COLUMNS (CONTROL & DETECTOR VS INTERACTIVE SCHEME) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        {/* 1.1 ROTATOR MANUAL CONTROL PANEL */}
        <div className="xl:col-span-1 bg-dusty-800 dark:bg-midnight-800 p-5 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-dusty-700 dark:border-midnight-700">
            <Layers className="w-4 h-4 text-teal animate-pulse" />
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
              {t('lbl_rotator_control')}
            </h3>
          </div>

          {/* Rotator 1 Slider + Input */}
          <div className="flex flex-col gap-2">
            <AppInput
              label={t('lbl_rotator_1') || 'Rotator 1 Angle (α₁)'}
              value={isManualAlt ? wrapRad(alpha1 * (Math.PI / 180)) : wrapAngle(alpha1)}
              onChange={(v) => {
                const deg = isManualAlt ? v * (180 / Math.PI) : v;
                setAlpha1(wrapAngle(deg));
              }}
              unit={isManualAlt ? 'rad' : 'deg'}
              onUnitChange={() => setIsManualAlt(!isManualAlt)}
              isAltUnit={isManualAlt}
              min={-9999}
              max={9999}
              altMin={-999}
              altMax={999}
              step={0.1}
              altStep={0.001}
              precision={1}
              altPrecision={3}
              hideSliderToggle={true}
              helperText={t('lbl_rotator_1_help') || 'First polarizer angle'}
            />
            <div className="px-1 py-1.5">
              <input
                type="range"
                min="0"
                max="360"
                step="0.5"
                value={wrapAngle(alpha1)}
                onChange={(e) => setAlpha1(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-700 rounded-lg appearance-none cursor-pointer accent-teal focus:outline-none"
              />
              <div className="flex justify-between text-[9px] font-mono text-dusty-400 dark:text-midnight-400 mt-1">
                <span>0°</span>
                <span>90°</span>
                <span>180°</span>
                <span>270°</span>
                <span>360°</span>
              </div>
            </div>
          </div>

          {/* Rotator 2 Slider + Input */}
          <div className="flex flex-col gap-2">
            <AppInput
              label={t('lbl_rotator_2') || 'Rotator 2 Angle (α₂)'}
              value={isManualAlt ? wrapRad(alpha2 * (Math.PI / 180)) : wrapAngle(alpha2)}
              onChange={(v) => {
                const deg = isManualAlt ? v * (180 / Math.PI) : v;
                setAlpha2(wrapAngle(deg));
              }}
              unit={isManualAlt ? 'rad' : 'deg'}
              onUnitChange={() => setIsManualAlt(!isManualAlt)}
              isAltUnit={isManualAlt}
              min={-9999}
              max={9999}
              altMin={-999}
              altMax={999}
              step={0.1}
              altStep={0.001}
              precision={1}
              altPrecision={3}
              hideSliderToggle={true}
              helperText={t('lbl_rotator_2_help') || 'Second polarizer (analyzer) angle'}
            />
            <div className="px-1 py-1.5">
              <input
                type="range"
                min="0"
                max="360"
                step="0.5"
                value={wrapAngle(alpha2)}
                onChange={(e) => setAlpha2(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-dusty-700 dark:bg-midnight-700 rounded-lg appearance-none cursor-pointer accent-teal focus:outline-none"
              />
              <div className="flex justify-between text-[9px] font-mono text-dusty-400 dark:text-midnight-400 mt-1">
                <span>0°</span>
                <span>90°</span>
                <span>180°</span>
                <span>270°</span>
                <span>360°</span>
              </div>
            </div>
          </div>

          {/* Detector Settings inside left panel */}
          <div className="border-t border-dusty-700 dark:border-midnight-700 pt-4 flex flex-col gap-3">
            <FormSection title={t('lbl_detector_settings') || 'Detector Settings'}>
              <RadioGroup
                value={detectorType}
                onChange={setDetectorType as any}
                options={[
                  {
                    value: 'sensitive',
                    label: t('lbl_detector_sensitive') || 'Sensitive (E-field)',
                  },
                  {
                    value: 'insensitive',
                    label: t('lbl_detector_insensitive') || 'Insensitive (Power)',
                  },
                ]}
                layout="vertical"
              />
            </FormSection>

            {detectorType === 'sensitive' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <AppInput
                  label={t('lbl_detector_azimuth') || 'Detector Azimuth'}
                  value={isAzimuthAlt ? targetOutputAzimuth * (Math.PI / 180) : targetOutputAzimuth}
                  onChange={(v: number) =>
                    setTargetOutputAzimuth(isAzimuthAlt ? v * (180 / Math.PI) : v)
                  }
                  unit={isAzimuthAlt ? 'rad' : 'deg'}
                  onUnitChange={() => setIsAzimuthAlt(!isAzimuthAlt)}
                  isAltUnit={isAzimuthAlt}
                  min={-90}
                  max={90}
                  altMin={-1.571}
                  altMax={1.571}
                  step={0.1}
                  altStep={0.001}
                  precision={1}
                  altPrecision={3}
                  helperText={t('lbl_detector_azimuth_help') || 'Detector polarization axis'}
                />
              </div>
            )}
          </div>

          {/* Quick Resets */}
          <div className="flex gap-2 mt-auto">
            <AppButton
              variant="outline"
              onClick={() => {
                setAlpha1(0);
                setAlpha2(0);
              }}
              className="flex-1 py-2 text-xs"
            >
              {t('lbl_parallel') || 'Parallel (0°, 0°)'}
            </AppButton>
            <AppButton
              variant="outline"
              onClick={() => {
                setAlpha1(0);
                setAlpha2(90);
              }}
              className="flex-1 py-2 text-xs"
            >
              {t('lbl_crossed') || 'Crossed (0°, 90°)'}
            </AppButton>
          </div>
        </div>

        {/* 1.2 INTERACTIVE OPTICAL SCHEME AND SCHEMATIC DRAWING */}
        <div className="xl:col-span-2 bg-dusty-800 dark:bg-midnight-800 p-5 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm flex flex-col justify-between min-h-[420px]">
          <div className="flex items-center justify-between pb-2 border-b border-dusty-700 dark:border-midnight-700">
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-teal" />
              {t('lbl_optical_scheme') || 'Attenuator Optical Scheme'}
            </h3>
            <span className="text-[10px] text-teal font-mono uppercase bg-teal/10 px-2 py-0.5 rounded border border-teal/20">
              {t('att_interactive_model') || 'Interactive Live Model'}
            </span>
          </div>

          {/* THE SVG OPTICAL BENCH */}
          <div className="flex-1 flex items-center justify-center p-2 relative overflow-hidden min-h-[220px]">
            {/* Horizontal Light Beam line */}
            <div className="absolute left-[10%] right-[10%] h-[3px] bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-500 shadow-[0_0_12px_rgba(20,184,166,0.6)] rounded z-0" />

            <div className="w-full max-w-[550px] flex justify-between items-center relative z-10">
              {/* STAGE 1: SOURCE / LASER */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tighter">
                  {t('att_source') || 'Source'}
                </span>
                <div className="w-14 h-14 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-lg flex items-center justify-center shadow">
                  <svg viewBox="0 0 24 24" className="w-7 h-7 text-cyan-400">
                    <path
                      fill="currentColor"
                      d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
                    />
                  </svg>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-1.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex flex-col items-center">
                  {renderEllipseSVG(paramsIn.psiDeg, paramsIn.chiDeg, S_in[0], 'text-cyan-400')}
                  <span className="text-[8px] font-mono text-cyan-400 mt-1">
                    {paramsIn.psiDeg.toFixed(0)}° / P={paramsIn.P.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* BEAM GAP 1 */}
              <div className="flex-1 flex justify-center text-[10px] text-teal/40 font-mono tracking-widest select-none">
                »
              </div>

              {/* STAGE 2: ROTATOR 1 */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tighter">
                  {t('att_rotator_1') || 'Rotator 1'}
                </span>
                <div className="w-14 h-14 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-full flex items-center justify-center shadow relative group">
                  {/* Rotating mechanical dial */}
                  <motion.div
                    className="absolute w-12 h-12 rounded-full border border-teal/20 flex items-center justify-center"
                    animate={{ rotate: alpha1 }}
                    transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                  >
                    <div className="w-full h-[2px] bg-gradient-to-r from-teal-500 to-transparent" />
                    <div className="absolute top-1.5 w-1 h-1 rounded-full bg-teal" />
                  </motion.div>
                  <span className="absolute text-[8px] font-bold font-mono text-teal pointer-events-none">
                    {alpha1.toFixed(0)}°
                  </span>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-1.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex flex-col items-center">
                  {renderEllipseSVG(
                    paramsAfterM1.psiDeg,
                    paramsAfterM1.chiDeg,
                    S_after_m1[0],
                    'text-teal'
                  )}
                  <span className="text-[8px] font-mono text-teal mt-1">
                    {alpha1.toFixed(0)}° (Lin)
                  </span>
                </div>
              </div>

              {/* BEAM GAP 2 */}
              <div className="flex-1 flex justify-center text-[10px] text-teal/40 font-mono tracking-widest select-none">
                »
              </div>

              {/* STAGE 3: ROTATOR 2 */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tighter">
                  Rotator 2 (α₂)
                </span>
                <div className="w-14 h-14 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-full flex items-center justify-center shadow relative group">
                  {/* Rotating mechanical dial */}
                  <motion.div
                    className="absolute w-12 h-12 rounded-full border border-teal/20 flex items-center justify-center"
                    animate={{ rotate: alpha2 }}
                    transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                  >
                    <div className="w-full h-[2px] bg-gradient-to-r from-emerald-500 to-transparent" />
                    <div className="absolute top-1.5 w-1 h-1 rounded-full bg-emerald-500" />
                  </motion.div>
                  <span className="absolute text-[8px] font-bold font-mono text-emerald-500 pointer-events-none">
                    {alpha2.toFixed(0)}°
                  </span>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-1.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex flex-col items-center">
                  {renderEllipseSVG(
                    paramsAfterM2.psiDeg,
                    paramsAfterM2.chiDeg,
                    S_after_m2[0],
                    'text-emerald-400'
                  )}
                  <span className="text-[8px] font-mono text-emerald-400 mt-1">
                    {alpha2.toFixed(0)}° (Lin)
                  </span>
                </div>
              </div>

              {/* BEAM GAP 3 */}
              <div className="flex-1 flex justify-center text-[10px] text-teal/40 font-mono tracking-widest select-none">
                »
              </div>

              {/* STAGE 4: DETECTOR */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-[9px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tighter">
                  {t('att_detector') || 'Detector'}
                </span>
                <div className="w-14 h-14 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-lg flex items-center justify-center shadow">
                  <svg viewBox="0 0 24 24" className="w-7 h-7 text-rose-500">
                    <path
                      fill="currentColor"
                      d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
                    />
                  </svg>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-1.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex flex-col items-center">
                  {renderEllipseSVG(paramsOut.psiDeg, paramsOut.chiDeg, S_out[0], 'text-rose-500')}
                  <span className="text-[8px] font-mono text-rose-500 mt-1">
                    {detectorType === 'sensitive'
                      ? `${targetOutputAzimuth.toFixed(0)}°`
                      : t('att_intensity') || 'Power'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[10px] text-dusty-500 dark:text-midnight-500 text-center italic mt-2">
            {t('att_optical_ex_help')}
          </p>
        </div>
      </div>

      {/* SECTION 2: OUTPUT METRICS & RESULTS WIDGETS */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
        {/* 2.1 POWER & ATTENUATION INDICATOR */}
        <div className="xl:col-span-1 bg-teal/5 dark:bg-teal/10 p-5 rounded-xl border border-teal/20 shadow-sm flex flex-col gap-4">
          <div className="flex justify-between items-center pb-2 border-b border-teal/20">
            <h3 className="text-[10px] font-bold text-teal uppercase tracking-widest flex items-center gap-2">
              <Activity className="w-3.5 h-3.5" />
              {t('att_attenuation_label') || 'Output Attenuation'}
            </h3>
            <span className="text-[8px] font-mono text-teal/60 border border-teal/20 px-1.5 py-0.5 rounded bg-teal/5 uppercase">
              ± RMS uncertainty
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {/* Transmission Percentage */}
            <div className="flex flex-col border-b border-teal/10 pb-3">
              <span className="text-[9px] text-teal/70 uppercase">
                {t('lbl_transmission_pct') || 'Transmission (%)'}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-mono font-bold text-teal">
                  {(liveUncertainty.nominalIntensity * 100).toFixed(2)} %
                </span>
                <span className="text-sm font-mono font-bold text-teal/70">
                  ± {(liveUncertainty.totalError * 100).toFixed(2)} %
                </span>
              </div>
              <div className="text-[10px] font-mono text-teal/50 mt-0.5">
                Interval: [{(liveUncertainty.minIntensity * 100).toFixed(2)}% —{' '}
                {(liveUncertainty.maxIntensity * 100).toFixed(2)}%]
              </div>
            </div>

            {/* Attenuation in dB */}
            <div className="flex flex-col border-b border-teal/10 pb-3">
              <span className="text-[9px] text-teal/70 uppercase">
                {t('lbl_attenuation_db') || 'Attenuation (dB)'}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-mono font-bold text-teal">
                  {liveUncertainty.dbValue.toFixed(2)} dB
                </span>
                <span className="text-sm font-mono font-bold text-teal/70">
                  ± {liveUncertainty.dbError.toFixed(2)} dB
                </span>
              </div>
              <div className="text-[10px] font-mono text-teal/50 mt-0.5">
                Interval: [{(liveUncertainty.dbValue - liveUncertainty.dbError).toFixed(2)} dB —{' '}
                {(liveUncertainty.dbValue + liveUncertainty.dbError).toFixed(2)} dB]
              </div>
            </div>

            {/* Normalized Intensity */}
            <div className="flex flex-col">
              <span className="text-[9px] text-teal/70 uppercase">
                {t('att_output_intensity') || 'Normalized Power (I_out/I_in)'}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-mono font-bold text-teal">
                  {liveUncertainty.nominalIntensity.toFixed(5)}
                </span>
                <span className="text-xs font-mono text-teal/70">
                  ± {liveUncertainty.totalError.toFixed(5)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2.2 FINAL POLARIZATION PARAMETERS (STOKES + ELLIPSE METRICS) */}
        <div className="xl:col-span-2 bg-dusty-800 dark:bg-midnight-800 p-5 rounded-xl border border-dusty-600 dark:border-midnight-600 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center pb-2 border-b border-dusty-700 dark:border-midnight-700 mb-4">
            <h3 className="text-[10px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-widest flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" />
              {t('att_output_metrics_title') || 'Output Polarization Metrics'}
            </h3>
            <span className="text-[9px] font-mono text-dusty-500 dark:text-midnight-500">
              Stokes Formalism representation
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
            {/* Stokes parameters widget */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold text-teal uppercase tracking-widest">
                Stokes Vector (S_out)
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-2.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex justify-between">
                  <span className="text-dusty-500 dark:text-midnight-500">S₀ (Total):</span>
                  <span className="font-bold text-dusty-200 dark:text-midnight-200">
                    {S_out[0].toFixed(4)}
                  </span>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-2.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex justify-between">
                  <span className="text-dusty-500 dark:text-midnight-500">S₁ (Lin H/V):</span>
                  <span className="font-bold text-dusty-200 dark:text-midnight-200">
                    {S_out[1].toFixed(4)}
                  </span>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-2.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex justify-between">
                  <span className="text-dusty-500 dark:text-midnight-500">S₂ (Lin ±45°):</span>
                  <span className="font-bold text-dusty-200 dark:text-midnight-200">
                    {S_out[2].toFixed(4)}
                  </span>
                </div>
                <div className="bg-dusty-900/60 dark:bg-midnight-900/60 p-2.5 rounded border border-dusty-700 dark:border-midnight-700/50 flex justify-between">
                  <span className="text-dusty-500 dark:text-midnight-500">S₃ (Circ R/L):</span>
                  <span className="font-bold text-dusty-200 dark:text-midnight-200">
                    {S_out[3].toFixed(4)}
                  </span>
                </div>
              </div>

              {/* Progress bar of Stokes component intensities */}
              <div className="flex h-2 w-full rounded bg-dusty-700 dark:bg-midnight-700 overflow-hidden mt-1">
                <div
                  style={{
                    width: `${Math.max(0, Math.min(100, (Math.abs(S_out[1]) / (S_out[0] || 1)) * 100))}%`,
                  }}
                  className="bg-cyan-500"
                  title="Linear H/V"
                />
                <div
                  style={{
                    width: `${Math.max(0, Math.min(100, (Math.abs(S_out[2]) / (S_out[0] || 1)) * 100))}%`,
                  }}
                  className="bg-teal-500"
                  title="Linear ±45°"
                />
                <div
                  style={{
                    width: `${Math.max(0, Math.min(100, (Math.abs(S_out[3]) / (S_out[0] || 1)) * 100))}%`,
                  }}
                  className="bg-rose-500"
                  title="Circular R/L"
                />
              </div>
              <div className="flex justify-between text-[8px] font-mono text-dusty-500 dark:text-midnight-500">
                <span className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                  S₁ component
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                  S₂ component
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  S₃ component
                </span>
              </div>
            </div>

            {/* Ellipse geometric parameter results */}
            <div className="flex flex-col gap-3 justify-between">
              <div>
                <span className="text-[10px] font-bold text-teal uppercase tracking-widest block mb-2">
                  {t('att_geom_params') || 'Geometric Parameters'}
                </span>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-dusty-700/30 dark:border-midnight-700/30">
                    <span className="text-dusty-400 dark:text-midnight-400">
                      {t('att_degree_pol') || 'Degree of Polarization (P)'}
                    </span>
                    <span className="font-mono font-bold text-dusty-200 dark:text-midnight-200">
                      {(paramsOut.P * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-dusty-700/30 dark:border-midnight-700/30">
                    <span className="text-dusty-400 dark:text-midnight-400">
                      {t('att_ellipse_azimuth') || 'Ellipse Azimuth (ψ)'}
                    </span>
                    <span className="font-mono font-bold text-dusty-200 dark:text-midnight-200">
                      {paramsOut.psiDeg.toFixed(1)}°
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-dusty-700/30 dark:border-midnight-700/30">
                    <span className="text-dusty-400 dark:text-midnight-400">
                      {t('att_ellipticity_angle') || 'Ellipticity Angle (χ)'}
                    </span>
                    <span className="font-mono font-bold text-dusty-200 dark:text-midnight-200">
                      {paramsOut.chiDeg.toFixed(1)}°
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-dusty-400 dark:text-midnight-400">
                      {t('att_axis_ratio') || 'Axis Ratio (b/a)'}
                    </span>
                    <span className="font-mono font-bold text-dusty-200 dark:text-midnight-200">
                      {paramsOut.ellipticityRatio.toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>

              {/* High sensitivity alert widget */}
              {liveUncertainty.errorPercent > 10 && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-lg text-[10px] leading-snug">
                  <span className="font-bold uppercase tracking-wider block">
                    {t('att_high_sens_alert') || '⚠️ High Mechanical Sensitivity:'}
                  </span>
                  <p>
                    {t('att_high_sens_desc', {
                      tol: angleTolerance,
                      err: liveUncertainty.errorPercent.toFixed(1),
                    })}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
