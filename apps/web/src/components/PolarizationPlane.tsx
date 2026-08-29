import React, { useMemo, useState, useEffect } from 'react';
import Plot from 'react-plotly.js';

import { getTriadColor } from '../lib/visuals';
import { useTranslation } from 'react-i18next';

interface SpectralData {
  wavelengths: number[];
  azimuth: number[];
  ellipticity: number[];
}

interface PolarizationPlaneProps {
  input: { az: number; ell: number };
  target: { az: number; ell: number };
  targetTolerance: { az: number; ell: number };
  track: { az: number; ell: number; type?: string }[];
  reachabilityPoints?: number[][];
  spectralData: SpectralData | null;
  optMode: 'mono' | 'achromatic';
  wlStart: number;
  wlEnd: number;
  displayUnit: 'um' | 'thz';
  azimuthUnit?: 'deg' | 'rad';
  ellipticityUnit?: 'a/b' | 'deg';
}

function getReImGamma(
  az: number,
  ell: number,
  azUnit: 'deg' | 'rad' = 'deg',
  ellUnit: 'a/b' | 'deg' = 'a/b'
) {
  const chi = ellUnit === 'deg' ? (ell * Math.PI) / 180 : Math.atan(ell);
  const psi = azUnit === 'rad' ? az : (az * Math.PI) / 180;
  const denominator = 1 + Math.cos(2 * chi) * Math.cos(2 * psi);
  if (Math.abs(denominator) < 1e-6) return [0, 0];
  const re = (Math.cos(2 * chi) * Math.sin(2 * psi)) / denominator;
  const im = Math.sin(2 * chi) / denominator;
  return [re, im];
}

export const PolarizationPlane = React.memo<PolarizationPlaneProps>(
  ({
    input,
    target,
    targetTolerance,
    track,
    reachabilityPoints,
    spectralData,
    optMode,
    wlStart,
    wlEnd,
    displayUnit,
    azimuthUnit = 'deg',
    ellipticityUnit = 'a/b',
  }) => {
    const { t } = useTranslation();
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
      const observer = new MutationObserver(() => {
        setIsDark(document.documentElement.classList.contains('dark'));
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      return () => observer.disconnect();
    }, []);

    const dataLayout = useMemo(() => {
      const azSuffix = azimuthUnit === 'rad' ? ' rad' : '°';
      const ellSuffix = ellipticityUnit === 'deg' ? '°' : '';
      const ellFormat = ellipticityUnit === 'deg' ? '1f' : '3f';
      const traces: any[] = [];
      const shapes: any[] = [];
      const annotations: any[] = [];
      const isThz = displayUnit === 'thz';

      // Chi list (-30, -15, 15, 30) -> degrees
      const chiListDeg = [-30, -15, 15, 30];
      chiListDeg.forEach((deg) => {
        const chi = (deg * Math.PI) / 180;
        const cy = 1 / Math.sin(2 * chi);
        const r = Math.abs(1 / Math.tan(2 * chi));
        shapes.push({
          type: 'circle',
          x0: -r,
          y0: cy - r,
          x1: r,
          y1: cy + r,
          line: {
            color: isDark ? 'rgba(59, 130, 246, 0.55)' : 'rgba(29, 78, 216, 0.48)',
            width: 1.2,
            dash: 'solid',
          },
        });
      });

      // Psi list (15, 30, 45, 60, 75)
      const psiListDeg = [15, 30, 45, 60, 75];
      psiListDeg.forEach((deg) => {
        const psi = (deg * Math.PI) / 180;
        const cx = -1 / Math.tan(2 * psi);
        const r = Math.abs(1 / Math.sin(2 * psi));
        shapes.push({
          type: 'circle',
          x0: cx - r,
          y0: -r,
          x1: cx + r,
          y1: r,
          line: {
            color: isDark ? 'rgba(239, 68, 68, 0.55)' : 'rgba(185, 28, 28, 0.48)',
            width: 1.2,
            dash: 'dash',
          },
        });
      });

      // axes
      const axisColor = isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(15, 23, 42, 0.45)';
      shapes.push({
        type: 'line',
        x0: -10,
        y0: 0,
        x1: 10,
        y1: 0,
        line: { color: axisColor, width: 1.5 },
      });
      shapes.push({
        type: 'line',
        x0: 0,
        y0: -10,
        x1: 0,
        y1: 10,
        line: { color: axisColor, width: 1.5, dash: 'dash' },
      });

      // Initial input point
      const [s0Re, s0Im] = getReImGamma(input.az, input.ell, azimuthUnit, ellipticityUnit);

      // Reachability Cloud
      if (reachabilityPoints && reachabilityPoints.length > 0) {
        const rcx = [],
          rcy = [];
        for (let i = 0; i < reachabilityPoints.length; i++) {
          const [s1, s2, s3] = reachabilityPoints[i];
          const denominator = 1 + s1;
          if (denominator > 1e-6) {
            rcx.push(s2 / denominator);
            rcy.push(s3 / denominator);
          }
        }
        traces.push({
          type: 'scatter',
          mode: 'markers',
          name: t('lbl_reachability_cloud') || 'Reachability Cloud',
          x: rcx,
          y: rcy,
          marker: { color: '#10b981', opacity: 0.3, size: 2 },
          hoverinfo: 'none',
        });
      }

      // Dynamic points
      if (spectralData && spectralData.wavelengths.length > 0) {
        const c = 299.792458;
        const displayVals = isThz
          ? spectralData.wavelengths.map((w: number) => c / w)
          : spectralData.wavelengths;

        let minVal = Math.min(wlStart, wlEnd);
        let maxVal = Math.max(wlStart, wlEnd);
        if (minVal >= maxVal) {
          minVal = Math.min(...displayVals);
          maxVal = Math.max(...displayVals);
        }

        const centerVal = (minVal + maxVal) / 2;
        let centerIdx = 0;
        let minDiff = Infinity;
        for (let i = 0; i < displayVals.length; i++) {
          const d = Math.abs(displayVals[i] - centerVal);
          if (d < minDiff) {
            minDiff = d;
            centerIdx = i;
          }
        }

        if (optMode === 'achromatic') {
          // Colorbar (invisible trace)
          const steps_cb = 50;
          const cb_vals = [];
          const cb_colors: string[] = [];
          for (let i = 0; i <= steps_cb; i++) {
            const v = minVal + (maxVal - minVal) * (i / steps_cb);
            cb_vals.push(v);
            cb_colors.push(getTriadColor(v, minVal, maxVal, isDark));
          }

          traces.push({
            type: 'scatter',
            mode: 'markers',
            x: [null],
            y: [null],
            marker: {
              showscale: true,
              cmin: minVal,
              cmax: maxVal,
              color: [minVal, maxVal],
              colorscale: cb_vals.map((_, i) => [i / steps_cb, cb_colors[i]]),
              colorbar: {
                thickness: 8,
                len: 0.3,
                x: 0.98,
                y: 0.02,
                yanchor: 'bottom',
                xanchor: 'right',
                title: {
                  text: isThz ? 'ν (THz)' : 'λ (μm)',
                  font: { size: 9, color: isDark ? '#E4EAF1' : '#1E293B' },
                },
                tickfont: { size: 8, color: isDark ? '#899DB7' : '#64748B' },
              },
            },
            showlegend: false,
            hoverinfo: 'none',
          });

          const ax = [],
            ay = [],
            ap_colors = [],
            ap_custom = [];
          const step = Math.max(1, Math.floor(displayVals.length / 100));
          for (let i = 0; i < displayVals.length; i += step) {
            const v = displayVals[i];
            if (v < minVal || v > maxVal) continue;
            if (i === centerIdx) continue;
            const [re, im] = getReImGamma(
              spectralData.azimuth[i],
              spectralData.ellipticity[i],
              azimuthUnit,
              ellipticityUnit
            );
            ax.push(re);
            ay.push(im);
            ap_colors.push(getTriadColor(v, minVal, maxVal, isDark));
            ap_custom.push([v, spectralData.azimuth[i], spectralData.ellipticity[i], i]);
          }

          traces.push({
            type: 'scatter',
            mode: 'markers',
            name: t('lbl_spectral_results'),
            x: ax,
            y: ay,
            marker: { size: 4, color: ap_colors, opacity: 0.7 },
            customdata: ap_custom,
            hovertemplate: `${isThz ? 'ν' : 'λ'}: %{customdata[0]:.2f}<br>${t('chart_az') || 'Azimuth'}: %{customdata[1]:.1f}${azSuffix}<br>${t('chart_ell') || 'Ellipticity'}: %{customdata[2]:.${ellFormat}}${ellSuffix}<extra></extra>`,
          });

          // Center
          const [cre, cim] = getReImGamma(
            spectralData.azimuth[centerIdx],
            spectralData.ellipticity[centerIdx],
            azimuthUnit,
            ellipticityUnit
          );
          // Spectral Trajectory curve connecting all wavelengths sequentially
          const lineRx: number[] = [];
          const lineRy: number[] = [];
          const lineCustom: any[] = [];
          for (let i = 0; i < displayVals.length; i++) {
            const v = displayVals[i];
            if (v < minVal || v > maxVal) continue;
            const [re, im] = getReImGamma(
              spectralData.azimuth[i],
              spectralData.ellipticity[i],
              azimuthUnit,
              ellipticityUnit
            );
            lineRx.push(re);
            lineRy.push(im);
            lineCustom.push([v, spectralData.azimuth[i], spectralData.ellipticity[i], i]);
          }
          traces.push({
            type: 'scatter',
            mode: 'lines',
            name: t('lbl_spectral_trajectory') || 'Spectral Trajectory',
            x: lineRx,
            y: lineRy,
            line: {
              color: isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(15, 23, 42, 0.4)',
              width: 2.5,
            },
            customdata: lineCustom,
            hoverinfo: 'none',
          });

          // Spectral Ray Shadows connecting starting state S0 to each outcome
          const raysRx: any[] = [];
          const raysRy: any[] = [];
          const rayStep = Math.max(1, Math.floor(displayVals.length / 25));
          for (let i = 0; i < displayVals.length; i += rayStep) {
            const v = displayVals[i];
            if (v < minVal || v > maxVal) continue;
            const [re, im] = getReImGamma(
              spectralData.azimuth[i],
              spectralData.ellipticity[i],
              azimuthUnit,
              ellipticityUnit
            );
            raysRx.push(s0Re, re, null);
            raysRy.push(s0Im, im, null);
          }
          traces.push({
            type: 'scatter',
            mode: 'lines',
            name: t('lbl_spectral_rays') || 'Spectral Rays',
            x: raysRx,
            y: raysRy,
            line: {
              color: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)',
              width: 1.2,
            },
            hoverinfo: 'none',
            showlegend: false,
          });

          traces.push({
            type: 'scatter',
            mode: 'markers',
            name: t('lbl_center'),
            x: [cre],
            y: [cim],
            marker: {
              size: 8,
              color: getTriadColor(displayVals[centerIdx], minVal, maxVal, isDark),
              line: { color: 'white', width: 1 },
            },
            customdata: [
              [
                displayVals[centerIdx],
                spectralData.azimuth[centerIdx],
                spectralData.ellipticity[centerIdx],
                centerIdx,
              ],
            ],
            hovertemplate: `<b>${t('lbl_center') || 'Center'}</b><br>${isThz ? 'ν' : 'λ'}: %{customdata[0]:.2f}<br>${t('chart_az') || 'Azimuth'}: %{customdata[1]:.1f}${azSuffix}<br>${t('chart_ell') || 'Ellipticity'}: %{customdata[2]:.${ellFormat}}${ellSuffix}<extra></extra>`,
          });
        } else {
          // Mono mode
          const [re, im] = getReImGamma(
            spectralData.azimuth[0],
            spectralData.ellipticity[0],
            azimuthUnit,
            ellipticityUnit
          );
          traces.push({
            type: 'scatter',
            mode: 'markers',
            name: t('lbl_result'),
            x: [re],
            y: [im],
            marker: {
              size: 10,
              color: '#e65100',
              symbol: 'diamond',
              line: { color: 'white', width: 1 },
            },
            customdata: [[spectralData.azimuth[0], spectralData.ellipticity[0]]],
            hovertemplate: `<b>${t('lbl_result') || 'Result'}</b><br>${t('chart_az') || 'Azimuth'}: %{customdata[0]:.1f}${azSuffix}<br>${t('chart_ell') || 'Ellipticity'}: %{customdata[1]:.${ellFormat}}${ellSuffix}<extra></extra>`,
          });
        }
      }

      traces.push({
        type: 'scatter',
        mode: 'markers',
        name: t('lbl_initial_s0') || 'Initial (S0)',
        x: [s0Re],
        y: [s0Im],
        marker: { color: '#3b82f6', size: 10, line: { color: 'white', width: 1 } },
        customdata: [[input.az, input.ell]],
        hovertemplate: `${t('tt_initial_state') || 'Initial State'}<br>${t('chart_az') || 'Azimuth'}: %{customdata[0]:.1f}${azSuffix}<br>${t('chart_ell') || 'Ellipticity'}: %{customdata[1]:.${ellFormat}}${ellSuffix}<extra></extra>`,
      });

      // Target point
      const [tRe, tIm] = getReImGamma(target.az, target.ell, azimuthUnit, ellipticityUnit);
      traces.push({
        type: 'scatter',
        mode: 'markers',
        name: t('lbl_target_t') || 'Target (T)',
        x: [tRe],
        y: [tIm],
        marker: { color: '#a855f7', size: 10, line: { color: 'white', width: 1 } },
        customdata: [[target.az, target.ell, targetTolerance.az, targetTolerance.ell]],
        hovertemplate: `${t('tt_target_state') || 'Target State'}<br>${t('chart_az') || 'Azimuth'}: %{customdata[0]:.1f}${azSuffix} ±%{customdata[2]:.1f}${azSuffix}<br>${t('chart_ell') || 'Ellipticity'}: %{customdata[1]:.${ellFormat}}${ellSuffix} ±%{customdata[3]:.${ellFormat}}${ellSuffix}<extra></extra>`,
      });

      // Tolerance Polygon
      const tolX = [],
        tolY = [];
      const steps_tol = 60;
      const tolAz = targetTolerance.az;
      const tolEll = targetTolerance.ell;

      for (let i = 0; i <= steps_tol; i++) {
        const az = target.az - tolAz + (2 * tolAz * i) / steps_tol;
        const [re, im] = getReImGamma(az, Math.max(-1, target.ell - tolEll));
        tolX.push(re);
        tolY.push(im);
      }
      for (let i = 1; i <= steps_tol; i++) {
        const el =
          Math.max(-1, target.ell - tolEll) +
          ((Math.min(1, target.ell + tolEll) - Math.max(-1, target.ell - tolEll)) * i) / steps_tol;
        const [re, im] = getReImGamma(target.az + tolAz, el, azimuthUnit, ellipticityUnit);
        tolX.push(re);
        tolY.push(im);
      }
      for (let i = 1; i <= steps_tol; i++) {
        const az = target.az + tolAz - (2 * tolAz * i) / steps_tol;
        const [re, im] = getReImGamma(az, Math.min(1, target.ell + tolEll));
        tolX.push(re);
        tolY.push(im);
      }
      for (let i = 1; i <= steps_tol; i++) {
        const el =
          Math.min(1, target.ell + tolEll) -
          ((Math.min(1, target.ell + tolEll) - Math.max(-1, target.ell - tolEll)) * i) / steps_tol;
        const [re, im] = getReImGamma(target.az - tolAz, el, azimuthUnit, ellipticityUnit);
        tolX.push(re);
        tolY.push(im);
      }
      tolX.push(tolX[0]);
      tolY.push(tolY[0]);

      traces.push({
        type: 'scatter',
        mode: 'lines',
        name: t('lbl_tolerance') || 'Tolerance',
        x: tolX,
        y: tolY,
        line: { color: '#ef4444', width: 2.5 },
        hoverinfo: 'none',
      });

      // Track
      const validTrack = track.filter(
        (pt) => pt.az !== undefined && pt.az !== null && pt.ell !== undefined && pt.ell !== null
      );
      const tx = [],
        ty = [];
      const bx = [],
        by = [],
        customB = [];

      for (let i = 0; i < validTrack.length; i++) {
        const pt = validTrack[i];
        const [re, im] = getReImGamma(pt.az, pt.ell, azimuthUnit, ellipticityUnit);
        tx.push(re);
        ty.push(im);
        if (pt.type === 'boundary') {
          bx.push(re);
          by.push(im);
          customB.push([pt.az, pt.ell]);
        }
      }

      traces.push({
        type: 'scatter',
        mode: 'lines',
        name: t('lbl_track_arc') || 'Track Arc',
        x: tx,
        y: ty,
        line: { color: 'rgba(249, 115, 22, 0.85)', width: 2.8 },
        hoverinfo: 'none',
      });

      traces.push({
        type: 'scatter',
        mode: 'markers',
        name: t('lbl_plate_boundary') || 'Plate Boundary',
        x: bx,
        y: by,
        marker: { color: '#f97316', size: 6, line: { color: 'white', width: 1 } },
        customdata: customB,
        hovertemplate: `${t('lbl_plate_boundary') || 'Plate Boundary'}<br>${t('chart_az') || 'Azimuth'}: %{customdata[0]:.1f}${azSuffix}<br>${t('chart_ell') || 'Ellipticity'}: %{customdata[1]:.${ellFormat}}${ellSuffix}<extra></extra>`,
      });

      return { traces, shapes, annotations };
    }, [
      input,
      target,
      targetTolerance,
      track,
      reachabilityPoints,
      spectralData,
      optMode,
      wlStart,
      wlEnd,
      displayUnit,
      isDark,
      t,
      azimuthUnit,
      ellipticityUnit,
    ]);

    return (
      <div className="w-full h-full relative" style={{ minHeight: '300px' }}>
        <Plot
          data={dataLayout.traces as any}
          layout={
            {
              uirevision: 'true',
              autosize: true,
              margin: { l: 40, r: 30, t: 30, b: 40 },
              xaxis: {
                title: {
                  text: 'Re Γ',
                  font: {
                    color: isDark ? '#e2e8f0' : '#0f172a',
                    size: 11,
                    family: 'Inter, sans-serif',
                  },
                },
                range: [-3, 3],
                scaleanchor: 'y',
                scaleratio: 1,
                zeroline: false,
                showgrid: false,
                tickfont: { color: isDark ? '#94a3b8' : '#475569', size: 9 },
              },
              yaxis: {
                title: {
                  text: 'Im Γ',
                  font: {
                    color: isDark ? '#e2e8f0' : '#0f172a',
                    size: 11,
                    family: 'Inter, sans-serif',
                  },
                },
                range: [-3, 3],
                zeroline: false,
                showgrid: false,
                tickfont: { color: isDark ? '#94a3b8' : '#475569', size: 9 },
              },
              shapes: dataLayout.shapes,
              annotations: dataLayout.annotations,
              showlegend: false,
              paper_bgcolor: 'rgba(0,0,0,0)',
              plot_bgcolor: 'rgba(0,0,0,0)',
              hoverlabel: {
                bgcolor: isDark ? '#1e293b' : '#ffffff',
                font: {
                  color: isDark ? '#f1f5f9' : '#0f172a',
                  size: 11,
                  family: 'Inter, sans-serif',
                },
                bordercolor: isDark ? '#334155' : '#e2e8f0',
              },
            } as any
          }
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
          useResizeHandler
        />

        {/* Legend Box in Upper-Right Corner */}
        <div className="absolute top-2 right-2 pointer-events-none z-10 max-w-[170px] w-[170px] flex flex-col items-end gap-2">
          <div className="bg-white/80 dark:bg-midnight-900/80 backdrop-blur-md p-3 rounded-lg shadow-lg dark:shadow-xl dark:shadow-black/30 border border-slate-200 dark:border-midnight-600 text-[10px] text-slate-700 dark:text-midnight-100 transition-colors duration-300 w-full">
            <div className="flex items-center mb-1.5">
              <div className="w-2.5 h-2.5 mx-0.5 rounded-full bg-[#3b82f6] mr-2 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></div>{' '}
              {t('lbl_initial_s0')}
            </div>
            <div className="flex items-center mb-1.5">
              <div className="w-2.5 h-2.5 mx-0.5 rounded-full bg-[#a855f7] mr-2 shadow-[0_0_5px_rgba(168,85,247,0.5)]"></div>{' '}
              {t('lbl_target_t')}
            </div>
            <div className="flex items-center mb-1.5">
              <div className="w-3.5 h-1 bg-[#ef4444] mr-2 rounded-[1px] mx-0.5 shadow-[0_0_3px_rgba(239,68,68,0.3)]"></div>{' '}
              {t('lbl_tolerance')}
            </div>

            {spectralData && (
              <div className="flex items-center">
                <div
                  className={`w-2.5 h-2.5 mx-0.5 rounded-full mr-2 ${optMode === 'mono' ? 'bg-[#e65100]' : 'bg-gradient-to-tr from-cyan-400 via-purple-500 to-red-500'} shadow-[0_0_5px_rgba(0,0,0,0.2)]`}
                ></div>
                {optMode === 'mono'
                  ? t('lbl_result') || 'Result'
                  : t('lbl_spectral_results') || 'Spectral Results'}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);
