import { useTranslation } from 'react-i18next';
import { LogEntry } from '../types';

interface Props {
  log: LogEntry;
}

export function LogMetadataView({ log }: Props) {
  const { t } = useTranslation();
  const result = log.resultSnapshot;
  const state = log.stateSnapshot;
  const meta = result?.solver_metadata || {};

  return (
    <div className="space-y-3 max-w-4xl font-mono text-[11px] leading-relaxed">
      {/* Settings Section from stateSnapshot */}
      {state && (
        <div className="text-dusty-400 dark:text-midnight-300">
          <span className="font-bold text-teal mr-2 uppercase tracking-wide">
            {t('lbl_metadata_settings')}
          </span>
          <span className="text-dusty-400 dark:text-midnight-400">
            [In:{' '}
            <span className="text-dusty-100 dark:text-gray-100">
              {state.inputAzimuth}°, {state.inputEllipticity}
            </span>
            ] [Out:{' '}
            <span className="text-dusty-100 dark:text-gray-100">
              {state.targetAzimuth}° (±{state.targetAzimuthDev}°),
              {state.targetEllipticity} (±{state.targetEllipticityDev})
            </span>
            ] [Range:{' '}
            <span className="text-dusty-100 dark:text-gray-100">
              {state.wlStart}-{state.wlEnd}
              {state.displayUnit}
            </span>
            ] [Mode:{' '}
            <span className="text-dusty-100 dark:text-gray-100 capitalize">{state.optMode}</span>]
            [Priority:{' '}
            <span className="text-dusty-100 dark:text-gray-100 capitalize">
              {state.priority}
              {state.priority === 'custom' &&
                ` (ell: ${state.weightEll}, az: ${state.weightAz}, pur: ${state.weightPur})`}
            </span>
            ]
          </span>
        </div>
      )}

      {/* Angles Section */}
      {result && result.angles && (
        <div className="text-dusty-400 dark:text-midnight-300 border-t border-dusty-600/50 dark:border-midnight-700/50 pt-2">
          <span className="font-bold text-teal mr-2 uppercase tracking-wide">
            {result.isRecalc ? t('lbl_metadata_angles_verified') : t('lbl_metadata_angles_found')}
          </span>
          <span className="text-dusty-100 dark:text-gray-100">
            {result.angles.map((a, i) => `φ${i + 1}=${a.toFixed(2)}°`).join(', ')}
          </span>
        </div>
      )}

      {/* Metrics Section */}
      {result && result.metrics && Object.keys(result.metrics).length > 0 && (
        <div className="text-dusty-400 dark:text-midnight-300 border-t border-dusty-600/50 dark:border-midnight-700/50 pt-2">
          <span className="font-bold text-teal mr-2 uppercase tracking-wide">
            {t('lbl_metadata_metrics', 'Metrics')}
          </span>
          <span className="text-dusty-100 dark:text-gray-100">
            {Object.entries(result.metrics)
              .map(([k, v]) => `${k}=${v.toFixed(5)}`)
              .join(' | ')}
          </span>
        </div>
      )}

      {/* Internal Strategy & Adaptive Weights */}
      {(meta.strategy || meta.applied_weights) && (
        <div className="text-dusty-400 dark:text-midnight-300 border-t border-dusty-600/50 dark:border-midnight-700/50 pt-2">
          <span className="font-bold text-teal mr-2 uppercase tracking-wide">
            {t('lbl_metadata_strategy', 'Strategy')}
          </span>
          <span className="text-dusty-100 dark:text-gray-100 italic">
            {String(meta.strategy || 'N/A')}
          </span>
          {meta.applied_weights && (
            <span className="ml-4 text-dusty-400 dark:text-midnight-400">
              [Weights:{' '}
              {Object.entries(meta.applied_weights)
                .map(([k, v]) => `${k}:${v}`)
                .join(', ')}
              ]
            </span>
          )}
        </div>
      )}

      {/* Tech Details Section */}
      <div className="pt-2 border-t border-dusty-600/50 dark:border-midnight-700/50 text-[10px] opacity-70 hover:opacity-100 transition-opacity">
        <span className="font-bold text-dusty-400 mr-2 uppercase tracking-wide">
          {t('lbl_metadata_tech_details')}
        </span>
        <span className="text-dusty-400 dark:text-midnight-400">
          {Object.keys(meta).filter((k) => k !== 'settings' && k !== 'achieved').length > 0 ? (
            Object.entries(meta)
              .filter(([k]) => k !== 'settings' && k !== 'achieved')
              .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
              .join(' | ')
          ) : (
            <span className="italic">None</span>
          )}
        </span>
      </div>
    </div>
  );
}
