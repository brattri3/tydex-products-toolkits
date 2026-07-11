import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, Save, RefreshCcw, CheckCircle2, Sun, Moon } from 'lucide-react';
import { AppState } from '../types';
import { FormSection, RadioGroup } from './SettingsControls';
import { AppInput } from './ui/AppInput';
import { AppButton } from './ui/AppButton';
import { AppToggle } from './ui/AppToggle';
import { TdsDataUpload } from './TdsDataUpload';
import clsx from 'clsx';

export interface SettingsPanelProps {
  state: AppState;
  onChange: (updates: Partial<AppState>) => void;
  onClose: () => void;
  onApply: () => void;
  onReset: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  changeLanguage: (lng: string) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  state,
  onChange,
  onClose,
  onApply,
  onReset,
  theme,
  toggleTheme,
  changeLanguage,
}) => {
  const { t, i18n } = useTranslation();
  const experimentalSectionRef = React.useRef<HTMLDivElement>(null);

  // Auto scroll to experimental section when toggled
  React.useEffect(() => {
    if (state.showExperimentalOverlay) {
      const timer = setTimeout(() => {
        experimentalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [state.showExperimentalOverlay]);

  // Validate thicknesses format
  let isThicknessesValid = true;
  try {
    const vals = state.thicknessesString
      .split(',')
      .map((v) => parseFloat(v.trim()))
      .filter((v) => !isNaN(v));
    if (vals.length === 0) isThicknessesValid = false;
  } catch {
    isThicknessesValid = false;
  }

  const isPlotRangeValid = state.plotWlStart > 0 && state.plotWlEnd > state.plotWlStart;
  const isValid = isThicknessesValid && isPlotRangeValid;

  return (
    <>
      <div
        className="fixed inset-0 bg-dusty-100/20 dark:bg-midnight-900/80 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[450px] bg-dusty-800 dark:bg-midnight-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300">
        <div className="px-6 py-4 border-b border-dusty-600 dark:border-midnight-600 flex items-center justify-between bg-dusty-900 dark:bg-midnight-900">
          <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100 uppercase tracking-tight">
            {t('lbl_settings_header')}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-md text-dusty-400 dark:text-midnight-400 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 overflow-x-hidden">
          <FormSection title={t('lbl_appearance_localization') || 'Appearance & Localization'}>
            <div className="flex flex-col gap-4">
              {/* Theme Selection */}
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">
                  {t('setting_color_theme') || 'Color Theme'}
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => theme === 'dark' && toggleTheme()}
                    className={clsx(
                      'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border transition-all font-medium text-sm',
                      theme === 'light'
                        ? 'bg-teal text-white border-teal shadow-md shadow-teal/10'
                        : 'bg-dusty-900 dark:bg-midnight-700 text-dusty-400 dark:text-midnight-400 border-dusty-600 dark:border-midnight-600 hover:border-teal/50'
                    )}
                  >
                    <Sun size={16} />
                    Light
                  </button>
                  <button
                    onClick={() => theme === 'light' && toggleTheme()}
                    className={clsx(
                      'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border transition-all font-medium text-sm',
                      theme === 'dark'
                        ? 'bg-teal text-white border-teal shadow-md shadow-teal/10'
                        : 'bg-dusty-900 dark:bg-midnight-700 text-dusty-400 dark:text-midnight-400 border-dusty-600 dark:border-midnight-600 hover:border-teal/50'
                    )}
                  >
                    <Moon size={16} />
                    Dark
                  </button>
                </div>
              </div>

              {/* Language Selection */}
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">
                  {t('setting_language') || 'Language'}
                </label>
                <div className="flex gap-2 bg-dusty-900 dark:bg-midnight-700 p-1 rounded-xl border border-dusty-600 dark:border-midnight-600">
                  <button
                    onClick={() => changeLanguage('ru')}
                    className={clsx(
                      'flex-1 py-2 rounded-lg text-sm font-bold transition-all',
                      i18n.language === 'ru'
                        ? 'bg-white dark:bg-midnight-600 shadow-sm text-teal'
                        : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'
                    )}
                  >
                    Русский
                  </button>
                  <button
                    onClick={() => changeLanguage('en')}
                    className={clsx(
                      'flex-1 py-2 rounded-lg text-sm font-bold transition-all',
                      i18n.language === 'en'
                        ? 'bg-white dark:bg-midnight-600 shadow-sm text-teal'
                        : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'
                    )}
                  >
                    English
                  </button>
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection title={t('welcome_pro_benefits') || 'Pro Version Activation'}>
            <div className="flex flex-col gap-3">
              <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight leading-relaxed">
                {t('lbl_license_desc') ||
                  'Enter serial number to unlock device-specific calibrations.'}
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={state.licenseKey || ''}
                  onChange={(e) => onChange({ licenseKey: e.target.value })}
                  placeholder={t('lbl_license_key')}
                  className="flex-1 h-10 px-3 bg-dusty-900 dark:bg-midnight-700 border border-dusty-600 dark:border-midnight-600 text-dusty-100 dark:text-midnight-100 rounded-lg text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-teal"
                />
                <AppButton
                  onClick={() => {
                    if (state.licenseKey && state.licenseKey.length > 3) {
                      onChange({ proModeEnabled: true });
                      localStorage.setItem('tydex_license_key', state.licenseKey);
                    }
                  }}
                  variant={state.proModeEnabled ? 'secondary' : 'primary'}
                  disabled={state.proModeEnabled || !state.licenseKey}
                  className="whitespace-nowrap px-4"
                  leftIcon={state.proModeEnabled ? <CheckCircle2 size={16} /> : null}
                >
                  {state.proModeEnabled ? 'Activated' : t('lbl_activate')}
                </AppButton>
              </div>
            </div>
          </FormSection>

          <FormSection title={t('lbl_general_settings')}>
            <AppToggle
              label={t('lbl_auto_recalc')}
              checked={state.autoRecalculate}
              onChange={() => onChange({ autoRecalculate: !state.autoRecalculate })}
            />
          </FormSection>

          <FormSection title={t('lbl_hardware_header')}>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">
                {t('lbl_thickness')}
              </label>
              <input
                type="text"
                value={state.thicknessesString}
                onChange={(e) => onChange({ thicknessesString: e.target.value })}
                className={`h-10 px-3 bg-dusty-900 dark:bg-midnight-700 border ${!isThicknessesValid ? 'border-red-500' : 'border-dusty-600 dark:border-midnight-600'} text-dusty-100 dark:text-midnight-100 rounded-lg text-sm font-mono shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-teal`}
              />
            </div>
          </FormSection>

          <FormSection title={t('lbl_weights_custom_header')}>
            <div className="grid grid-cols-3 gap-3">
              <AppInput
                label="Ell."
                value={state.weightEll}
                onChange={(v: number) => onChange({ weightEll: v })}
                step={0.1}
                precision={1}
              />
              <AppInput
                label="Az."
                value={state.weightAz}
                onChange={(v: number) => onChange({ weightAz: v })}
                step={0.1}
                precision={1}
              />
              <AppInput
                label="Pur."
                value={state.weightPur}
                onChange={(v: number) => onChange({ weightPur: v })}
                step={0.1}
                precision={1}
              />
            </div>

            <div className="mt-2 p-3 bg-dusty-950/30 dark:bg-midnight-950/30 rounded-lg border border-dusty-700 dark:border-midnight-600 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <AppToggle
                  label={t('setting_flat_spectrum')}
                  checked={state.useFlatness}
                  onChange={() => onChange({ useFlatness: !state.useFlatness })}
                />
                {state.useFlatness && (
                  <div className="w-24">
                    <AppInput
                      label="W"
                      value={state.flatnessWeight}
                      onChange={(v: number) => onChange({ flatnessWeight: v })}
                      step={0.1}
                      precision={1}
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <AppToggle
                  label={t('setting_robust_design')}
                  checked={state.useRobustness}
                  onChange={() => onChange({ useRobustness: !state.useRobustness })}
                />
                {state.useRobustness && (
                  <div className="w-24">
                    <AppInput
                      label="W"
                      value={state.robustnessWeight}
                      onChange={(v: number) => onChange({ robustnessWeight: v })}
                      step={0.1}
                      precision={1}
                    />
                  </div>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection title={t('lbl_bootstrap_analysis_header')}>
            <div className="flex flex-col gap-4 mb-2">
              <div className="flex flex-col gap-3">
                <AppToggle
                  label={t('lbl_show_boot_instantly')}
                  checked={state.enableBootstrap}
                  onChange={() => onChange({ enableBootstrap: !state.enableBootstrap })}
                />

                {state.enableBootstrap && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 ml-6 mt-1 border-l border-dusty-600 dark:border-midnight-600 pl-3">
                    <AppInput
                      label="Iters"
                      value={state.bootstrapIters}
                      onChange={(v: number) => onChange({ bootstrapIters: v })}
                      min={10}
                      max={1000}
                    />
                    <AppInput
                      label="Err (°)"
                      value={state.angleError}
                      onChange={(v: number) => onChange({ angleError: v })}
                      step={0.1}
                      precision={1}
                    />
                    <AppInput
                      label="Points"
                      value={state.sparsePts}
                      onChange={(v: number) => onChange({ sparsePts: v })}
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-3">
                <AppToggle
                  label={t('lbl_enable_poincare')}
                  checked={state.enablePoincare}
                  onChange={() => onChange({ enablePoincare: !state.enablePoincare })}
                />
                {state.enablePoincare && (
                  <div className="ml-6 mt-1 border-l border-dusty-600 dark:border-midnight-600 pl-3">
                    <AppInput
                      label="Points"
                      value={state.reachabilityPts}
                      onChange={(v: number) => onChange({ reachabilityPts: v })}
                      step={100}
                      min={100}
                      max={10000}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-dusty-600/50 dark:border-midnight-600/50">
              <AppInput
                label="BW Thr."
                value={state.bwThresh}
                onChange={(v: number) => onChange({ bwThresh: v })}
                step={0.01}
                precision={2}
              />
              <AppInput
                label="Opt Pts"
                value={state.optPoints}
                onChange={(v: number) => onChange({ optPoints: v })}
              />
            </div>
          </FormSection>

          <FormSection title={t('lbl_visualization_header')}>
            <div className="flex flex-col gap-3 mb-2">
              <label className="text-[11px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">
                {t('setting_unit_display')}
              </label>
              <RadioGroup
                value={state.displayUnit || 'um'}
                onChange={(v: 'um' | 'thz') => {
                  if (v !== state.displayUnit) {
                    const c = 299.792458;
                    onChange({
                      displayUnit: v,
                      wlStart: c / state.wlEnd,
                      wlEnd: c / state.wlStart,
                      plotWlStart: c / state.plotWlEnd,
                      plotWlEnd: c / state.plotWlStart,
                      wlMin: c / state.wlMax,
                      wlMax: c / state.wlMin,
                    });
                  }
                }}
                options={[
                  { value: 'um', label: t('opt_wl_um') },
                  { value: 'thz', label: t('opt_freq_thz') },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <AppInput
                label="Start"
                value={state.plotWlStart}
                onChange={(v: number) => onChange({ plotWlStart: v })}
                step={0.1}
                precision={1}
                min={1}
                max={30000}
              />
              <AppInput
                label="End"
                value={state.plotWlEnd}
                onChange={(v: number) => onChange({ plotWlEnd: v })}
                step={0.1}
                precision={1}
                min={1}
                max={30000}
              />
              <AppInput
                label="Points"
                value={state.plotWlPoints}
                onChange={(v: number) => onChange({ plotWlPoints: v })}
              />
            </div>
          </FormSection>

          <div
            ref={experimentalSectionRef}
            className={`transition-all duration-300 rounded-xl mb-4 ${state.showExperimentalOverlay ? 'bg-teal/5 p-3 border border-teal/20 mx-[-6px] my-2 shadow-sm' : ''}`}
          >
            <FormSection title={t('lbl_experimental_section_header') || 'Experimental Data'}>
              <AppToggle
                label={t('lbl_experimental_overlay') || 'Experimental Data Overlay'}
                checked={state.showExperimentalOverlay}
                onChange={() =>
                  onChange({ showExperimentalOverlay: !state.showExperimentalOverlay })
                }
              />
              {state.showExperimentalOverlay && (
                <div className="mt-4">
                  <TdsDataUpload state={state} onChange={onChange} />
                </div>
              )}
            </FormSection>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-dusty-600 dark:border-midnight-600 bg-dusty-900 dark:bg-midnight-900 flex justify-between gap-3 shadow-sm">
          <AppButton
            onClick={onReset}
            variant="secondary"
            className="flex-1 rounded-xl"
            leftIcon={<RefreshCcw size={16} />}
          >
            {t('btn_reset')}
          </AppButton>
          <AppButton
            onClick={onApply}
            variant="primary"
            disabled={!isValid}
            className="flex-1 rounded-xl"
            leftIcon={<Save size={16} />}
          >
            {t('btn_apply')}
          </AppButton>
        </div>
      </div>
    </>
  );
};
