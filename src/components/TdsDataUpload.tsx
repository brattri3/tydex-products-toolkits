import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Check, Loader2 } from 'lucide-react';
import { AppState, TdsData, FileData, FtirFileData } from '../types';
import { apiRequest } from '../lib/api';

interface TdsDataUploadProps {
  state: AppState;
  onChange: (updates: Partial<AppState>) => void;
}

export const TdsDataUpload = ({ state, onChange }: TdsDataUploadProps) => {
  const { t } = useTranslation();

  // Map file states from global AppState instead of local useState to ensure persistence on unmount
  const e45File = state.e45File || null;
  const e315File = state.e315File || null;

  const i0File = state.i0File || null;
  const i45File = state.i45File || null;
  const i90File = state.i90File || null;
  const i135File = state.i135File || null;

  const setE45File = (val: FileData | null) => onChange({ e45File: val });
  const setE315File = (val: FileData | null) => onChange({ e315File: val });
  const setI0File = (val: FtirFileData | null) => onChange({ i0File: val });
  const setI45File = (val: FtirFileData | null) => onChange({ i45File: val });
  const setI90File = (val: FtirFileData | null) => onChange({ i90File: val });
  const setI135File = (val: FtirFileData | null) => onChange({ i135File: val });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseTdsFile = async (file: File): Promise<FileData> => {
    const text = await file.text();
    const lines = text.trim().split('\n');
    const time_ps: number[] = [];
    const amplitude: number[] = [];
    for (const line of lines) {
      if (!line.trim() || line.startsWith('#') || line.startsWith('//')) continue;
      const parts = line.trim().split(/[\s,;]+/);
      if (parts.length >= 2) {
        time_ps.push(parseFloat(parts[0]));
        amplitude.push(parseFloat(parts[1]));
      }
    }
    return { time_ps, amplitude };
  };

  const parseFtirFile = async (file: File): Promise<FtirFileData> => {
    const text = await file.text();
    const lines = text.trim().split('\n');
    const frequency: number[] = [];
    const intensity: number[] = [];
    for (const line of lines) {
      if (!line.trim() || line.startsWith('#') || line.startsWith('//')) continue;
      const parts = line.trim().split(/[\s,;]+/);
      if (parts.length >= 2) {
        frequency.push(parseFloat(parts[0]));
        intensity.push(parseFloat(parts[1]));
      }
    }
    return { frequency, intensity };
  };

  const handleTdsUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'E45' | 'E315') => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const parsed = await parseTdsFile(file);
      if (type === 'E45') setE45File(parsed);
      else setE315File(parsed);
    } catch (err: any) {
      setError(`${t('status_error') || 'Error'}: ${err.message}`);
    }
    e.target.value = '';
  };

  const handleFtirUpload = async (e: React.ChangeEvent<HTMLInputElement>, angle: number) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const parsed = await parseFtirFile(file);
      if (angle === 0) setI0File(parsed);
      else if (angle === 45) setI45File(parsed);
      else if (angle === 90) setI90File(parsed);
      else if (angle === 135) setI135File(parsed);
    } catch (err: any) {
      setError(`${t('status_error') || 'Error'}: ${err.message}`);
    }
    e.target.value = '';
  };

  const handleAnalyzeTds = async () => {
    if (!e45File || !e315File) return;
    setError(null);
    setLoading(true);

    try {
      if (e45File.time_ps.length !== e315File.time_ps.length) {
        throw new Error('E45 and E315 files must have the same number of data points.');
      }

      const response = await apiRequest<TdsData>(`/api/tds/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          time_ps: e45File.time_ps,
          e45_amplitude: e45File.amplitude,
          e315_amplitude: e315File.amplitude,
          window_size: state.useExperimentalGating ? state.experimentalWindowSize : null,
        },
      });
      onChange({ experimentalData: response });
    } catch (err: any) {
      setError(`${t('status_error') || 'Error'}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeFtir = async () => {
    if (!i0File || !i45File || !i90File || !i135File) return;
    setError(null);
    setLoading(true);

    try {
      if (
        i0File.frequency.length !== i45File.frequency.length ||
        i45File.frequency.length !== i90File.frequency.length ||
        i90File.frequency.length !== i135File.frequency.length
      ) {
        throw new Error('FT-IR files must have the same number of data points.');
      }

      const response = await apiRequest<TdsData>(`/api/ftir/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          frequency_cm1: i0File.frequency,
          i_0: i0File.intensity,
          i_45: i45File.intensity,
          i_90: i90File.intensity,
          i_135: i135File.intensity,
        },
      });
      onChange({ experimentalData: response });
    } catch (err: any) {
      setError(`${t('status_error') || 'Error'}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const hasData = state.experimentalData !== null;
  const isTds = state.expSourceType === 'tds';

  const FileUploader = ({
    label,
    loaded,
    onUpload,
  }: {
    label: string;
    loaded: boolean;
    onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  }) => (
    <div className="flex items-center justify-between p-2.5 border border-dusty-600/50 dark:border-midnight-600/50 rounded-lg bg-dusty-900/30 dark:bg-midnight-900/30 transition-all">
      <span className="text-xs text-dusty-300 dark:text-midnight-300 font-medium">{label}</span>
      {loaded ? (
        <div className="flex items-center text-teal text-xs gap-1 py-0.5 px-2 bg-teal/10 rounded border border-teal/20 font-medium">
          <Check size={12} /> {t('lbl_loaded') || 'Loaded'}
        </div>
      ) : (
        <label className="cursor-pointer text-xs bg-dusty-700 dark:bg-midnight-750 hover:bg-dusty-600 dark:hover:bg-midnight-650 px-2.5 py-1 rounded-md text-dusty-200 dark:text-midnight-200 border border-dusty-600/30 dark:border-midnight-600/30 transition-colors font-medium">
          {t('lbl_upload_btn') || 'Upload'}
          <input type="file" accept=".txt,.dpt,.csv" className="hidden" onChange={onUpload} />
        </label>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-3.5 mt-2">
      {/* Type Switcher */}
      <div className="flex bg-dusty-600/20 dark:bg-midnight-950 p-[3px] rounded-lg border border-dusty-600/40 dark:border-midnight-600/30 max-w-[210px] mx-auto w-full mb-1">
        <button
          className={`flex-1 text-[11px] font-medium py-1.5 rounded-md transition-all duration-200 ${
            isTds
              ? 'bg-dusty-800 dark:bg-midnight-700 text-teal dark:text-teal font-semibold shadow-sm border border-dusty-600/20 dark:border-midnight-600/20'
              : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'
          }`}
          onClick={() => onChange({ expSourceType: 'tds' })}
        >
          THz-TDS
        </button>
        <button
          className={`flex-1 text-[11px] font-medium py-1.5 rounded-md transition-all duration-200 ${
            !isTds
              ? 'bg-dusty-800 dark:bg-midnight-700 text-teal dark:text-teal font-semibold shadow-sm border border-dusty-600/20 dark:border-midnight-600/20'
              : 'text-dusty-400 dark:text-midnight-400 hover:text-dusty-100 dark:hover:text-midnight-100'
          }`}
          onClick={() => onChange({ expSourceType: 'ftir' })}
        >
          FT-IR
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {isTds ? (
          <>
            <FileUploader
              label={t('lbl_upload_e45') || 'E+45° scan (txt)'}
              loaded={!!e45File}
              onUpload={(e) => handleTdsUpload(e, 'E45')}
            />
            <FileUploader
              label={t('lbl_upload_e315') || 'E-45° (315°) scan (txt)'}
              loaded={!!e315File}
              onUpload={(e) => handleTdsUpload(e, 'E315')}
            />
          </>
        ) : (
          <>
            <div className="text-[10px] uppercase tracking-wider text-teal dark:text-teal font-semibold mb-[-4px] text-center bg-teal/5 py-1 rounded border border-teal/10">
              {t('lbl_ftir_spectra_formula') || 'Spectra T(θ) = I_sam(θ)/I_bg(θ)'}
            </div>
            <FileUploader
              label={t('lbl_upload_i0') || 'T(0°) Intensity'}
              loaded={!!i0File}
              onUpload={(e) => handleFtirUpload(e, 0)}
            />
            <FileUploader
              label={t('lbl_upload_i45') || 'T(45°) Intensity'}
              loaded={!!i45File}
              onUpload={(e) => handleFtirUpload(e, 45)}
            />
            <FileUploader
              label={t('lbl_upload_i90') || 'T(90°) Intensity'}
              loaded={!!i90File}
              onUpload={(e) => handleFtirUpload(e, 90)}
            />
            <FileUploader
              label={t('lbl_upload_i135') || 'T(135°) Intensity'}
              loaded={!!i135File}
              onUpload={(e) => handleFtirUpload(e, 135)}
            />
          </>
        )}
      </div>

      {/* TDS Settings */}
      {isTds ? (
        <div className="flex flex-col gap-2 p-2.5 border border-dusty-600/50 dark:border-midnight-600/50 rounded-lg bg-dusty-950/20 dark:bg-midnight-950/30">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={state.useExperimentalGating}
              onChange={(e) => onChange({ useExperimentalGating: e.target.checked })}
              className="rounded border-dusty-500 dark:border-midnight-500 bg-dusty-900 dark:bg-midnight-900 text-teal focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-xs text-dusty-200 dark:text-midnight-200 font-medium">
              {t('lbl_gating_enable') || 'Временная фильтрация (Окно Гаусса)'}
            </span>
          </label>

          {state.useExperimentalGating && (
            <div className="flex items-center justify-between gap-2 pl-5.5 transition-all">
              <span className="text-[11px] text-dusty-400 dark:text-midnight-400 font-medium">
                {t('lbl_gating_window_pts') || 'Ширина окна (точек):'}
              </span>
              <input
                type="number"
                value={state.experimentalWindowSize}
                min={10}
                max={10000}
                step={50}
                onChange={(e) =>
                  onChange({ experimentalWindowSize: parseInt(e.target.value) || 500 })
                }
                className="w-20 text-center text-xs py-0.5 border border-dusty-600 dark:border-midnight-600 bg-dusty-900 dark:bg-midnight-900 rounded-md text-dusty-100 dark:text-midnight-100 focus:outline-none focus:border-teal"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="text-[11px] text-dusty-400 dark:text-midnight-400 italic text-center py-1 bg-dusty-900/10 dark:bg-midnight-900/10 rounded">
          {t('lbl_gating_not_applicable') || 'Временная фильтрация применяется только для TDS'}
        </div>
      )}

      {/* Experimental Offsets */}
      <div className="flex flex-col gap-2 p-2.5 border border-dusty-600/50 dark:border-midnight-600/50 rounded-lg bg-dusty-950/20 dark:bg-midnight-950/30">
        <div className="flex items-center justify-between gap-2 transition-all">
          <span className="text-[11px] text-dusty-400 dark:text-midnight-400 font-medium whitespace-pre-wrap leading-tight">
            {t('lbl_exp_azimuth_offset')}
          </span>
          <input
            type="number"
            value={state.expAzimuthOffset || 0}
            step={0.5}
            title={t('lbl_exp_azimuth_offset_title')}
            onChange={(e) => onChange({ expAzimuthOffset: parseFloat(e.target.value) || 0 })}
            className="w-20 text-center text-xs py-0.5 border border-dusty-600 dark:border-midnight-600 bg-dusty-900 dark:bg-midnight-900 rounded-md text-dusty-100 dark:text-midnight-100 focus:outline-none focus:border-teal"
          />
        </div>
        <label className="flex items-center justify-between gap-2 transition-all cursor-pointer">
          <span
            className="text-[11px] text-dusty-400 dark:text-midnight-400 font-medium whitespace-pre-wrap leading-tight"
            title={t('lbl_exp_azimuth_flip_title')}
          >
            {t('lbl_exp_azimuth_flip')}
          </span>
          <input
            type="checkbox"
            checked={state.expAzimuthFlip || false}
            onChange={(e) => onChange({ expAzimuthFlip: e.target.checked })}
            className="rounded border-dusty-500 dark:border-midnight-500 bg-dusty-900 dark:bg-midnight-900 text-teal focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-2 transition-all cursor-pointer">
          <span
            className="text-[11px] text-dusty-400 dark:text-midnight-400 font-medium whitespace-pre-wrap leading-tight"
            title={t('lbl_exp_azimuth_unfold_title')}
          >
            {t('lbl_exp_azimuth_unfold')}
          </span>
          <input
            type="checkbox"
            checked={state.expAzimuthUnfold || false}
            onChange={(e) => onChange({ expAzimuthUnfold: e.target.checked })}
            className="rounded border-dusty-500 dark:border-midnight-500 bg-dusty-900 dark:bg-midnight-900 text-teal focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
          />
        </label>
      </div>

      {error && (
        <div className="text-xs text-red-400 dark:text-red-400/90 font-medium bg-red-400/10 border border-red-400/20 p-2 rounded-lg text-center animate-pulse">
          {error}
        </div>
      )}

      <div className="flex items-center gap-2 mt-1">
        <button
          className="flex-1 bg-teal dark:bg-teal hover:bg-teal/90 text-white dark:text-white py-2 rounded-lg text-xs font-bold shadow-md flex justify-center items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed border border-teal/20"
          disabled={
            (isTds && (!e45File || !e315File)) ||
            (!isTds && (!i0File || !i45File || !i90File || !i135File)) ||
            loading
          }
          onClick={isTds ? handleAnalyzeTds : handleAnalyzeFtir}
        >
          {loading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            t('lbl_calculate_spectra') || 'Рассчитать спектры'
          )}
        </button>
        {hasData && (
          <button
            className="p-2 text-red-400 dark:text-red-400/90 hover:bg-red-400/10 rounded-lg border border-red-400/20 transition-all shadow-sm"
            onClick={() =>
              onChange({
                experimentalData: null,
                e45File: null,
                e315File: null,
                i0File: null,
                i45File: null,
                i90File: null,
                i135File: null,
              })
            }
            title={t('lbl_clear') || 'Очистить данные'}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
};
