import React from 'react';
import { X, Save, Sun, Moon, Key, Award, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FormSection, RadioGroup } from './SettingsControls';
import { AppButton } from './ui/AppButton';
import clsx from 'clsx';
import hardwareSpecs from '../data/hardware_models.json';

export interface AttenuatorSettingsPanelProps {
  noiseMethod: 'dark' | 'hf';
  licenseKey: string;
  onChange: (updates: any) => void;
  onClose: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  changeLanguage: (lng: string) => void;
}

export const AttenuatorSettingsPanel: React.FC<AttenuatorSettingsPanelProps> = ({
  noiseMethod,
  licenseKey,
  onChange,
  onClose,
  theme,
  toggleTheme,
  changeLanguage,
}) => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'en';

  const isDemo =
    !licenseKey ||
    licenseKey === 'demo' ||
    !hardwareSpecs[licenseKey as keyof typeof hardwareSpecs];
  const activeSpec =
    hardwareSpecs[licenseKey as keyof typeof hardwareSpecs] || hardwareSpecs['demo'];

  return (
    <>
      <div
        className="fixed inset-0 bg-dusty-100/20 dark:bg-midnight-900/80 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[450px] bg-dusty-800 dark:bg-midnight-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300">
        <div className="px-6 py-4 border-b border-dusty-600 dark:border-midnight-600 flex items-center justify-between bg-dusty-900 dark:bg-midnight-900">
          <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100">
            {t('lbl_settings_header') || 'Settings'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-md text-dusty-400 dark:text-midnight-400 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 overflow-x-hidden pt-2">
          {/* Tydex Instrument License Registration card */}
          <FormSection
            title={
              currentLang === 'ru' ? 'Паспорт и Лицензия Прибора' : 'Device Passport & Licensing'
            }
          >
            <div className="flex flex-col gap-3">
              <div className="p-3.5 rounded-xl bg-black/35 border border-dusty-700 dark:border-midnight-700">
                <div className="flex items-center gap-2 mb-2">
                  <Key size={15} className="text-teal" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    {currentLang === 'ru'
                      ? 'Активный Ключ Прибора'
                      : 'Connected Serial/Product Key'}
                  </span>
                </div>

                <input
                  type="text"
                  value={licenseKey === 'demo' ? '' : licenseKey}
                  placeholder="e.g. TYDEX-TGC-THZ-51"
                  onChange={(e) => onChange({ licenseKey: e.target.value.trim() || 'demo' })}
                  className="w-full text-xs h-9 px-3 bg-black/40 border border-dusty-600 dark:border-midnight-600 rounded-lg text-white placeholder-dusty-500 font-mono tracking-tight focus:outline-none focus:ring-1 focus:ring-teal"
                />

                <p className="text-[10px] text-dusty-400 mt-2 leading-relaxed">
                  {currentLang === 'ru'
                    ? 'Введите серийный номер для загрузки сертифицированных калибровок Tydex (напр. TYDEX-TGC-MW-85, TYDEX-TGC-THZ-51). Оставьте поле пустым для ДЕМО-режима.'
                    : 'Enter your factory serial to fetch professional laboratory datasets (e.g., TYDEX-TGC-MW-85, TYDEX-TGC-THZ-51). Clear input for virtual demo environment.'}
                </p>
              </div>

              {/* Status Indicator */}
              <div
                className={clsx(
                  'p-3 rounded-xl border flex items-center gap-3',
                  isDemo
                    ? 'bg-yellow-500/5 border-yellow-500/20 text-yellow-400'
                    : 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
                )}
              >
                {isDemo ? <Award size={18} /> : <CheckCircle size={18} />}
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider">
                    {currentLang === 'ru' ? 'Статус Лицензии:' : 'Registry Status:'}{' '}
                    {isDemo ? 'Demo Sandbox' : 'Certified Active'}
                  </div>
                  <div className="text-[10px] text-dusty-300 truncate mt-0.5">
                    {activeSpec.model}
                  </div>
                </div>
              </div>
            </div>
          </FormSection>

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

          <FormSection title="Dynamic Range Evaluation">
            <div className="flex flex-col gap-3 mb-2">
              <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400 uppercase tracking-tight">
                Noise Method
              </label>
              <RadioGroup
                value={noiseMethod}
                onChange={(v: 'dark' | 'hf') => onChange({ noiseMethod: v })}
                options={[
                  { value: 'dark', label: 'Dark Signal' },
                  { value: 'hf', label: 'Noise Floor' },
                ]}
              />
            </div>
          </FormSection>
        </div>

        <div className="px-6 py-4 border-t border-dusty-600 dark:border-midnight-600 bg-dusty-800 dark:bg-midnight-800 flex justify-end gap-3 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
          <AppButton onClick={onClose} variant="primary" className="px-8" icon={<Save size={16} />}>
            Close & Apply
          </AppButton>
        </div>
      </div>
    </>
  );
};
