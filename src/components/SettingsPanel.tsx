import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, Save, RefreshCcw } from 'lucide-react';
import { AppState } from '../types';
import clsx from 'clsx';
import { FormSection, NumberInput, TextInput, CheckboxInput, RadioGroup } from './SettingsControls';

import { TdsDataUpload } from './TdsDataUpload';

export interface SettingsPanelProps {
  state: AppState;
  onChange: (updates: Partial<AppState>) => void;
  onClose: () => void;
  onApply: () => void;
  onReset: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ state, onChange, onClose, onApply, onReset }) => {
  const { t } = useTranslation();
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
    const vals = state.thicknessesString.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v));
    if (vals.length === 0) isThicknessesValid = false;
  } catch {
    isThicknessesValid = false;
  }

  const isPlotRangeValid = state.plotWlStart > 0 && state.plotWlEnd > state.plotWlStart;

  const isValid = isThicknessesValid && isPlotRangeValid;

  return (
    <>
      <div className="fixed inset-0 bg-dusty-100/20 dark:bg-midnight-900/80 backdrop-blur-sm z-40" onClick={onClose} />
      
      <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[450px] bg-dusty-800 dark:bg-midnight-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300">
        <div className="px-6 py-4 border-b border-dusty-600 dark:border-midnight-600 flex items-center justify-between bg-dusty-900 dark:bg-midnight-900">
          <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100">{t('lbl_settings_header')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-md text-dusty-400 dark:text-midnight-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 overflow-x-hidden">
          <FormSection title={t('welcome_pro_benefits') || "Pro Version Activation"}>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{t('lbl_license_desc') || "Enter your TYDEX instrument serial number to unlock device-specific calibrations and advanced features."}</label>
              <div className="flex gap-2 items-center mt-1">
                <input 
                  type="text" 
                  value={state.licenseKey || ''} 
                  onChange={e => onChange({ licenseKey: e.target.value })}
                  placeholder={t('lbl_license_key')}
                  className={clsx(
                    "flex-1 px-3 py-2 bg-dusty-700 dark:bg-midnight-700 border text-dusty-100 dark:text-midnight-100 rounded-md text-sm shadow-sm transition-colors focus:outline-none focus:ring-2",
                    state.proModeEnabled ? "border-teal/50 focus:ring-teal dark:focus:ring-teal/50" : "border-dusty-600 dark:border-midnight-600 focus:ring-teal dark:focus:ring-teal/50"
                  )}
                />
                <button
                  onClick={() => {
                    if (state.licenseKey && state.licenseKey.length > 3) {
                      onChange({ proModeEnabled: true });
                      localStorage.setItem('tydex_license_key', state.licenseKey);
                    }
                  }}
                  className={clsx(
                    "px-4 py-2 font-medium rounded-lg shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-teal/50 whitespace-nowrap",
                    state.proModeEnabled 
                      ? "bg-teal/20 text-teal-500 border border-teal/30 cursor-default" 
                      : "bg-teal hover:bg-teal-600 text-white"
                  )}
                  disabled={state.proModeEnabled}
                >
                  {state.proModeEnabled ? "Activated" : t('lbl_activate')}
                </button>
              </div>
            </div>
          </FormSection>

          <FormSection title={t('lbl_general_settings')}>
            <CheckboxInput 
              label={t('lbl_auto_recalc')}
              checked={state.autoRecalculate} 
              onChange={() => onChange({ autoRecalculate: !state.autoRecalculate })} 
            />
          </FormSection>

          <FormSection title={t('lbl_hardware_header')}>
            <TextInput 
              label={t('lbl_thickness')} 
              value={state.thicknessesString} 
              onChange={(v: string) => onChange({ thicknessesString: v })} 
              error={!isThicknessesValid} 
            />
          </FormSection>

          <FormSection title={t('lbl_weights_custom_header')}>
            <div className="grid grid-cols-3 gap-3">
              <NumberInput label={t('lbl_weight_ell')} value={state.weightEll} onChange={(v: number) => onChange({ weightEll: v })} step={0.1} />
              <NumberInput label={t('lbl_weight_az')} value={state.weightAz} onChange={(v: number) => onChange({ weightAz: v })} step={0.1} />
              <NumberInput label={t('lbl_weight_pur')} value={state.weightPur} onChange={(v: number) => onChange({ weightPur: v })} step={0.1} />
            </div>
            
            <div className="mt-2 p-3 bg-dusty-900 dark:bg-midnight-700/40 rounded-lg border border-dusty-700 dark:border-midnight-600 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <CheckboxInput 
                  label={t('setting_flat_spectrum')}
                  checked={state.useFlatness} 
                  onChange={() => onChange({ useFlatness: !state.useFlatness })} 
                />
                {state.useFlatness && (
                  <div className="w-24">
                    <NumberInput label={t('setting_weight')} value={state.flatnessWeight} onChange={(v: number) => onChange({ flatnessWeight: v })} step={0.1} />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <CheckboxInput 
                  label={t('setting_robust_design')}
                  checked={state.useRobustness} 
                  onChange={() => onChange({ useRobustness: !state.useRobustness })} 
                />
                {state.useRobustness && (
                  <div className="w-24">
                    <NumberInput label={t('setting_weight')} value={state.robustnessWeight} onChange={(v: number) => onChange({ robustnessWeight: v })} step={0.1} />
                  </div>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection title={t('lbl_bootstrap_analysis_header')}>
            <div className="flex flex-col gap-4 mb-2">
              <div className="flex flex-col gap-2">
                <CheckboxInput 
                  label={t('lbl_show_boot_instantly')}
                  checked={state.enableBootstrap} 
                  onChange={() => onChange({ enableBootstrap: !state.enableBootstrap })} 
                />
                
                {state.enableBootstrap && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 ml-6 mt-1 border-l border-dusty-600/50 dark:border-midnight-600/50 pl-3">
                    <NumberInput label={t('lbl_iterations')} value={state.bootstrapIters} onChange={(v: number) => onChange({ bootstrapIters: v })} min={10} max={1000} helpText={t('help_bootstrap_iters') || "Number of Monte Carlo simulations."} />
                    <NumberInput label={t('lbl_angle_error')} value={state.angleError} onChange={(v: number) => onChange({ angleError: v })} step={0.1} helpText={t('help_angle_error') || "Max rotation angle error."} />
                    <NumberInput label={t('lbl_sparse_pts')} value={state.sparsePts} onChange={(v: number) => onChange({ sparsePts: v })} helpText={t('help_sparse_pts') || "Points for Monte Carlo."} />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <CheckboxInput 
                  label={t('lbl_enable_poincare')}
                  checked={state.enablePoincare} 
                  onChange={() => onChange({ enablePoincare: !state.enablePoincare })} 
                />
                {state.enablePoincare && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 ml-6 mt-1 border-l border-dusty-600/50 dark:border-midnight-600/50 pl-3">
                    <NumberInput label={t('lbl_pts') || "Pts"} value={state.reachabilityPts} onChange={(v: number) => onChange({ reachabilityPts: v })} step={100} min={100} max={10000} helpText={t('help_reachability_pts') || "Number of points generated for the Attainable States cloud on the Poincaré Sphere."} />
                  </div>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-dusty-600/50 dark:border-midnight-600/50">
              <NumberInput label={t('lbl_bw_threshold')} value={state.bwThresh} onChange={(v: number) => onChange({ bwThresh: v })} step={0.01} helpText={t('help_bw_thresh') || "Threshold for bandwidth."} />
              <NumberInput label={t('lbl_opt_points')} value={state.optPoints} onChange={(v: number) => onChange({ optPoints: v })} helpText={t('help_opt_points') || "Spectral points during optimization."} />
            </div>
          </FormSection>

          <FormSection title={t('lbl_visualization_header')}>
            <div className="flex flex-col gap-3 mb-2">
              <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">{t('setting_unit_display')}</label>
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
                      wlMax: c / state.wlMin
                    });
                  }
                }}
                options={[
                  { value: 'um', label: t('opt_wl_um') },
                  { value: 'thz', label: t('opt_freq_thz') }
                ]}
              />
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <NumberInput label={state.displayUnit === 'thz' ? t('lbl_start_thz') : t('lbl_start_wl')} value={state.plotWlStart} onChange={(v: number) => onChange({ plotWlStart: v })} step={0.1} error={!isPlotRangeValid} min={1} max={30000} />
              <NumberInput label={state.displayUnit === 'thz' ? t('lbl_end_thz') : t('lbl_end_wl')} value={state.plotWlEnd} onChange={(v: number) => onChange({ plotWlEnd: v })} step={0.1} error={!isPlotRangeValid} min={1} max={30000} />
              <NumberInput label={t('lbl_plot_points')} value={state.plotWlPoints} onChange={(v: number) => onChange({ plotWlPoints: v })} />
            </div>
          </FormSection>

          <div 
            ref={experimentalSectionRef} 
            className={clsx(
              "transition-all duration-300 rounded-xl mb-4",
              state.showExperimentalOverlay && "bg-teal-500/5 dark:bg-teal-500/5 p-3 border border-teal-500/30 mx-[-6px] my-2 shadow-[0_8px_30px_rgb(0,128,128,0.06)]"
            )}
          >
            <FormSection title={t('lbl_experimental_section_header') || "Experimental Data"}>
              <CheckboxInput 
                label={t('lbl_experimental_overlay') || "Experimental Data Overlay"}
                checked={state.showExperimentalOverlay} 
                onChange={() => onChange({ showExperimentalOverlay: !state.showExperimentalOverlay })} 
              />
              {state.showExperimentalOverlay && (
                <TdsDataUpload state={state} onChange={onChange} />
              )}
            </FormSection>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-dusty-600 dark:border-midnight-600 bg-dusty-800 dark:bg-midnight-800 flex justify-between gap-3 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
          <button 
            onClick={onReset}
            className="flex-1 flex items-center justify-center py-2 bg-dusty-700 dark:bg-midnight-700 hover:bg-dusty-600 dark:hover:bg-midnight-600 text-dusty-100 dark:text-midnight-100 font-medium rounded-lg transition-colors"
          >
            <RefreshCcw size={16} className="mr-2" />
            {t('btn_reset')}
          </button>
          <button 
            onClick={onApply}
            disabled={!isValid}
            className="flex-1 flex items-center justify-center py-2 bg-teal dark:bg-teal hover:bg-teal-hover dark:hover:bg-teal-hover text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={16} className="mr-2" />
            {t('btn_apply')}
          </button>
        </div>
      </div>
    </>
  );
};
