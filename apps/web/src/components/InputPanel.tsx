import React from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Wand2 } from 'lucide-react';
import { AppState } from '../types';
import { degToRad, radToDeg, rawToAngle, angleToRaw } from '../utils/units';
import { cn } from '../lib/utils';
import { AppInput } from './ui/AppInput';
import { AppDualInput } from './ui/AppDualInput';
import { AppButton } from './ui/AppButton';
import { AppSelect } from './ui/AppSelect';

export interface InputPanelProps {
  state: AppState;
  onChange: (updates: Partial<AppState>) => void;
  onCalculate: () => void;
  onRecalculate: () => void;
  status?: string;
}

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

export const InputPanel: React.FC<InputPanelProps> = ({
  state,
  onChange,
  onCalculate,
  onRecalculate,
}) => {
  const { t } = useTranslation();

  const isAchromatic = state.optMode === 'achromatic';

  const isStartValid = state.wlStart >= state.wlMin && state.wlStart <= state.wlMax;
  const isEndValid = state.wlEnd >= state.wlMin && state.wlEnd <= state.wlMax;
  const isRangeValid = !isAchromatic || state.wlStart < state.wlEnd;

  const isFormValid =
    isStartValid &&
    (!isAchromatic || isEndValid) &&
    isRangeValid &&
    state.isInputAzimuthValid !== false &&
    state.isInputEllipticityValid !== false &&
    state.isTargetAzimuthValid !== false &&
    state.isTargetAzimuthDevValid !== false &&
    state.isTargetEllipticityValid !== false &&
    state.isTargetEllipticityDevValid !== false;

  const handleAngleChange = (index: number, val: number) => {
    const newAngles = [...state.angles];
    newAngles[index] = val;
    onChange({ angles: newAngles });
  };

  const toggleAzimuthUnit = () => {
    const isDeg = state.azimuthUnit === 'deg';
    const newUnit = isDeg ? 'rad' : 'deg';

    onChange({
      azimuthUnit: newUnit,
      inputAzimuth:
        Math.round((isDeg ? degToRad(state.inputAzimuth) : radToDeg(state.inputAzimuth)) * 1000) /
        1000,
      targetAzimuth:
        Math.round((isDeg ? degToRad(state.targetAzimuth) : radToDeg(state.targetAzimuth)) * 1000) /
        1000,
      targetAzimuthDev:
        Math.round(
          (isDeg ? degToRad(state.targetAzimuthDev) : radToDeg(state.targetAzimuthDev)) * 1000
        ) / 1000,
    });
  };

  const togglePlateAngleUnit = () => {
    const isDeg = state.plateAngleUnit === 'deg';
    const newUnit = isDeg ? 'rad' : 'deg';

    onChange({
      plateAngleUnit: newUnit,
      angles: state.angles.map(
        (a) => Math.round((isDeg ? degToRad(a) : radToDeg(a)) * 1000) / 1000
      ),
    });
  };

  const toggleEllipticityUnit = () => {
    const isRaw = state.ellipticityUnit === 'a/b';
    const newUnit = isRaw ? 'deg' : 'a/b';

    onChange({
      ellipticityUnit: newUnit,
      inputEllipticity:
        Math.round(
          (isRaw ? rawToAngle(state.inputEllipticity) : angleToRaw(state.inputEllipticity)) * 1000
        ) / 1000,
      targetEllipticity:
        Math.round(
          (isRaw ? rawToAngle(state.targetEllipticity) : angleToRaw(state.targetEllipticity)) * 1000
        ) / 1000,
      targetEllipticityDev:
        Math.round(
          (isRaw
            ? rawToAngle(state.targetEllipticityDev)
            : angleToRaw(state.targetEllipticityDev)) * 1000
        ) / 1000,
    });
  };

  const toggleDisplayUnit = () => {
    const c = 299.792458;
    const newUnit = state.displayUnit === 'thz' ? 'um' : 'thz';
    onChange({
      displayUnit: newUnit,
      wlStart: Math.round((c / state.wlEnd) * 1000) / 1000,
      wlEnd: Math.round((c / state.wlStart) * 1000) / 1000,
      plotWlStart: Math.round((c / state.plotWlEnd) * 1000) / 1000,
      plotWlEnd: Math.round((c / state.plotWlStart) * 1000) / 1000,
      wlMin: Math.round((c / state.wlMax) * 1000) / 1000,
      wlMax: Math.round((c / state.wlMin) * 1000) / 1000,
    });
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
    const { az, ell } = getPresetValues(preset, state.azimuthUnit, state.ellipticityUnit);
    onChange({
      inputAzimuth: az,
      inputEllipticity: ell,
      isInputAzimuthValid: true,
      isInputEllipticityValid: true,
    });
  };

  const handleApplyTargetPreset = (preset: PolPreset) => {
    const { az, ell } = getPresetValues(preset, state.azimuthUnit, state.ellipticityUnit);
    onChange({
      targetAzimuth: az,
      targetEllipticity: ell,
      isTargetAzimuthValid: true,
      isTargetEllipticityValid: true,
    });
  };

  return (
    <div className="w-full max-w-[450px] md:max-w-[480px] lg:max-w-none lg:w-96 mx-auto lg:mx-0 flex-shrink-0 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm p-4 flex flex-col gap-4 overflow-y-auto max-h-full transition-colors duration-300">
      {/* Input State Section */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between border-b border-dusty-600 dark:border-midnight-600 pb-1.5 gap-2">
          <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm shrink-0">
            {t('lbl_input_state')}
          </h3>
          <div className="flex items-center flex-wrap gap-1">
            {POL_PRESETS.map((preset) => {
              const { az, ell } = getPresetValues(preset, state.azimuthUnit, state.ellipticityUnit);
              const isActive =
                Math.abs(state.inputAzimuth - az) < 0.001 &&
                Math.abs(state.inputEllipticity - ell) < 0.001;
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <AppInput
            label={t('lbl_az_deg') || 'Azimuth'}
            value={state.inputAzimuth}
            onChange={(v) => onChange({ inputAzimuth: v })}
            onValidityChange={(isValid) => onChange({ isInputAzimuthValid: isValid })}
            errorTooltipMessage={t('err_range', { min: -90, max: 90 })}
            altErrorTooltipMessage={t('err_range', { min: -1.571, max: 1.571 })}
            min={-90}
            max={90}
            altMin={-1.571}
            altMax={1.571}
            isAltUnit={state.azimuthUnit === 'rad'}
            step={0.1}
            precision={state.azimuthUnit === 'rad' ? 3 : 1}
            unit={state.azimuthUnit}
            onUnitChange={toggleAzimuthUnit}
            helperText={t('help_azimuth_input') || ''}
            altHelperText={t('help_azimuth_input_rad') || ''}
            altStep={0.001}
            altPrecision={3}
          />
          <AppInput
            label={t('lbl_ell_ba') || 'Ellipticity'}
            value={state.inputEllipticity}
            onChange={(v) => onChange({ inputEllipticity: v })}
            onValidityChange={(isValid) => onChange({ isInputEllipticityValid: isValid })}
            errorTooltipMessage={t('err_range', { min: -1, max: 1 })}
            altErrorTooltipMessage={t('err_range', { min: -45, max: 45 })}
            min={-1}
            max={1}
            altMin={-45}
            altMax={45}
            isAltUnit={state.ellipticityUnit === 'deg'}
            step={0.001}
            altStep={0.1}
            precision={3}
            altPrecision={1}
            unit={state.ellipticityUnit}
            onUnitChange={toggleEllipticityUnit}
            helperText={t('help_ellipticity_input') || ''}
            altHelperText={t('help_ellipticity_input_deg') || ''}
          />
        </div>
      </section>

      {/* Target Polarization Section */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between border-b border-dusty-600 dark:border-midnight-600 pb-1.5 gap-2">
          <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm shrink-0">
            {t('lbl_target_pol')}
          </h3>
          <div className="flex items-center flex-wrap gap-1">
            {POL_PRESETS.map((preset) => {
              const { az, ell } = getPresetValues(preset, state.azimuthUnit, state.ellipticityUnit);
              const isActive =
                Math.abs(state.targetAzimuth - az) < 0.001 &&
                Math.abs(state.targetEllipticity - ell) < 0.001;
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <AppDualInput
            label={t('lbl_az_deg') || 'Azimuth'}
            value={state.targetAzimuth}
            tolerance={state.targetAzimuthDev}
            onChange={(v, t) => onChange({ targetAzimuth: v, targetAzimuthDev: t })}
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
            isAltUnit={state.azimuthUnit === 'rad'}
            unit={state.azimuthUnit}
            onUnitChange={toggleAzimuthUnit}
            helperText={t('help_target_azimuth') || 'Target Azimuth range: [-90°, 90°].'}
            altHelperText={t('help_target_azimuth_rad') || ''}
          />
          <AppDualInput
            label={t('lbl_ell_ba') || 'Ellipticity'}
            value={state.targetEllipticity}
            tolerance={state.targetEllipticityDev}
            onChange={(v, t) => onChange({ targetEllipticity: v, targetEllipticityDev: t })}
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
            isAltUnit={state.ellipticityUnit === 'deg'}
            unit={state.ellipticityUnit}
            onUnitChange={toggleEllipticityUnit}
            helperText={t('help_target_ellipticity') || 'Target Ellipticity range: [-1, 1].'}
          />
        </div>
      </section>

      {/* Optimization Mode Section */}
      <section className="flex flex-col gap-2">
        <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm border-b border-dusty-600 dark:border-midnight-600 pb-1.5">
          {t('lbl_opt_mode')}
        </h3>

        <AppSelect
          label={t('lbl_mode_selection')}
          value={state.optMode}
          onChange={(v) => onChange({ optMode: v as 'mono' | 'achromatic' })}
          options={[
            { value: 'mono', label: t('mode_mono') },
            { value: 'achromatic', label: t('mode_achromatic') },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <AppInput
            label={
              isAchromatic
                ? state.displayUnit === 'thz'
                  ? t('lbl_start_thz')
                  : t('lbl_start_wl')
                : state.displayUnit === 'thz'
                  ? t('lbl_mono_thz')
                  : t('lbl_wl_mono')
            }
            value={state.wlStart}
            onChange={(v) => onChange({ wlStart: v })}
            min={state.wlMin}
            max={state.wlMax}
            step={state.displayUnit === 'thz' ? 0.01 : 0.1}
            precision={state.displayUnit === 'thz' ? 3 : 1}
            unit={state.displayUnit === 'thz' ? 'THz' : 'µm'}
            onUnitChange={toggleDisplayUnit}
          />
          {isAchromatic && (
            <AppInput
              label={state.displayUnit === 'thz' ? t('lbl_end_thz') : t('lbl_end_wl')}
              value={state.wlEnd}
              onChange={(v) => onChange({ wlEnd: v })}
              min={state.wlMin}
              max={state.wlMax}
              step={state.displayUnit === 'thz' ? 0.01 : 0.1}
              precision={state.displayUnit === 'thz' ? 3 : 1}
              unit={state.displayUnit === 'thz' ? 'THz' : 'µm'}
              onUnitChange={toggleDisplayUnit}
            />
          )}
        </div>

        <AppSelect
          label={t('lbl_priority')}
          value={state.priority}
          tooltipText={t('lbl_priority_tooltip')}
          onChange={(v) => onChange({ priority: v as any })}
          options={[
            { value: 'auto', label: t('lbl_priority_auto') },
            { value: 'accuracy', label: t('lbl_priority_accuracy') },
            { value: 'stability', label: t('lbl_priority_stability') },
            { value: 'custom', label: t('lbl_priority_custom') },
          ]}
        />
      </section>

      {/* Calculate action */}
      <div className="flex flex-col mt-2">
        <AppButton
          onClick={onCalculate}
          disabled={!isFormValid}
          variant="primary"
          className="w-full"
          icon={<Wand2 size={16} />}
        >
          {t('btn_calculate')}
        </AppButton>
      </div>

      {/* Plate Orientations Section */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between border-b border-dusty-600 dark:border-midnight-600 pb-1.5">
          <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm">
            {t('lbl_plate_orientations')}
          </h3>
          {state.autoRecalculate && (
            <span className="text-[10px] font-bold tracking-wider uppercase text-teal bg-teal/10 px-1.5 py-0.5 rounded">
              Real-time
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {state.angles.map((angle, i) => (
            <AppInput
              key={i}
              label={t('lbl_plate_n').replace('{{n}}', (i + 1).toString())}
              value={angle}
              onChange={(v: number) => handleAngleChange(i, v)}
              min={-180}
              max={180}
              step={0.1}
              precision={1}
              altMin={-3.142}
              altMax={3.142}
              altStep={0.001}
              altPrecision={3}
              isAltUnit={state.plateAngleUnit === 'rad'}
              unit={state.plateAngleUnit === 'rad' ? 'rad' : 'deg'}
              onUnitChange={togglePlateAngleUnit}
            />
          ))}
        </div>
      </section>

      {/* Recalculate Actions */}
      <div className="flex flex-col gap-2 mt-auto pt-3 border-t border-dusty-600 dark:border-midnight-600 min-h-[40px]">
        {!state.autoRecalculate && (
          <AppButton
            onClick={() => onRecalculate()}
            disabled={!isFormValid}
            variant="outline"
            className="w-full border-teal text-teal hover:bg-teal/5"
            icon={<RefreshCw size={16} />}
          >
            {t('btn_recalculate')}
          </AppButton>
        )}
      </div>
    </div>
  );
};
