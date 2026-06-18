import React from 'react';
import { useTranslation } from 'react-i18next';
import { HelpCircle } from 'lucide-react';
import { Tooltip } from './Tooltip';
import { AppMetrics } from '../types';
import clsx from 'clsx';

interface MetricsPanelProps {
  metrics: AppMetrics | null;
  thresholds: {
    rms_ell: [number, number];
    rms_az: [number, number];
    bw_ell: [number, number];
    bw_az: [number, number];
    stab: [number, number];
    pur: [number, number];
  };
}

const MetricItem = ({ 
  label, 
  value, 
  help, 
  unit = '',
  format = '.5f', 
  status,
  target
}: { 
  label: string; 
  value: number | undefined; 
  help: string; 
  unit?: string;
  format?: string;
  status: 'good' | 'warn' | 'bad' | 'idle';
  target: string;
}) => {
  const formatValue = (v: number) => {
    if (format === '.1f') return v.toFixed(1) + unit;
    if (format === '.3f') return v.toFixed(3) + unit;
    if (format === '.2f') return v.toFixed(2) + unit;
    return v.toFixed(5) + unit;
  };

  return (
    <div className="flex flex-col gap-1 min-w-[120px] flex-1">
      <div className="flex items-center gap-1 w-max">
        <span className="text-[10px] font-bold text-dusty-400 dark:text-midnight-400 uppercase tracking-wider">{label}</span>
        <Tooltip text={help}>
          <HelpCircle size={10} className="text-dusty-500 dark:text-midnight-500" />
        </Tooltip>
      </div>

      <div className={clsx(
        "text-lg font-mono font-bold transition-colors leading-tight",
        status === 'good' && "text-emerald-600 dark:text-emerald-500",
        status === 'warn' && "text-amber-500 dark:text-amber-400",
        status === 'bad' && "text-rose-600 dark:text-rose-500",
        status === 'idle' && "text-dusty-500 dark:text-midnight-500"
      )}>
        {value !== undefined ? formatValue(value) : '---'}
      </div>
      
      <div className="text-[9px] font-medium text-dusty-400 dark:text-midnight-400">
        {target}
      </div>
    </div>
  );
};

export const MetricsPanel: React.FC<MetricsPanelProps> = ({ metrics, thresholds }) => {
  const { t } = useTranslation();

  const getStatus = (val: number | undefined, threshold: [number, number], reverse = false) => {
    if (val === undefined) return 'idle';
    const [good, bad] = threshold;
    if (!reverse) {
      if (val <= good) return 'good';
      if (val <= bad) return 'warn';
      return 'bad';
    } else {
      if (val >= good) return 'good';
      if (val >= bad) return 'warn';
      return 'bad';
    }
  };

  return (
    <div className="bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 rounded-xl shadow-sm p-4 h-auto transition-colors duration-300">
      <div className="flex items-center justify-between border-b border-dusty-600 dark:border-midnight-600 pb-2 mb-4 transition-colors duration-300">
        <h2 className="font-bold text-dusty-100 dark:text-midnight-100 text-sm italic">{t('lbl_metrics')}</h2>
        {!metrics && <span className="text-[10px] text-dusty-400 dark:text-midnight-400 animate-pulse">{t('status_idle')}...</span>}
      </div>

      <div className="flex flex-wrap gap-4 md:gap-6 items-start justify-between">
        <MetricItem 
          label={t('metrics_az_rms')}
          value={metrics?.avg_az_err_deg}
          unit="°"
          format=".2f"
          help={t('help_az_rms_desc')}
          status={getStatus(metrics?.avg_az_err_deg, thresholds.rms_az)}
          target={`target: < ${thresholds.rms_az[0]}°`}
        />
        <MetricItem 
          label={t('metrics_az_bw')}
          value={metrics?.bandwidth_az}
          unit="%"
          format=".1f"
          help={t('help_az_bw_desc')}
          status={getStatus(metrics?.bandwidth_az, thresholds.bw_az, true)}
          target={`target: > ${thresholds.bw_az[0]}%`}
        />
        <MetricItem 
          label={t('metrics_ell_rms')}
          value={metrics?.rms_ell}
          format=".5f"
          help={t('help_ell_rms_desc')}
          status={getStatus(metrics?.rms_ell, thresholds.rms_ell)}
          target={`target: < ${thresholds.rms_ell[0]}`}
        />
        <MetricItem 
          label={t('metrics_ell_bw')}
          value={metrics?.bandwidth_ell}
          unit="%"
          format=".1f"
          help={t('help_ell_bw_desc')}
          status={getStatus(metrics?.bandwidth_ell, thresholds.bw_ell, true)}
          target={`target: > ${thresholds.bw_ell[0]}%`}
        />
        <MetricItem 
          label={t('metrics_stab')}
          value={metrics?.stability_index}
          help={t('help_stab_desc')}
          status={getStatus(metrics?.stability_index, thresholds.stab)}
          target={`target: < ${thresholds.stab[0]}`}
        />
        <MetricItem 
          label={t('metrics_purity')}
          value={metrics?.avg_purity}
          format=".3f"
          help={t('help_purity_desc')}
          status={getStatus(metrics?.avg_purity, thresholds.pur, false)}
          target={`limit: < ${thresholds.pur[0]}`}
        />
      </div>
    </div>
  );
};
