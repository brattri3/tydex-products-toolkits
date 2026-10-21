import React from 'react';
import { useTranslation } from 'react-i18next';
import { Cpu, Gauge, Zap, CheckCircle2 } from 'lucide-react';

export const BentoPlatformStrip: React.FC = () => {
  const { t } = useTranslation();

  const specs = [
    {
      id: 'aperture',
      icon: <Cpu size={16} className="text-teal" />,
      value: 'Ø 10–50 mm',
      label: t('home_bento_spec_solver_lbl', 'Clear Aperture'),
      desc: t('home_bento_spec_solver_desc', 'Standard TYDEX Mounts'),
      valColor: 'text-teal-text dark:text-teal',
    },
    {
      id: 'spectrum',
      icon: <Gauge size={16} className="text-blue-600 dark:text-blue-400" />,
      value: '0.1–10.0 THz',
      label: t('home_bento_spec_spectrum_lbl', 'Spectral Coverage'),
      desc: t('home_bento_spec_spectrum_desc', 'Wavelength Range 30–3000 µm'),
      valColor: 'text-dusty-100 dark:text-midnight-100',
    },
    {
      id: 'accuracy',
      icon: <Zap size={16} className="text-amber-600 dark:text-amber-400" />,
      value: '± 1.5%',
      label: t('home_bento_spec_jones_lbl', 'Calibration Match'),
      desc: t('home_bento_spec_jones_desc', 'TDS / FTIR Verified Baseline'),
      valColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      id: 'passports',
      icon: <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />,
      value: 'PDF / CSV',
      label: t('home_bento_spec_wcag_lbl', 'Product Passports'),
      desc: t('home_bento_spec_wcag_desc', 'Certified TYDEX Test Reports'),
      valColor: 'text-emerald-600 dark:text-emerald-400',
    },
  ];

  return (
    <div
      data-testid="bento-platform-strip"
      className="bento-strip relative overflow-hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-700/80 rounded-3xl p-6 sm:p-8 lg:col-span-8 md:col-span-2 col-span-1 shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 w-full">
        {specs.map((spec) => (
          <div
            key={spec.id}
            data-testid="bento-spec-item"
            className="flex flex-col justify-between"
          >
            <div className="flex items-center gap-1.5 mb-2">
              {spec.icon}
              <span
                data-testid="bento-metric-lbl"
                className="text-xs font-semibold text-dusty-400 dark:text-midnight-300 uppercase tracking-wider"
              >
                {spec.label}
              </span>
            </div>

            <div
              data-testid="bento-metric-val"
              className={`font-mono tabular-nums tracking-normal text-xl sm:text-2xl lg:text-3xl font-bold mb-1 ${spec.valColor}`}
            >
              {spec.value}
            </div>

            <p
              data-testid="bento-metric-sub"
              className="text-[11px] sm:text-xs text-dusty-400 dark:text-midnight-400 leading-snug"
            >
              {spec.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
