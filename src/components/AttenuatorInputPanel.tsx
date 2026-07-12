import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, Settings2, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { FormSection, RadioGroup } from './SettingsControls';
import { AppInput } from './ui/AppInput';
import { AppButton } from './ui/AppButton';

export interface AttenuatorInputPanelProps {
  freqTarget: number;
  setFreqTarget: (val: number) => void;
  freqBandwidth: number;
  setFreqBandwidth: (val: number) => void;

  inputPolMode: 'unpolarized' | 'partially_polarized' | 'fully_polarized';
  setInputPolMode: (val: 'unpolarized' | 'partially_polarized' | 'fully_polarized') => void;

  unpolIntensity: number;
  setUnpolIntensity: (val: number) => void;

  stokes: { s0: number; s1: number; s2: number; s3: number };
  setStokes: (val: any) => void;

  fullyPol: { intensity: number; azimuth: number; ellipticity: number };
  setFullyPol: (val: any) => void;

  parPolSubMode: 'parameterized' | 'absolute' | 'normalized';
  setParPolSubMode: (val: 'parameterized' | 'absolute' | 'normalized') => void;

  targetMetricValue: number;
  setTargetMetricValue: (val: number) => void;

  referenceMode: 'input' | 'parallel';
  setReferenceMode: (val: 'input' | 'parallel') => void;

  detectorType: 'sensitive' | 'insensitive';
  setDetectorType: (val: 'sensitive' | 'insensitive') => void;

  targetOutputAzimuth: number;
  setTargetOutputAzimuth: (val: number) => void;

  onCalculateOptimizer: () => void;
  disabledOptimizer: boolean;

  alpha1: number;
  setAlpha1: (val: number) => void;
  alpha2: number;
  setAlpha2: (val: number) => void;

  isFreqAlt: boolean;
  setIsFreqAlt: (val: boolean) => void;
  isIntensityAlt: boolean;
  setIsIntensityAlt: (val: boolean) => void;
  isSolverAlt: boolean;
  setIsSolverAlt: (val: boolean) => void;
  isManualAlt: boolean;
  setIsManualAlt: (val: boolean) => void;
  isEllipticityAlt: boolean;
  setIsEllipticityAlt: (val: boolean) => void;
  isAzimuthAlt: boolean;
  setIsAzimuthAlt: (val: boolean) => void;

  onCalculateDirect: () => void;
  angleTolerance: number;
  setAngleTolerance: (val: number) => void;
  intensityNoise: number;
  setIntensityNoise: (val: number) => void;

  // v2 Interface state and handlers
  activeInterfaceMode: 'v1' | 'v2';
  setActiveInterfaceMode: (mode: 'v1' | 'v2') => void;
  useCaseScenario: 'tds_pca' | 'golay_monochrom' | 'golay_thermal';
  setUseCaseScenario: (scenario: 'tds_pca' | 'golay_monochrom' | 'golay_thermal') => void;
  attenuationDisplayMode: 'absolute' | 'relative';
  setAttenuationDisplayMode: (val: 'absolute' | 'relative') => void;
  pcaConfigMode: 'horizontal' | 'vertical' | 'custom';
  setPcaConfigMode: (mode: 'horizontal' | 'vertical' | 'custom') => void;
  customEmitterAngle: number;
  setCustomEmitterAngle: (val: number) => void;
  customDetectorAngle: number;
  setCustomDetectorAngle: (val: number) => void;
  recalculateFromTarget: (targetAtt: number, targetAz: number) => Promise<void>;
  recalculateFromManual: (a1: number, a2: number) => Promise<void>;
}

export const AttenuatorInputPanel: React.FC<AttenuatorInputPanelProps> = ({
  freqTarget,
  setFreqTarget,
  freqBandwidth,
  setFreqBandwidth,
  inputPolMode,
  setInputPolMode,
  unpolIntensity,
  setUnpolIntensity,
  stokes,
  setStokes,
  fullyPol,
  setFullyPol,
  parPolSubMode,
  setParPolSubMode,
  targetMetricValue,
  setTargetMetricValue,
  referenceMode,
  setReferenceMode,
  detectorType,
  setDetectorType,
  targetOutputAzimuth,
  setTargetOutputAzimuth,
  onCalculateOptimizer,
  disabledOptimizer,
  alpha1,
  setAlpha1,
  alpha2,
  setAlpha2,
  isFreqAlt,
  setIsFreqAlt,
  isIntensityAlt,
  setIsIntensityAlt,
  isSolverAlt,
  setIsSolverAlt,
  isManualAlt,
  setIsManualAlt,
  isEllipticityAlt,
  setIsEllipticityAlt,
  isAzimuthAlt,
  setIsAzimuthAlt,
  onCalculateDirect,
  angleTolerance,
  setAngleTolerance,
  intensityNoise,
  setIntensityNoise,
  activeInterfaceMode,
  setActiveInterfaceMode,
  useCaseScenario,
  setUseCaseScenario,
  pcaConfigMode,
  setPcaConfigMode,
  customEmitterAngle,
  setCustomEmitterAngle,
  customDetectorAngle,
  setCustomDetectorAngle,
  recalculateFromTarget,
  recalculateFromManual,
  attenuationDisplayMode,
  setAttenuationDisplayMode,
}) => {
  const { t } = useTranslation();
  const SPEED_OF_LIGHT = 299.792458; // THz * um

  const [showAdvanced, setShowAdvanced] = useState(false);

  // Helpers for display
  const attVal = isSolverAlt
    ? targetMetricValue > 0
      ? 10 * Math.log10(targetMetricValue / 100)
      : -75
    : targetMetricValue;
  const transVal = isSolverAlt ? targetMetricValue : Math.pow(10, targetMetricValue / 10) * 100;
  const secondaryDisplay = isSolverAlt ? `${attVal.toFixed(2)} dB` : `${transVal.toFixed(4)} %`;

  const wrapAngle = (a: number) => ((a % 360) + 360) % 360;
  const wrapRad = (r: number) => ((r % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

  const sPol = Math.sqrt(stokes.s1 ** 2 + stokes.s2 ** 2 + stokes.s3 ** 2);
  const pVal = stokes.s0 > 0 ? sPol / stokes.s0 : 0;
  const isPhysicallyInvalid = pVal > 1.0001;
  const psiDeg = 0.5 * Math.atan2(stokes.s2, stokes.s1) * (180 / Math.PI);
  const chiDeg =
    sPol > 0 ? 0.5 * Math.asin(Math.min(1, Math.max(-1, stokes.s3 / sPol))) * (180 / Math.PI) : 0;

  const updateParameterized = (newS0: number, newP: number, newPsi: number, newChi: number) => {
    const sp = newS0 * newP;
    const psiRad2 = 2 * newPsi * (Math.PI / 180);
    const chiRad2 = 2 * newChi * (Math.PI / 180);
    setStokes({
      s0: newS0,
      s1: sp * Math.cos(psiRad2) * Math.cos(chiRad2),
      s2: sp * Math.sin(psiRad2) * Math.cos(chiRad2),
      s3: sp * Math.sin(chiRad2),
    });
  };

  // Rendering v2 interface
  if (activeInterfaceMode === 'v2') {
    return (
      <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm flex flex-col h-full overflow-hidden transition-colors duration-300">
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-5 sm:gap-6 styled-scrollbar">
          {/* SECTION 1: SPECTRAL BAND & SCENARIO */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50">
              <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
                <Settings2 size={13} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                {t('att_spectral_band_scenario') || 'Spectral Band & Scenario'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AppInput
                label={t('att_cent_freq') || 'Central Freq.'}
                value={isFreqAlt ? SPEED_OF_LIGHT / freqTarget : freqTarget}
                onChange={(v) => setFreqTarget(isFreqAlt ? SPEED_OF_LIGHT / v : v)}
                unit={isFreqAlt ? 'µm' : 'THz'}
                onUnitChange={() => setIsFreqAlt(!isFreqAlt)}
                isAltUnit={isFreqAlt}
                min={0.1}
                max={10.0}
                altMin={30}
                altMax={3000}
                step={0.05}
                altStep={10}
                precision={2}
                altPrecision={1}
                helperText={t('att_cent_freq_help') || 'Operating central frequency'}
              />
              <AppInput
                label={t('att_bandwidth') || 'Bandwidth'}
                value={
                  isFreqAlt
                    ? SPEED_OF_LIGHT / (freqTarget - freqBandwidth / 2) -
                      SPEED_OF_LIGHT / (freqTarget + freqBandwidth / 2)
                    : freqBandwidth
                }
                onChange={(v) => {
                  if (isFreqAlt) {
                    const L = SPEED_OF_LIGHT / freqTarget;
                    const L1 = L - v / 2;
                    const L2 = L + v / 2;
                    if (L1 > 0) {
                       setFreqBandwidth(SPEED_OF_LIGHT / L1 - SPEED_OF_LIGHT / L2);
                    }
                  } else {
                    setFreqBandwidth(v);
                  }
                }}
                unit={isFreqAlt ? 'µm' : 'THz'}
                onUnitChange={() => setIsFreqAlt(!isFreqAlt)}
                isAltUnit={isFreqAlt}
                min={0.01}
                max={2.0}
                altMin={0.1}
                altMax={400}
                step={0.01}
                altStep={0.1}
                precision={2}
                altPrecision={1}
                helperText={t('att_bandwidth_help') || 'Integration window width'}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase">
                {t('att_use_case_scenario') || 'Attenuator Use Case Scenario'}
              </label>
              <select
                value={useCaseScenario}
                onChange={(e) => setUseCaseScenario(e.target.value as any)}
                className="w-full bg-dusty-900 dark:bg-midnight-900 border border-dusty-600 dark:border-midnight-600 text-dusty-100 dark:text-midnight-100 rounded-lg p-2 text-xs font-semibold focus:outline-none focus:border-teal"
              >
                <option value="tds_pca">{t('att_scenario_tds_pca') || 'THz-TDS with PCA Detector (Polarization Sensitive)'}</option>
                <option value="golay_monochrom">{t('att_scenario_golay_monochrom') || 'Golay Cell with Monochromatic Source'}</option>
                <option value="golay_thermal">{t('att_scenario_golay_thermal') || 'Golay Cell with Thermal (Depolarized) Source'}</option>
              </select>
            </div>
          </div>

          {/* SECTION 2: TARGET PARAMETERS (SOLVER) */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50">
              <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
                <Settings2 size={13} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                {t('att_solver_options') || 'Target Settings (Solver Mode)'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AppInput
                label={t('att_goal_atten') || 'Target Attenuation'}
                value={targetMetricValue}
                onChange={(v) => {
                  setTargetMetricValue(v);
                  recalculateFromTarget(v, targetOutputAzimuth);
                }}
                unit={isSolverAlt ? '%' : 'dB'}
                onUnitChange={() => {
                  if (isSolverAlt) {
                    const nextDb =
                      targetMetricValue > 0 ? 10 * Math.log10(targetMetricValue / 100) : -75;
                    setTargetMetricValue(Number(nextDb.toFixed(2)));
                    setIsSolverAlt(false);
                    recalculateFromTarget(nextDb, targetOutputAzimuth);
                  } else {
                    const nextPct = Math.pow(10, targetMetricValue / 10) * 100;
                    setTargetMetricValue(Number(nextPct.toFixed(4)));
                    setIsSolverAlt(true);
                    recalculateFromTarget(nextPct, targetOutputAzimuth);
                  }
                }}
                isAltUnit={isSolverAlt}
                min={isSolverAlt ? 0.0001 : -75}
                max={isSolverAlt ? 100.0 : 0}
                step={isSolverAlt ? 0.01 : 0.1}
                precision={isSolverAlt ? 4 : 2}
                hideSliderToggle={true}
                helperText={`Secondary: ${secondaryDisplay}`}
              />
              <AppInput
                label={t('att_exit_azimuth_wgp2') || 'Exit Azimuth (WGP2)'}
                value={isAzimuthAlt ? targetOutputAzimuth * (Math.PI / 180) : targetOutputAzimuth}
                onChange={(v: number) => {
                  const deg = isAzimuthAlt ? v * (180 / Math.PI) : v;
                  setTargetOutputAzimuth(deg);
                  recalculateFromTarget(targetMetricValue, deg);
                }}
                unit={isAzimuthAlt ? 'rad' : 'deg'}
                onUnitChange={() => setIsAzimuthAlt(!isAzimuthAlt)}
                isAltUnit={isAzimuthAlt}
                min={-90}
                max={90}
                altMin={-1.571}
                altMax={1.571}
                step={0.5}
                altStep={0.01}
                precision={1}
                altPrecision={3}
                helperText={t('att_target_azimuth_help') || 'Desired exit beam polarization axis'}
              />
            </div>
          </div>          {/* SECTION 3: MANUAL CONTROLS (DIRECT MODE) */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50">
              <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
                <Settings2 size={13} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                {t('att_manual_controls') || 'Manual Rotator Angles'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AppInput
                label={t('att_rotator_1') || 'WGP1 Angle (α₁)'}
                value={isManualAlt ? wrapRad(alpha1 * (Math.PI / 180)) : wrapAngle(alpha1)}
                onChange={(v) => {
                  const deg = isManualAlt ? v * (180 / Math.PI) : v;
                  const wrapped = wrapAngle(deg);
                  setAlpha1(wrapped);
                  recalculateFromManual(wrapped, alpha2);
                }}
                unit={isManualAlt ? 'rad' : 'deg'}
                onUnitChange={() => setIsManualAlt(!isManualAlt)}
                isAltUnit={isManualAlt}
                min={0}
                max={180}
                step={0.5}
                precision={1}
                hideSliderToggle={true}
                helperText={t('att_rotator_1_help') || 'Attenuation control polarizer'}
              />
              <AppInput
                label={t('att_rotator_2') || 'WGP2 Angle (α₂)'}
                value={isManualAlt ? wrapRad(alpha2 * (Math.PI / 180)) : wrapAngle(alpha2)}
                onChange={(v) => {
                  const deg = isManualAlt ? v * (180 / Math.PI) : v;
                  const wrapped = wrapAngle(deg);
                  setAlpha2(wrapped);
                  recalculateFromManual(alpha1, wrapped);
                }}
                unit={isManualAlt ? 'rad' : 'deg'}
                onUnitChange={() => setIsManualAlt(!isManualAlt)}
                isAltUnit={isManualAlt}
                min={0}
                max={180}
                step={0.5}
                precision={1}
                hideSliderToggle={true}
                helperText={t('att_rotator_2_help') || 'Exit polarization polarizer'}
              />
            </div>
          </div>

          {/* SECTION 4: ADVANCED SETUP */}
          <div className="flex flex-col border border-dusty-700 dark:border-midnight-700 rounded-lg p-2 bg-dusty-900/20 dark:bg-midnight-900/20">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex justify-between items-center w-full px-2 py-1.5 text-xs font-bold text-dusty-300 hover:text-white uppercase transition-colors"
            >
              <span>{t('att_advanced_setup') || 'Advanced Setup'}</span>
              {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {showAdvanced && (
              <div className="flex flex-col gap-4 px-2 py-3 mt-2 border-t border-dusty-700 dark:border-midnight-700 text-xs animate-in fade-in duration-300">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-dusty-400 uppercase">
                    {t('att_pca_antenna_config') || 'PCA Antenna Configuration'}
                  </label>
                  <select
                    value={pcaConfigMode}
                    onChange={(e) => setPcaConfigMode(e.target.value as any)}
                    className="w-full bg-dusty-900 dark:bg-midnight-900 border border-dusty-600 dark:border-midnight-600 text-dusty-100 dark:text-midnight-100 rounded-lg p-1.5 text-xs font-semibold focus:outline-none"
                  >
                    <option value="horizontal">{t('att_pca_horiz') || 'Co-polarized Horizontal (0°)'}</option>
                    <option value="vertical">{t('att_pca_vert') || 'Co-polarized Vertical (90°)'}</option>
                    <option value="custom">{t('att_pca_custom') || 'Custom (Independent Rotations)'}</option>
                  </select>
                </div>

                {pcaConfigMode === 'custom' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-2 bg-dusty-900/40 rounded-lg">
                    <AppInput
                      label={t('att_emitter_axis') || 'Emitter Axis'}
                      value={customEmitterAngle}
                      onChange={(v) => {
                        setCustomEmitterAngle(v);
                        recalculateFromTarget(targetMetricValue, targetOutputAzimuth);
                      }}
                      unit="deg"
                      min={-180}
                      max={180}
                      step={1}
                      precision={1}
                    />
                    <AppInput
                      label={t('att_pca_detector_axis') || 'PCA Detector Axis'}
                      value={customDetectorAngle}
                      onChange={(v) => {
                        setCustomDetectorAngle(v);
                        recalculateFromTarget(targetMetricValue, targetOutputAzimuth);
                      }}
                      unit="deg"
                      min={-180}
                      max={180}
                      step={1}
                      precision={1}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <AppInput
                    label={t('att_rotator_tol') || 'Angle Tolerance'}
                    value={angleTolerance}
                    onChange={setAngleTolerance}
                    unit="deg"
                    min={0.0}
                    max={2.0}
                    step={0.05}
                    precision={2}
                  />
                  <AppInput
                    label={t('att_source_fluct') || 'Source Fluctuations'}
                    value={intensityNoise}
                    onChange={setIntensityNoise}
                    unit="%"
                    min={0.0}
                    max={10.0}
                    step={0.1}
                    precision={1}
                  />
                </div>

                {/* Hidden / Internal Toggle to switch UI versions */}
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-dusty-700/50">
                  <span className="text-[10px] text-dusty-500 uppercase">{t('att_legacy_interface') || 'Legacy Interface (v1)'}</span>
                  <button
                    onClick={() => setActiveInterfaceMode('v1')}
                    className="px-3 py-1 bg-dusty-700 hover:bg-dusty-600 text-[10px] font-bold text-teal rounded-lg transition-colors border border-dusty-600/50 uppercase"
                  >
                    {t('att_switch_to_legacy') || 'Switch to Legacy Mode'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fallback to legacy v1 interface
  return (
    <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm flex flex-col h-full overflow-hidden transition-colors duration-300">
      <div className="flex justify-between items-center px-4 py-2 border-b border-dusty-700 bg-dusty-900/10">
        <span className="text-[10px] text-teal font-bold uppercase tracking-wider">{t('att_legacy_interface_mode') || 'Legacy Interface Mode'}</span>
        <button
          onClick={() => setActiveInterfaceMode('v2')}
          className="px-2.5 py-1 bg-teal hover:bg-teal-600 text-white text-[9px] font-bold rounded transition-colors uppercase"
        >
          {t('att_activate_v2_ui') || 'Activate v2 UI'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col gap-4 sm:gap-6">
        {/* BLOCK 1: HARDWARE SETTINGS & BANDWIDTH */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center gap-2 mb-1 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50">
            <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
              <Settings2 size={13} />
            </div>
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
              {t('att_frequency_bandwidth')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AppInput
              label={t('att_cent_freq') || 'Cent. Freq.'}
              value={isFreqAlt ? SPEED_OF_LIGHT / freqTarget : freqTarget}
              onChange={(v) => setFreqTarget(isFreqAlt ? SPEED_OF_LIGHT / v : v)}
              unit={isFreqAlt ? 'µm' : 'THz'}
              onUnitChange={() => setIsFreqAlt(!isFreqAlt)}
              isAltUnit={isFreqAlt}
              min={0.1}
              max={10.0}
              altMin={30}
              altMax={3000}
              step={0.05}
              altStep={10}
              precision={2}
              altPrecision={1}
              helperText="Operating central frequency"
            />
            <AppInput
              label="Bandwidth"
              value={
                isFreqAlt
                  ? SPEED_OF_LIGHT / (freqTarget - freqBandwidth / 2) -
                    SPEED_OF_LIGHT / (freqTarget + freqBandwidth / 2)
                  : freqBandwidth
              }
              onChange={(v) => {
                if (isFreqAlt) {
                  const L = SPEED_OF_LIGHT / freqTarget;
                  const L1 = L - v / 2;
                  const L2 = L + v / 2;
                  if (L1 > 0) {
                    setFreqBandwidth(SPEED_OF_LIGHT / L1 - SPEED_OF_LIGHT / L2);
                  }
                } else {
                  setFreqBandwidth(v);
                }
              }}
              unit={isFreqAlt ? 'µm' : 'THz'}
              onUnitChange={() => setIsFreqAlt(!isFreqAlt)}
              isAltUnit={isFreqAlt}
              min={0.01}
              max={1.0}
              altMin={0.1}
              altMax={200}
              step={0.01}
              altStep={0.1}
              precision={2}
              altPrecision={1}
              helperText="Analysis window width"
            />
          </div>
        </div>

        {/* BLOCK 2: INPUT BEAM STATE */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center justify-between mb-1 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
                <Settings2 size={13} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
                {t('att_source_pol')}
              </h3>
            </div>
            <div className="group relative">
              <HelpCircle
                size={14}
                className="text-dusty-400 cursor-help hover:text-teal transition-colors"
              />
              <div className="absolute right-0 top-6 w-72 p-3 bg-midnight-900 border border-midnight-600 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 text-[11px] text-dusty-300 leading-relaxed pointer-events-none">
                <p className="font-bold mb-1 text-dusty-100 uppercase underline decoration-teal/30">
                  Stokes Vector (S):
                </p>
                <ul className="list-disc pl-4 space-y-1 mb-2">
                  <li>
                    <span className="text-teal font-medium">S₀:</span> Total intensity.
                  </li>
                  <li>
                    <span className="text-teal font-medium">S₁:</span> Lin. H(+) vs V(-) (range
                    ±S₀).
                  </li>
                  <li>
                    <span className="text-teal font-medium">S₂:</span> Lin. +45°(+) vs -45°(-)
                    (range ±S₀).
                  </li>
                  <li>
                    <span className="text-teal font-medium">S₃:</span> Right(+) vs Left(-) circular
                    (range ±S₀).
                  </li>
                </ul>
                <p className="font-bold mb-1 text-dusty-100 uppercase underline decoration-teal/30">
                  Sub-modes:
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    <span className="text-teal font-medium">Parameterized:</span> Input P (0-1), ψ
                    (-90..90°), and χ (-45..45°).
                  </li>
                  <li>
                    <span className="text-teal font-medium">Absolute:</span> Direct input of S
                    parameters in intensity units.
                  </li>
                  <li>
                    <span className="text-teal font-medium">Normalized:</span> Input dimensionless
                    sᵢ = Sᵢ/S₀ (range -1..1).
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <FormSection title={t('att_pol_category') || 'Polarization Category'}>
            <RadioGroup
              value={inputPolMode}
              onChange={setInputPolMode as any}
              options={[
                { value: 'unpolarized', label: t('att_unpolarized') || 'Unpolarized' },
                { value: 'fully_polarized', label: t('att_fully') || 'Fully' },
                { value: 'partially_polarized', label: t('att_partial') || 'Partial' },
              ]}
              layout="horizontal"
            />
          </FormSection>

          {isPhysicallyInvalid && inputPolMode === 'partially_polarized' && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 text-[11px] flex gap-2 animate-in fade-in slide-in-from-top-1">
              <HelpCircle size={14} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold uppercase mb-1">
                  {t('lbl_phys_violation') || 'Physical Constraint Violation'}
                </p>
                <p>{t('lbl_phys_violation_desc', { p: pVal.toFixed(2) })}</p>
              </div>
            </div>
          )}

          {inputPolMode === 'unpolarized' && (
            <AppInput
              label={t('att_intensity') || 'Intensity'}
              value={isIntensityAlt ? unpolIntensity * 0.1 : unpolIntensity}
              onChange={(v) => setUnpolIntensity(isIntensityAlt ? v * 10 : v)}
              unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
              onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
              isAltUnit={isIntensityAlt}
              min={1e-8}
              max={1000000}
              altMin={1e-9}
              altMax={100000}
              step={0.1}
              altStep={0.01}
              precision={1}
              altPrecision={2}
              helperText={t('att_intensity_help') || 'Source scalar intensity'}
            />
          )}

          {inputPolMode === 'partially_polarized' && (
            <div className="flex flex-col gap-4 p-3 bg-dusty-900/40 dark:bg-midnight-900/40 rounded-lg border-l-2 border-l-teal border-y border-r border-dusty-700/50 dark:border-midnight-700/50 shadow-inner">
              <div className="text-[10px] font-bold text-teal uppercase tracking-widest mb-1 opacity-80">
                {t('att_sub_mode') || 'Sub-Mode Selection'}
              </div>
              <RadioGroup
                value={parPolSubMode}
                onChange={(val: any) => setParPolSubMode(val)}
                options={[
                  { value: 'parameterized', label: t('att_sub_mode_params') || 'Params' },
                  { value: 'absolute', label: t('att_sub_mode_absolute') || 'Absolute' },
                  { value: 'normalized', label: t('att_sub_mode_normalized') || 'Norm.' },
                ]}
                size="sm"
              />

              {parPolSubMode === 'parameterized' && (
                <div className="grid grid-cols-1 gap-3">
                  <AppInput
                    label={t('att_total_int') || 'Total Int. (S0)'}
                    value={isIntensityAlt ? stokes.s0 * 0.1 : stokes.s0}
                    onChange={(v) =>
                      updateParameterized(isIntensityAlt ? v * 10 : v, pVal, psiDeg, chiDeg)
                    }
                    unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                    onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                    isAltUnit={isIntensityAlt}
                    step={0.1}
                    altStep={0.01}
                    min={1e-8}
                    max={1000000}
                  />
                  <AppInput
                    label={t('att_deg_pol') || 'Deg. of Polarization (P)'}
                    value={pVal}
                    onChange={(v) => updateParameterized(stokes.s0, v, psiDeg, chiDeg)}
                    unit="0..1"
                    min={0}
                    max={1}
                    step={0.01}
                    precision={3}
                    helperText={t('att_deg_pol_help') || 'Proportion of polarized component'}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <AppInput
                      label={t('att_azimuth_psi') || 'Azimuth (ψ)'}
                      value={isAzimuthAlt ? psiDeg * (Math.PI / 180) : psiDeg}
                      onChange={(v) =>
                        updateParameterized(
                          stokes.s0,
                          pVal,
                          isAzimuthAlt ? v * (180 / Math.PI) : v,
                          chiDeg
                        )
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
                    />
                    <AppInput
                      label={t('att_ellipticity_chi') || 'Ellipticity (χ)'}
                      value={isEllipticityAlt ? Math.tan(chiDeg * (Math.PI / 180)) : chiDeg}
                      onChange={(v) =>
                        updateParameterized(
                          stokes.s0,
                          pVal,
                          psiDeg,
                          isEllipticityAlt ? Math.atan(v) * (180 / Math.PI) : v
                        )
                      }
                      unit={isEllipticityAlt ? 'a/b' : 'deg'}
                      onUnitChange={() => setIsEllipticityAlt(!isEllipticityAlt)}
                      isAltUnit={isEllipticityAlt}
                      min={-45}
                      max={45}
                      altMin={-1}
                      altMax={1}
                      step={0.1}
                      altStep={0.001}
                      precision={1}
                      altPrecision={3}
                    />
                  </div>
                </div>
              )}

              {parPolSubMode === 'absolute' && (
                <div className="grid grid-cols-1 gap-3">
                  <AppInput
                    label={t('att_total_int') || 'Total Int. (S0)'}
                    value={isIntensityAlt ? stokes.s0 * 0.1 : stokes.s0}
                    onChange={(v: number) => {
                      const val = isIntensityAlt ? v * 10 : v;
                      setStokes({ ...stokes, s0: Math.max(0, val) });
                    }}
                    unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                    onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                    isAltUnit={isIntensityAlt}
                    step={0.01}
                    altStep={0.01}
                    precision={4}
                    altPrecision={4}
                    min={1e-8}
                    max={1000000}
                    helperText={
                      t('att_total_int_help') ||
                      'Total intensity: polarized + unpolarized components'
                    }
                  />
                  <AppInput
                    label={t('att_lin_hv') || 'Lin. H/V (S1)'}
                    value={isIntensityAlt ? stokes.s1 * 0.1 : stokes.s1}
                    onChange={(v: number) =>
                      setStokes({ ...stokes, s1: isIntensityAlt ? v * 10 : v })
                    }
                    unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                    onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                    isAltUnit={isIntensityAlt}
                    step={0.01}
                    altStep={0.01}
                    min={-stokes.s0}
                    max={stokes.s0}
                    precision={4}
                    altPrecision={4}
                    helperText={
                      t('att_lin_hv_help') || 'Difference between Horiz. and Vert. intensities'
                    }
                  />
                  <AppInput
                    label={t('att_lin_diag') || 'Lin. ±45° (S2)'}
                    value={isIntensityAlt ? stokes.s2 * 0.1 : stokes.s2}
                    onChange={(v: number) =>
                      setStokes({ ...stokes, s2: isIntensityAlt ? v * 10 : v })
                    }
                    unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                    onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                    isAltUnit={isIntensityAlt}
                    step={0.01}
                    altStep={0.01}
                    min={-stokes.s0}
                    max={stokes.s0}
                    precision={4}
                    altPrecision={4}
                    helperText={
                      t('att_lin_diag_help') ||
                      'Difference between Linear +45° and -45° intensities'
                    }
                  />
                  <AppInput
                    label={t('att_circ_rl') || 'Circ. R/L (S3)'}
                    value={isIntensityAlt ? stokes.s3 * 0.1 : stokes.s3}
                    onChange={(v: number) =>
                      setStokes({ ...stokes, s3: isIntensityAlt ? v * 10 : v })
                    }
                    unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                    onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                    isAltUnit={isIntensityAlt}
                    step={0.01}
                    altStep={0.01}
                    min={-stokes.s0}
                    max={stokes.s0}
                    precision={4}
                    altPrecision={4}
                    helperText={
                      t('att_circ_rl_help') ||
                      'Difference between Right and Left circular intensities'
                    }
                  />
                </div>
              )}

              {parPolSubMode === 'normalized' && (
                <div className="grid grid-cols-1 gap-3">
                  <AppInput
                    label={t('att_total_int') || 'Total Int. (S0)'}
                    value={isIntensityAlt ? stokes.s0 * 0.1 : stokes.s0}
                    onChange={(v) => setStokes({ ...stokes, s0: isIntensityAlt ? v * 10 : v })}
                    unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                    onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                    isAltUnit={isIntensityAlt}
                    step={0.01}
                    altStep={0.01}
                    precision={4}
                    altPrecision={4}
                    min={1e-8}
                    max={1000000}
                  />
                  <div className="grid grid-cols-1 gap-2">
                    <AppInput
                      label={t('att_norm_s1') || 'Norm. s1'}
                      value={stokes.s0 > 0 ? stokes.s1 / stokes.s0 : 0}
                      onChange={(v) => setStokes({ ...stokes, s1: v * stokes.s0 })}
                      unit="-1..1"
                      min={-1}
                      max={1}
                      step={0.01}
                      precision={4}
                    />
                    <AppInput
                      label={t('att_norm_s2') || 'Norm. s2'}
                      value={stokes.s0 > 0 ? stokes.s2 / stokes.s0 : 0}
                      onChange={(v) => setStokes({ ...stokes, s2: v * stokes.s0 })}
                      unit="-1..1"
                      min={-1}
                      max={1}
                      step={0.01}
                      precision={4}
                    />
                    <AppInput
                      label={t('att_norm_s3') || 'Norm. s3'}
                      value={stokes.s0 > 0 ? stokes.s3 / stokes.s0 : 0}
                      onChange={(v) => setStokes({ ...stokes, s3: v * stokes.s0 })}
                      unit="-1..1"
                      min={-1}
                      max={1}
                      step={0.01}
                      precision={4}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {inputPolMode === 'fully_polarized' && (
            <div className="flex flex-col gap-4 p-3 bg-dusty-900/40 dark:bg-midnight-900/40 rounded-lg border-l-2 border-l-teal border-y border-r border-dusty-700/50 dark:border-midnight-700/50 shadow-inner">
              <div className="text-[10px] font-bold text-teal uppercase tracking-widest mb-1 opacity-80">
                {t('lbl_fully_pol_values') || 'Fully Polarized Values'}
              </div>
              <div className="grid grid-cols-1 gap-3">
                <AppInput
                  label={t('att_intensity') || 'Intensity'}
                  value={isIntensityAlt ? fullyPol.intensity * 0.1 : fullyPol.intensity}
                  onChange={(v: number) =>
                    setFullyPol({ ...fullyPol, intensity: isIntensityAlt ? v * 10 : v })
                  }
                  unit={isIntensityAlt ? 'mW/cm²' : 'W/m²'}
                  onUnitChange={() => setIsIntensityAlt(!isIntensityAlt)}
                  isAltUnit={isIntensityAlt}
                  step={0.1}
                  altStep={0.01}
                  min={1e-8}
                  max={1000000}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <AppInput
                    label={t('lbl_az_deg') || 'Azimuth'}
                    value={isAzimuthAlt ? fullyPol.azimuth * (Math.PI / 180) : fullyPol.azimuth}
                    onChange={(v: number) =>
                      setFullyPol({ ...fullyPol, azimuth: isAzimuthAlt ? v * (180 / Math.PI) : v })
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
                    helperText={t('lbl_azimuth_help') || 'Orientation of E-field major axis'}
                  />
                  <AppInput
                    label={t('lbl_ell_ba') || 'Ellipticity'}
                    value={
                      isEllipticityAlt
                        ? Math.tan(fullyPol.ellipticity * (Math.PI / 180))
                        : fullyPol.ellipticity
                    }
                    onChange={(v: number) =>
                      setFullyPol({
                        ...fullyPol,
                        ellipticity: isEllipticityAlt ? Math.atan(v) * (180 / Math.PI) : v,
                      })
                    }
                    unit={isEllipticityAlt ? 'a/b' : 'deg'}
                    onUnitChange={() => setIsEllipticityAlt(!isEllipticityAlt)}
                    isAltUnit={isEllipticityAlt}
                    min={-45}
                    max={45}
                    altMin={-1}
                    altMax={1}
                    step={0.1}
                    altStep={0.001}
                    precision={1}
                    altPrecision={3}
                    helperText={
                      t('lbl_ellipticity_help') || 'χ: 0° is linear, ±45° is circular; or ratio a/b'
                    }
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BLOCK 3: EXPERIMENTAL SETTINGS */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center gap-2 mb-1 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50 mt-1 sm:mt-4">
            <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
              <Settings2 size={13} />
            </div>
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
              {t('att_setup_peculiarities')}
            </h3>
          </div>

          <FormSection title={t('att_ref_level') || 'Reference Level'}>
            <RadioGroup
              value={referenceMode}
              onChange={setReferenceMode as any}
              options={[
                { value: 'input', label: t('att_ref_input') || 'Rel. to Input intensity' },
                { value: 'parallel', label: t('att_ref_parallel') || 'Rel. to Max possible' },
              ]}
              layout="vertical"
            />
          </FormSection>

          <FormSection title={t('att_detector_type') || 'Detector Type'}>
            <RadioGroup
              value={detectorType}
              onChange={setDetectorType as any}
              options={[
                { value: 'sensitive', label: t('att_det_sensitive') || 'Pol. Sensitive (E-field)' },
                {
                  value: 'insensitive',
                  label: t('att_det_insensitive') || 'Pol. Insensitive (Power)',
                },
              ]}
              layout="vertical"
            />
          </FormSection>
        </div>

        {/* BLOCK 3.5: SYSTEM TOLERANCES & UNCERTAINTIES */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center gap-2 mb-1 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50 mt-1 sm:mt-4">
            <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
              <Settings2 size={13} />
            </div>
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
              {t('att_tolerances_noise')}
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <AppInput
              label={t('att_rotator_tol') || 'Rotator Tolerance (Δα)'}
              value={angleTolerance}
              onChange={setAngleTolerance}
              unit="deg"
              min={0.0}
              max={2.0}
              step={0.01}
              precision={2}
              helperText={t('att_rotator_tol_help') || 'Mechanical rotation mount accuracy'}
            />
            <AppInput
              label={t('att_source_fluct') || 'Source Fluctuations'}
              value={intensityNoise}
              onChange={setIntensityNoise}
              unit="%"
              min={0.0}
              max={10.0}
              step={0.1}
              precision={1}
              helperText={t('att_source_fluct_help') || 'Relative laser source power noise'}
            />
          </div>
        </div>

        {/* BLOCK 4: SOLVER OPTIONS */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center gap-2 mb-1 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50 mt-1 sm:mt-4">
            <div className="w-5 h-5 flex items-center justify-center bg-teal/10 rounded text-teal">
              <Settings2 size={13} />
            </div>
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
              {t('att_solver_options')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AppInput
              label={t('att_goal_atten') || 'Goal Atten./Trans.'}
              value={targetMetricValue}
              onChange={(v) => setTargetMetricValue(v)}
              unit={isSolverAlt ? '%' : 'dB'}
              onUnitChange={() => {
                if (isSolverAlt) {
                  const nextDb =
                    targetMetricValue > 0 ? 10 * Math.log10(targetMetricValue / 100) : -75;
                  setTargetMetricValue(Number(nextDb.toFixed(2)));
                  setIsSolverAlt(false);
                } else {
                  const nextPct = Math.pow(10, targetMetricValue / 10) * 100;
                  setTargetMetricValue(Number(nextPct.toFixed(4)));
                  setIsSolverAlt(true);
                }
              }}
              isAltUnit={isSolverAlt}
              min={-75}
              max={0}
              altMin={0}
              altMax={100}
              step={0.1}
              altStep={0.01}
              precision={2}
              altPrecision={4}
              hideSliderToggle={true}
              helperText={`Secondary: ${secondaryDisplay}`}
            />
            <AppInput
              label={t('att_target_azimuth') || 'Target Azimuth'}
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
              helperText={t('att_target_azimuth_help') || 'Desired output orientation'}
            />

            <div className="flex flex-col gap-1.5 mt-2 col-span-1 sm:col-span-2">
              <span className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-wider">
                {t('attenuator.referenceMode.label') || 'Reference Mode'}
              </span>
              <RadioGroup
                value={attenuationDisplayMode}
                onChange={setAttenuationDisplayMode}
                options={[
                  { value: 'absolute', label: t('attenuator.referenceMode.absolute') || 'Absolute' },
                  { value: 'relative', label: t('attenuator.referenceMode.relative') || 'Relative' },
                ]}
              />
              <span className="text-[10px] text-dusty-400 dark:text-midnight-400 italic">
                {attenuationDisplayMode === 'absolute' 
                  ? t('attenuator.referenceMode.absoluteHint') || '0 dB = theoretical input (100%)' 
                  : t('attenuator.referenceMode.relativeHint') || '0 dB = maximum at α = 0°'}
              </span>
            </div>
          </div>

          <AppButton
            onClick={onCalculateOptimizer}
            disabled={disabledOptimizer}
            variant="primary"
            className="w-full py-3"
            icon={<Play size={16} fill="currentColor" />}
          >
            {t('att_btn_solve') || 'SOLVE INVERSE PROBLEM'}
          </AppButton>
        </div>

        {/* BLOCK 5: DIRECT CONTROL */}
        <div className="flex flex-col gap-3 sm:gap-4 pb-8">
          <div className="flex items-center gap-2 mb-1 pb-1.5 border-b border-dusty-700/50 dark:border-midnight-600/50 mt-1 sm:mt-4">
            <div className="w-5 h-5 flex items-center justify-center bg-dusty-600/30 rounded text-dusty-300 dark:text-midnight-400">
              <Settings2 size={13} />
            </div>
            <h3 className="text-xs sm:text-sm font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-wider">
              {t('att_manual_controls')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AppInput
              label={t('att_rotator_1') || 'Rotator 1 (α₁)'}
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
              helperText={t('att_rotator_1_help') || 'Input polarizer'}
            />
            <AppInput
              label={t('att_rotator_2') || 'Rotator 2 (α₂)'}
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
              helperText={t('att_rotator_2_help') || 'Output polarizer'}
            />
          </div>

          <AppButton
            onClick={onCalculateDirect}
            disabled={disabledOptimizer}
            variant="outline"
            className="w-full py-3 mt-2"
          >
            {t('att_btn_recalculate') || 'RECALCULATE OUTPUT'}
          </AppButton>
        </div>
      </div>
    </div>
  );
};
