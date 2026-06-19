export function downloadCSV(filename: string, content: string) {
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function generateSpectralDataCSV(plots: any, uncertainty?: any, t?: (key: string) => string, lang?: string, state?: any) {
  if (!plots || !plots.wavelengths) return '';
  
  const isRu = lang ? lang.startsWith('ru') : true;
  const delimiter = isRu ? ';' : ',';
  
  const getHeader = (key: string, def: string) => {
    if (t) {
      const trans = t(key);
      if (trans && trans !== key) return trans;
    }
    return def;
  };

  const hasUncertainty = !!(uncertainty && uncertainty.wl && uncertainty.wl.length > 0);
  const headers = [
    getHeader('csv_header_wavelength', isRu ? 'Длина волны мкм' : 'Wavelength (um)'),
    getHeader('csv_header_frequency', isRu ? 'Частота ТГц' : 'Frequency (THz)'),
    getHeader('csv_header_azimuth', isRu ? 'Азимут' : 'Azimuth'),
    getHeader('csv_header_ellipticity', isRu ? 'Эллиптичность' : 'Ellipticity'),
    getHeader('csv_header_retardation', isRu ? 'Ретардация' : 'Retardation'),
    getHeader('csv_header_eoa', isRu ? 'Эффективная ось' : 'EOA')
  ];
  
  if (hasUncertainty) {
    if (uncertainty.azimuth?.min) {
      headers.push(
        getHeader('csv_header_azimuth_min', isRu ? 'Азимут мин' : 'Azimuth min'),
        getHeader('csv_header_azimuth_max', isRu ? 'Азимут макс' : 'Azimuth max')
      );
    }
    if (uncertainty.ellipticity?.min) {
      headers.push(
        getHeader('csv_header_ellipticity_min', isRu ? 'Эллиптичность мин' : 'Ellipticity min'),
        getHeader('csv_header_ellipticity_max', isRu ? 'Эллиптичность макс' : 'Ellipticity max')
      );
    }
    if (uncertainty.retardation?.min) {
      headers.push(
        getHeader('csv_header_retardation_min', isRu ? 'Ретардация мин' : 'Retardation min'),
        getHeader('csv_header_retardation_max', isRu ? 'Ретардация макс' : 'Retardation max')
      );
    }
    if (uncertainty.eoa?.min) {
      headers.push(
        getHeader('csv_header_eoa_min', isRu ? 'EOA мин' : 'EOA min'),
        getHeader('csv_header_eoa_max', isRu ? 'EOA макс' : 'EOA max')
      );
    }
  }

  const exp = state?.showExperimentalOverlay ? state.experimentalData : null;
  const expLen = exp?.frequency_thz ? exp.frequency_thz.length : 0;

  if (exp && expLen > 0) {
    headers.push(
      getHeader('csv_header_exp_wavelength', isRu ? 'Эксп. Длина волны мкм' : 'Exp Wavelength (um)'),
      getHeader('csv_header_exp_frequency', isRu ? 'Эксп. Частота ТГц' : 'Exp Frequency (THz)'),
      getHeader('csv_header_exp_azimuth', isRu ? 'Эксп. Азимут' : 'Exp Azimuth'),
      getHeader('csv_header_exp_ellipticity', isRu ? 'Эксп. Эллиптичность' : 'Exp Ellipticity'),
      getHeader('csv_header_exp_transmission', isRu ? 'Эксп. Пропускание' : 'Exp Transmission')
    );
  }

  const rows = [];
  rows.push(headers.join(delimiter));

  let singularityThz = 0;
  if (exp && exp.frequency_thz) {
    let maxEll = -1;
    exp.ellipticity_deg.forEach((ell: number, i: number) => {
      if (Math.abs(ell) > maxEll) {
        maxEll = Math.abs(ell);
        singularityThz = exp.frequency_thz[i];
      }
    });
  }

  const wrapAngle = (val: number | null | undefined, mode: '-90_90' | '0_180') => {
    if (val === null || val === undefined) return val;
    if (mode === '0_180') {
      return ((val % 180) + 180) % 180;
    } else {
      const unmodded = ((val + 90) % 180 + 180) % 180 - 90;
      return unmodded === -90 && val > 0 ? 90 : unmodded;
    }
  };

  const len = plots.wavelengths.length;
  const maxLen = Math.max(len, expLen);

  for (let i = 0; i < maxLen; i++) {
    const formatFloat = (num: number) => {
      const str = num.toFixed(4);
      return isRu ? str.replace('.', ',') : str;
    };

    const row = [];

    if (i < len) {
      const wl = plots.wavelengths[i];
      const freq = 299.792458 / wl;
      
      const wlStr = formatFloat(wl);
      const freqStr = formatFloat(freq);
      const azStr = (plots.azimuth && plots.azimuth[i] !== undefined) ? formatFloat(plots.azimuth[i]) : '';
      const ellStr = (plots.ellipticity && plots.ellipticity[i] !== undefined) ? formatFloat(plots.ellipticity[i]) : '';
      const retStr = (plots.retardation && plots.retardation[i] !== undefined) ? formatFloat(plots.retardation[i]) : '';
      const eoaStr = (plots.eoa && plots.eoa[i] !== undefined) ? formatFloat(plots.eoa[i]) : '';
      
      row.push(wlStr, freqStr, azStr, ellStr, retStr, eoaStr);
      
      if (hasUncertainty) {
        let uIdx = i;
        if (uncertainty.wl[i] !== wl) {
          const foundIdx = uncertainty.wl.findIndex((w: number) => Math.abs(w - wl) < 1e-5);
          if (foundIdx !== -1) {
            uIdx = foundIdx;
          }
        }
        
        const formatVal = (arr: number[] | undefined, idx: number) => {
          if (!arr || arr[idx] === undefined) return '';
          return formatFloat(arr[idx]);
        };
        
        if (uncertainty.azimuth?.min) {
          row.push(formatVal(uncertainty.azimuth.min, uIdx), formatVal(uncertainty.azimuth.max, uIdx));
        }
        if (uncertainty.ellipticity?.min) {
          row.push(formatVal(uncertainty.ellipticity.min, uIdx), formatVal(uncertainty.ellipticity.max, uIdx));
        }
        if (uncertainty.retardation?.min) {
          row.push(formatVal(uncertainty.retardation.min, uIdx), formatVal(uncertainty.retardation.max, uIdx));
        }
        if (uncertainty.eoa?.min) {
          row.push(formatVal(uncertainty.eoa.min, uIdx), formatVal(uncertainty.eoa.max, uIdx));
        }
      }
    } else {
      // Pad empty columns for theoretical data
      row.push('', '', '', '', '', '');
      if (hasUncertainty) {
        if (uncertainty.azimuth?.min) row.push('', '');
        if (uncertainty.ellipticity?.min) row.push('', '');
        if (uncertainty.retardation?.min) row.push('', '');
        if (uncertainty.eoa?.min) row.push('', '');
      }
    }

    if (exp && expLen > 0) {
      if (i < expLen) {
        const thz = exp.frequency_thz[i];
        const wl = thz > 0 ? 299.792458 / thz : 0;
        const rawEll = exp.ellipticity_deg[i];
        let rawAz = exp.azimuth_deg[i];

        if (state?.expAzimuthFlip) {
          rawAz = -rawAz;
        }
        if (state?.expAzimuthUnfold && thz > singularityThz) {
          rawAz = 180 - rawAz;
        }
        rawAz += (state?.expAzimuthOffset || 0);
        // We match PlotPanel's default wrapped azimuth mode '-90_90'
        const adjustedAz = wrapAngle(rawAz, '-90_90') as number;
        // Transform ellipticity to tan form to match theoretical values
        const adjustedEll = Math.tan(rawEll * Math.PI / 180);

        row.push(
          formatFloat(wl),
          formatFloat(thz),
          formatFloat(adjustedAz),
          formatFloat(adjustedEll),
          exp.transmission && exp.transmission[i] !== undefined ? formatFloat(exp.transmission[i]) : ''
        );
      } else {
        row.push('', '', '', '', '');
      }
    }
    
    rows.push(row.join(delimiter));
  }

  return rows.join('\n');
}
