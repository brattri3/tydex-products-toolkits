import React, { useMemo, useState, useEffect } from 'react';
import Plot from 'react-plotly.js';
import { getTriadColor } from '../lib/visuals';
import { useTranslation } from 'react-i18next';

interface SpectralData {
  wavelengths: number[];
  azimuth: number[];
  ellipticity: number[];
}

interface PoincareSphereProps {
  input: { az: number; ell: number };
  target: { az: number; ell: number };
  targetTolerance: { az: number; ell: number }; // delta az (deg) and delta ell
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

function getStokes(
  az: number,
  ell: number,
  azUnit: 'deg' | 'rad' = 'deg',
  ellUnit: 'a/b' | 'deg' = 'a/b'
) {
  const chi = ellUnit === 'deg' ? (ell * Math.PI) / 180 : Math.atan(ell);
  const psi = azUnit === 'rad' ? az : (az * Math.PI) / 180;
  const s1 = Math.cos(2 * chi) * Math.cos(2 * psi);
  const s2 = Math.cos(2 * chi) * Math.sin(2 * psi);
  const s3 = Math.sin(2 * chi);
  return [s1, s2, s3];
}

export const PoincareSphere = React.memo<PoincareSphereProps>(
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
    const [isDark, setIsDark] = useState(false);
    const { t } = useTranslation();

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

    const data = useMemo(() => {
      const azSuffix = azimuthUnit === 'rad' ? ' rad' : '°';
      const ellSuffix = ellipticityUnit === 'deg' ? '°' : '';
      const ellFormat = ellipticityUnit === 'deg' ? '1f' : '3f';
      // 1. Sphere wireframe
      const sphereLines: any[] = [];
      const isThz = displayUnit === 'thz';

      // Light gray lines for dark background contrast
      const lineColor = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(100,100,100,0.15)';
      const dashLineColor = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(100,100,100,0.25)';
      const numMeridians = 6;
      const numParallels = 4;

      // Parallels
      for (let i = 1; i < numParallels; i++) {
        const theta = (Math.PI / numParallels) * i;
        const x = [],
          y = [],
          z = [];
        for (let j = 0; j <= 36; j++) {
          const phi = ((2 * Math.PI) / 36) * j;
          x.push(Math.sin(theta) * Math.cos(phi));
          y.push(Math.sin(theta) * Math.sin(phi));
          z.push(Math.cos(theta));
        }
        sphereLines.push({
          type: 'scatter3d',
          mode: 'lines',
          x,
          y,
          z,
          line: { color: lineColor, width: 1 },
          hoverinfo: 'none',
          showlegend: false,
        });
      }

      // Meridians
      for (let i = 0; i < numMeridians; i++) {
        const phi = (Math.PI / numMeridians) * i;
        const x = [],
          y = [],
          z = [];
        for (let j = 0; j <= 72; j++) {
          const theta = ((2 * Math.PI) / 72) * j;
          x.push(Math.sin(theta) * Math.cos(phi));
          y.push(Math.sin(theta) * Math.sin(phi));
          z.push(Math.cos(theta));
        }
        sphereLines.push({
          type: 'scatter3d',
          mode: 'lines',
          x,
          y,
          z,
          line: { color: lineColor, width: 1 },
          hoverinfo: 'none',
          showlegend: false,
        });
      }

      // Axes lines
      sphereLines.push({
        type: 'scatter3d',
        mode: 'lines',
        x: [-1.1, 1.1, null, 0, 0, null, 0, 0],
        y: [0, 0, null, -1.1, 1.1, null, 0, 0],
        z: [0, 0, null, 0, 0, null, -1.1, 1.1],
        line: { color: dashLineColor, width: 2, dash: 'dash' },
        hoverinfo: 'none',
        showlegend: false,
      });

      // 2. Input Point
      const s0 = getStokes(input.az, input.ell, azimuthUnit, ellipticityUnit);

      // 3. Target Point
      const sTarget = getStokes(target.az, target.ell, azimuthUnit, ellipticityUnit);

      // 4. Tolerance Perimeter
      const tolAz = targetTolerance.az;
      const tolEll = targetTolerance.ell;

      const tolX = [],
        tolY = [],
        tolZ = [];
      const steps = 20;

      // az varies, ell = target.ell - tolEll
      for (let i = 0; i <= steps; i++) {
        const az = target.az - tolAz + (2 * tolAz * i) / steps;
        const [x, y, z] = getStokes(az, Math.max(-1, target.ell - tolEll));
        tolX.push(x);
        tolY.push(y);
        tolZ.push(z);
      }
      // az = target.az + tolAz, ell varies
      for (let i = 1; i <= steps; i++) {
        const el =
          Math.max(-1, target.ell - tolEll) +
          ((Math.min(1, target.ell + tolEll) - Math.max(-1, target.ell - tolEll)) * i) / steps;
        const [x, y, z] = getStokes(target.az + tolAz, el, azimuthUnit, ellipticityUnit);
        tolX.push(x);
        tolY.push(y);
        tolZ.push(z);
      }
      // az varies, ell = target.ell + tolEll
      for (let i = 1; i <= steps; i++) {
        const az = target.az + tolAz - (2 * tolAz * i) / steps;
        const [x, y, z] = getStokes(az, Math.min(1, target.ell + tolEll));
        tolX.push(x);
        tolY.push(y);
        tolZ.push(z);
      }
      // az = target.az - tolAz, ell varies
      for (let i = 1; i <= steps; i++) {
        const el =
          Math.min(1, target.ell + tolEll) -
          ((Math.min(1, target.ell + tolEll) - Math.max(-1, target.ell - tolEll)) * i) / steps;
        const [x, y, z] = getStokes(target.az - tolAz, el, azimuthUnit, ellipticityUnit);
        tolX.push(x);
        tolY.push(y);
        tolZ.push(z);
      }

      // 5. Track
      const validTrack = track.filter(
        (pt) => pt.az !== undefined && pt.az !== null && pt.ell !== undefined && pt.ell !== null
      );
      const tx = [],
        ty = [],
        tz = [];
      const bx = [],
        by = [],
        bz = [],
        customB = [];

      for (let i = 0; i < validTrack.length; i++) {
        const pt = validTrack[i];
        const [x, y, z] = getStokes(pt.az, pt.ell, azimuthUnit, ellipticityUnit);
        tx.push(x);
        ty.push(y);
        tz.push(z);
        if (pt.type === 'boundary' && i !== 0) {
          bx.push(x);
          by.push(y);
          bz.push(z);
          customB.push([pt.az, pt.ell]);
        }
      }

      const tInitStr = t('tt_initial_state') || 'Initial State';
      const tTargStr = t('tt_target_state') || 'Target State';
      const tPlateBnd = t('lbl_plate_boundary') || 'Plate Boundary';
      const tAz = t('chart_az') || 'Azimuth';
      const tEll = t('chart_ell') || 'Ellipticity';

      const dynamicPoints: any[] = [];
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
          // Colorbar trace
          const steps_cb = 50;
          const cb_vals = [];
          const cb_colors: string[] = [];
          for (let i = 0; i <= steps_cb; i++) {
            const v = minVal + (maxVal - minVal) * (i / steps_cb);
            cb_vals.push(v);
            cb_colors.push(getTriadColor(v, minVal, maxVal, isDark));
          }

          dynamicPoints.push({
            type: 'scatter3d',
            mode: 'markers',
            x: [null],
            y: [null],
            z: [null],
            marker: {
              showscale: true,
              cmin: minVal,
              cmax: maxVal,
              color: [minVal, maxVal],
              colorscale: cb_vals.map((_, i) => [i / steps_cb, cb_colors[i]]),
              colorbar: {
                thickness: 10,
                len: 0.3,
                x: 0.98,
                y: 0.02,
                yanchor: 'bottom',
                xanchor: 'right',
                title: {
                  text: isThz ? 'ν (THz)' : 'λ (μm)',
                  font: { size: 10, color: isDark ? '#fff' : '#000' },
                },
                tickfont: { size: 9, color: isDark ? '#fff' : '#000' },
              },
            },
            showlegend: false,
            hoverinfo: 'none',
          });

          // Achievement points for all wavelengths
          const ax = [],
            ay = [],
            az = [],
            ap_colors = [],
            ap_custom = [];
          const step = Math.max(1, Math.floor(displayVals.length / 50));

          for (let i = 0; i < displayVals.length; i += step) {
            const v = displayVals[i];
            if (v < minVal || v > maxVal) continue;
            if (i === centerIdx) continue;

            const [sx, sy, sz] = getStokes(
              spectralData.azimuth[i],
              spectralData.ellipticity[i],
              azimuthUnit,
              ellipticityUnit
            );
            ax.push(sx);
            ay.push(sy);
            az.push(sz);
            ap_colors.push(getTriadColor(v, minVal, maxVal, isDark));
            ap_custom.push([v, spectralData.azimuth[i], spectralData.ellipticity[i]]);
          }

          dynamicPoints.push({
            type: 'scatter3d',
            mode: 'markers',
            name: t('lbl_spectral_results') || 'Spectral Results',
            x: ax,
            y: ay,
            z: az,
            marker: {
              size: 3,
              color: ap_colors,
              opacity: 0.6,
              line: { width: 0 },
            },
            customdata: ap_custom,
            hovertemplate: `${isThz ? 'ν' : 'λ'}: %{customdata[0]:.2f}<br>${tAz}: %{customdata[1]:.1f}${azSuffix}<br>${tEll}: %{customdata[2]:.${ellFormat}}${ellSuffix}<extra></extra>`,
          });

          // Highlight center wavelength
          const [csx, csy, csz] = getStokes(
            spectralData.azimuth[centerIdx],
            spectralData.ellipticity[centerIdx],
            azimuthUnit,
            ellipticityUnit
          );
          dynamicPoints.push({
            type: 'scatter3d',
            mode: 'markers',
            name: t('lbl_center') || 'Center',
            x: [csx],
            y: [csy],
            z: [csz],
            marker: {
              size: 6,
              color: getTriadColor(displayVals[centerIdx], minVal, maxVal, isDark),
              line: { color: 'white', width: 1 },
            },
            customdata: [
              [
                displayVals[centerIdx],
                spectralData.azimuth[centerIdx],
                spectralData.ellipticity[centerIdx],
              ],
            ],
            hovertemplate: `<b>${t('lbl_center') || 'Center'}</b><br>${isThz ? 'ν' : 'λ'}: %{customdata[0]:.2f}<br>${tAz}: %{customdata[1]:.1f}${azSuffix}<br>${tEll}: %{customdata[2]:.${ellFormat}}${ellSuffix}<extra></extra>`,
          });
        } else {
          // Mono mode - just one result
          const [rsx, rsy, rsz] = getStokes(
            spectralData.azimuth[0],
            spectralData.ellipticity[0],
            azimuthUnit,
            ellipticityUnit
          );
          dynamicPoints.push({
            type: 'scatter3d',
            mode: 'markers',
            name: t('lbl_result') || 'Result',
            x: [rsx],
            y: [rsy],
            z: [rsz],
            marker: {
              size: 8,
              color: '#e65100', // orange
              symbol: 'diamond',
              line: { color: 'white', width: 1 },
            },
            customdata: [[spectralData.azimuth[0], spectralData.ellipticity[0]]],
            hovertemplate: `<b>${t('lbl_result') || 'Result'}</b><br>${tAz}: %{customdata[0]:.1f}${azSuffix}<br>${tEll}: %{customdata[1]:.${ellFormat}}${ellSuffix}<extra></extra>`,
          });
        }
      }

      // 6. Reachability Cloud
      if (reachabilityPoints && reachabilityPoints.length > 0) {
        const cx = [],
          cy = [],
          cz = [];
        for (let i = 0; i < reachabilityPoints.length; i++) {
          const [s1, s2, s3] = reachabilityPoints[i];
          cx.push(s1);
          cy.push(s2);
          cz.push(s3);
        }
        sphereLines.push({
          type: 'scatter3d',
          mode: 'markers',
          name: 'Reachability Cloud',
          x: cx,
          y: cy,
          z: cz,
          marker: {
            color: '#10b981', // emerald
            size: 2,
            opacity: 0.4,
            line: { width: 0 },
          },
          hoverinfo: 'none',
        });
      }

      return [
        ...sphereLines,
        ...dynamicPoints,
        {
          type: 'scatter3d',
          mode: 'markers',
          name: 'Initial (S0)',
          x: [s0[0]],
          y: [s0[1]],
          z: [s0[2]],
          marker: {
            color: '#3b82f6',
            size: 7,
            line: { color: 'white', width: 1 },
          },
          customdata: [[input.az, input.ell]],
          hovertemplate: `${tInitStr}<br>${tAz}: %{customdata[0]:.1f}${azSuffix}<br>${tEll}: %{customdata[1]:.${ellFormat}}${ellSuffix}<br>S1: %{x:.2f} S2: %{y:.2f} S3: %{z:.2f}<extra></extra>`,
        },
        {
          type: 'scatter3d',
          mode: 'markers',
          name: 'Target (T)',
          x: [sTarget[0]],
          y: [sTarget[1]],
          z: [sTarget[2]],
          marker: {
            color: '#a855f7',
            size: 7,
            line: { color: 'white', width: 1 },
          },
          customdata: [[target.az, target.ell, targetTolerance.az, targetTolerance.ell]],
          hovertemplate: `${tTargStr}<br>${tAz}: %{customdata[0]:.1f}${azSuffix} ±%{customdata[2]:.1f}${azSuffix}<br>${tEll}: %{customdata[1]:.${ellFormat}}${ellSuffix} ±%{customdata[3]:.${ellFormat}}${ellSuffix}<br>S1: %{x:.2f} S2: %{y:.2f} S3: %{z:.2f}<extra></extra>`,
        },
        {
          type: 'scatter3d',
          mode: 'lines',
          name: 'Tolerance',
          x: tolX,
          y: tolY,
          z: tolZ,
          line: { color: '#ef4444', width: 4 },
          hoverinfo: 'none',
        },
        {
          type: 'scatter3d',
          mode: 'lines',
          name: 'Track Arc',
          x: tx,
          y: ty,
          z: tz,
          line: { color: '#f97316', width: 4, opacity: 0.5 },
          hoverinfo: 'none',
        },
        {
          type: 'scatter3d',
          mode: 'markers',
          name: 'Plate Boundary',
          x: bx,
          y: by,
          z: bz,
          marker: {
            color: '#f97316',
            size: 6,
            line: { color: 'white', width: 1 },
          },
          customdata: customB,
          hovertemplate: `${tPlateBnd}<br>${tAz}: %{customdata[0]:.1f}${azSuffix}<br>${tEll}: %{customdata[1]:.${ellFormat}}${ellSuffix}<br>S1: %{x:.2f} S2: %{y:.2f} S3: %{z:.2f}<extra></extra>`,
        },
      ];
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
          data={data as any}
          layout={
            {
              uirevision: 'true',
              autosize: true,
              margin: { l: 0, r: 0, t: 0, b: 0 },
              scene: {
                xaxis: { visible: false, range: [-1.2, 1.2] },
                yaxis: { visible: false, range: [-1.2, 1.2] },
                zaxis: { visible: false, range: [-1.2, 1.2] },
                aspectmode: 'cube',
                camera: {
                  eye: { x: 0.8, y: -1.8, z: 1.5 },
                },
                annotations: [
                  {
                    x: 1.25,
                    y: 0,
                    z: 0,
                    showarrow: false,
                    text: 'S1',
                    xanchor: 'center',
                    yanchor: 'bottom',
                    font: {
                      style: 'italic',
                      color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)',
                    },
                  },
                  {
                    x: 0,
                    y: 1.25,
                    z: 0,
                    showarrow: false,
                    text: 'S2',
                    xanchor: 'left',
                    yanchor: 'middle',
                    font: {
                      style: 'italic',
                      color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)',
                    },
                  },
                  {
                    x: 0,
                    y: 0,
                    z: 1.25,
                    showarrow: false,
                    text: 'S3',
                    xanchor: 'center',
                    yanchor: 'bottom',
                    font: {
                      style: 'italic',
                      color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)',
                    },
                  },
                ],
              },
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
          config={{
            displayModeBar: false,
            responsive: true,
          }}
          style={{
            width: '100%',
            height: '100%',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
          useResizeHandler
        />
        {/* Transparent Legend overlay */}
        <div className="absolute top-2 right-2 bg-white/80 dark:bg-midnight-900/80 backdrop-blur-md p-3 rounded-lg shadow-lg dark:shadow-xl dark:shadow-black/30 border border-slate-200 dark:border-midnight-600 text-[10px] pointer-events-none text-slate-700 dark:text-midnight-100 transition-colors duration-300 z-10">
          <div className="flex items-center mb-1.5">
            <div className="w-2.5 h-2.5 mx-0.5 rounded-full bg-[#3b82f6] mr-2 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></div>{' '}
            {t('lbl_initial_s0') || 'Initial (S0)'}
          </div>
          <div className="flex items-center mb-1.5">
            <div className="w-2.5 h-2.5 mx-0.5 rounded-full bg-[#a855f7] mr-2 shadow-[0_0_5px_rgba(168,85,247,0.5)]"></div>{' '}
            {t('lbl_target_t') || 'Target (T)'}
          </div>
          <div className="flex items-center mb-1.5">
            <div className="w-3.5 h-1 bg-[#ef4444] mr-2 rounded-[1px] mx-0.5 shadow-[0_0_3px_rgba(239,68,68,0.3)]"></div>{' '}
            {t('lbl_tolerance') || 'Tolerance'}
          </div>

          {spectralData && (
            <div className="flex items-center mb-1.5">
              <div
                className={`w-2.5 h-2.5 mx-0.5 rounded-full mr-2 ${optMode === 'mono' ? 'bg-[#e65100]' : 'bg-gradient-to-tr from-cyan-400 via-purple-500 to-red-500'} shadow-[0_0_5px_rgba(0,0,0,0.2)]`}
              ></div>
              {optMode === 'mono' ? t('lbl_result') : t('lbl_spectral_results')}
            </div>
          )}

          <div className="flex items-center mb-1.5">
            <div className="w-3.5 h-1 bg-[#f97316] opacity-50 mr-2 rounded-[1px] mx-0.5"></div>{' '}
            {t('lbl_track_arc') || 'Track Arc'}
          </div>
          {reachabilityPoints && reachabilityPoints.length > 0 && (
            <div className="flex items-center mb-1.5">
              <div className="w-2.5 h-2.5 mx-0.5 rounded-full bg-emerald-500/30 mr-2 border border-emerald-500 shadow-[0_0_3px_rgba(16,185,129,0.2)]"></div>{' '}
              {t('lbl_reachability_cloud') || 'Reachability Cloud'}
            </div>
          )}
          <div className="flex items-center">
            <div className="w-2 h-2 mx-[3px] rounded-full bg-[#f97316] mr-2 border border-slate-300 dark:border-dusty-100"></div>{' '}
            {t('lbl_plate_boundary') || 'Plate Boundary'}
          </div>
        </div>
      </div>
    );
  }
);
