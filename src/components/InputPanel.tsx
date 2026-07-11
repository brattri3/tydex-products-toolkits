import React from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw, Wand2 } from 'lucide-react';
import { AppState } from '../types';
import { degToRad, radToDeg, rawToAngle, angleToRaw } from '../utils/units';
import { AppTooltip } from './ui/AppTooltip';
import { AppInput } from './ui/AppInput';
import { AppDualInput } from './ui/AppDualInput';
import { AppButton } from './ui/AppButton';

export interface InputPanelProps {
  state: AppState;
  onChange: (updates: Partial<AppState>) => void;
  onCalculate: () => void;
  onRecalculate: () => void;
  status?: string;
}

// Reusable styled select component
const SelectInput = ({
  label,
  value,
  onChange,
  options,
  tooltipText,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  tooltipText?: string;
}) => (
  <div className="flex flex-col gap-1.5 flex-1">
    <label className="text-[11px] font-medium text-dusty-400 dark:text-midnight-400 uppercase tracking-wider flex items-center gap-2">
      {label}
      {tooltipText && <AppTooltip text={tooltipText} />}
    </label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-1.5 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-teal focus:border-teal text-dusty-100 dark:text-midnight-100 h-8"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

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

  return (
    <div className="w-full max-w-[450px] md:max-w-[480px] lg:max-w-none lg:w-96 mx-auto lg:mx-0 flex-shrink-0 bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm p-4 flex flex-col gap-4 overflow-y-auto max-h-full transition-colors duration-300">
      {/* Input State Section */}
      <section className="flex flex-col gap-2">
        <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm border-b border-dusty-600 dark:border-midnight-600 pb-1.5">
          {t('lbl_input_state')}
        </h3>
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
        <h3 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm border-b border-dusty-600 dark:border-midnight-600 pb-1.5">
          {t('lbl_target_pol')}
        </h3>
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

        <SelectInput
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
            step={0.1}
            precision={1}
            unit={state.displayUnit === 'thz' ? 'THz' : 'µm'}
          />
          {isAchromatic && (
            <AppInput
              label={state.displayUnit === 'thz' ? t('lbl_end_thz') : t('lbl_end_wl')}
              value={state.wlEnd}
              onChange={(v) => onChange({ wlEnd: v })}
              min={state.wlMin}
              max={state.wlMax}
              step={0.1}
              precision={1}
              unit={state.displayUnit === 'thz' ? 'THz' : 'µm'}
            />
          )}
        </div>

        <SelectInput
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
