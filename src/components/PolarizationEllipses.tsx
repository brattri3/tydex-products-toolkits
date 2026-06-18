import React, { useMemo } from "react";
import Plot from "react-plotly.js";
import { getTriadColor } from "../lib/visuals";
import { useTranslation } from "react-i18next";

interface SpectralData {
  wavelengths: number[];
  azimuth: number[];
  ellipticity: number[];
}

interface PolarizationEllipsesProps {
  input: { az: number; ell: number };
  target: { az: number; ell: number };
  spectralData: SpectralData | null;
  optMode: "mono" | "achromatic";
  wlStart: number;
  wlEnd: number;
  displayUnit: "um" | "thz";
}

function getEllipsePoints(
  azDeg: number,
  ell: number,
  scale: number = 1,
  numPoints: number = 100,
) {
  const chi = Math.atan(ell);
  const a = scale * Math.abs(Math.cos(chi));
  const b = scale * Math.abs(Math.sin(chi));
  const psi = (azDeg * Math.PI) / 180;

  const xPts = [];
  const yPts = [];
  for (let i = 0; i <= numPoints; i++) {
    const t = (i / numPoints) * 2 * Math.PI;
    const xBase = a * Math.cos(t);
    const yBase = b * Math.sin(t);
    const x = xBase * Math.cos(psi) - yBase * Math.sin(psi);
    const y = xBase * Math.sin(psi) + yBase * Math.cos(psi);
    xPts.push(x);
    yPts.push(y);
  }
  return { x: xPts, y: yPts };
}

export const PolarizationEllipses = React.memo<PolarizationEllipsesProps>(
  ({ input, target, spectralData, optMode, wlStart, wlEnd, displayUnit }) => {
    const { t } = useTranslation();
    const isThz = displayUnit === "thz";
    const [isDark, setIsDark] = React.useState(false);
    const [activeHoveredWlIdx, setActiveHoveredWlIdx] = React.useState<number | null>(null);

    React.useEffect(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
      const observer = new MutationObserver(() => {
        setIsDark(document.documentElement.classList.contains("dark"));
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      return () => observer.disconnect();
    }, []);

    const dataLayout = useMemo(() => {
      const traces: any[] = [];
      const annotations: any[] = [];

      // Base inputs
      const s0Data = getEllipsePoints(input.az, input.ell);
      const tData = getEllipsePoints(target.az, target.ell);

      // Grid lines for basic coordinates
      traces.push({
        type: "scatter",
        mode: "lines",
        x: [-1.5, 1.5],
        y: [0, 0],
        line: {
          color: isDark ? "#334155" : "#cbd5e1",
          width: 1,
          dash: "solid",
        },
        hoverinfo: "none",
        showlegend: false,
      });
      traces.push({
        type: "scatter",
        mode: "lines",
        x: [0, 0],
        y: [-1.5, 1.5],
        line: {
          color: isDark ? "#334155" : "#cbd5e1",
          width: 1,
          dash: "solid",
        },
        hoverinfo: "none",
        showlegend: false,
      });

      // Define markers at different positions along the ellipse (numPoints=100)
      const INITIAL_MARKER_IDX = 0;   // 0 deg
      const TARGET_MARKER_IDX = 25;   // 90 deg
      const RESULT_MARKER_IDX = 50;   // 180 deg

      if (spectralData && spectralData.wavelengths.length > 0) {
        if (optMode === "achromatic") {
          // Draw family of ellipses
          const wlsArray = spectralData.wavelengths;
          const isThz = displayUnit === "thz";
          const displayVals = wlsArray.map((w) => (isThz ? 299.792458 / w : w));

          const azs = spectralData.azimuth;
          const ells = spectralData.ellipticity;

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
            if (displayVals[i] >= minVal && displayVals[i] <= maxVal) {
              const diff = Math.abs(displayVals[i] - centerVal);
              if (diff < minDiff) {
                minDiff = diff;
                centerIdx = i;
              }
            }
          }

          const legendTitle = isThz ? "ν (THz)" : "λ (μm)";

          traces.push({
            type: "scatter",
            mode: "markers",
            x: [null],
            y: [null],
            marker: {
              colorscale: !isDark
                ? [
                    [0, "rgb(29, 78, 216)"],
                    [0.5, "rgb(147, 51, 234)"],
                    [1, "rgb(220, 38, 38)"],
                  ]
                : [
                    [0, "rgb(0,255,255)"],
                    [0.5, "rgb(255,0,255)"],
                    [1, "rgb(255,255,0)"],
                  ],
              cmin: minVal,
              cmax: maxVal,
              showscale: true,
              colorbar: {
                title: {
                  text: legendTitle,
                  font: {
                    size: 10,
                    color: isDark ? "#E4EAF1" : "#1E293B",
                  },
                },
                tickfont: {
                  color: isDark ? "#899DB7" : "#64748B",
                  size: 9,
                },
                thickness: 10,
                len: 0.3,
                y: 0.02,
                x: 0.98,
                yanchor: "bottom",
                xanchor: "right",
              },
            },
            showlegend: false,
            hoverinfo: "none",
          });

          const inRangeIndices = [];
          for (let i = 0; i < displayVals.length; i++) {
            if (displayVals[i] >= minVal && displayVals[i] <= maxVal) {
              inRangeIndices.push(i);
            }
          }

          const step = Math.max(1, Math.floor(inRangeIndices.length / 40));

          for (let idx = 0; idx < inRangeIndices.length; idx += step) {
            const i = inRangeIndices[idx];
            if (i === centerIdx) continue;

            const val = displayVals[i];
            const az = azs[i];
            const ell = ells[i];
            const pts = getEllipsePoints(az, ell);
            
            const isHovered = activeHoveredWlIdx === i;

            traces.push({
              type: "scatter",
              mode: "lines",
              x: pts.x,
              y: pts.y,
              line: {
                color: getTriadColor(val, minVal, maxVal, isDark),
                width: isHovered ? 2.5 : 1.5,
              },
              opacity: isHovered ? 0.8 : 0.1,
              name: `${isThz ? "ν" : "λ"} = ${val.toFixed(2)}`,
              customdata: pts.x.map(() => [i, val, az, ell]),
              hovertemplate: `${isThz ? "ν" : "λ"}: %{customdata[1]:.2f}<br>${t("chart_az") || "Azimuth"}: %{customdata[2]:.1f}°<br>${t("chart_ell") || "Ellipticity"}: %{customdata[3]:.3f}<extra></extra>`,
            });
          }

          // Center ellipse (Important Result)
          const centerPts = getEllipsePoints(azs[centerIdx], ells[centerIdx]);
          const tCenterStr = t("lbl_center") || "Center";
          const isCenterHovered = activeHoveredWlIdx === centerIdx;
          
          traces.push({
            type: "scatter",
            mode: "lines+markers",
            x: centerPts.x,
            y: centerPts.y,
            marker: {
              size: centerPts.x.map((_, i) => (i === RESULT_MARKER_IDX ? 10 : 0)),
              color: getTriadColor(
                displayVals[centerIdx],
                minVal,
                maxVal,
                isDark,
              ),
              symbol: "diamond",
            },
            line: {
              color: getTriadColor(
                displayVals[centerIdx],
                minVal,
                maxVal,
                isDark,
              ),
              width: isCenterHovered ? 4.5 : 3,
              dash: "solid",
            },
            opacity: 1.0,
            name: `${tCenterStr} ${isThz ? "ν" : "λ"} = ${displayVals[centerIdx].toFixed(2)}`,
            customdata: centerPts.x.map(() => [
              centerIdx,
              displayVals[centerIdx],
              azs[centerIdx],
              ells[centerIdx],
            ]),
            hovertemplate: `<b>${t("lbl_center") || "Center"}</b><br>${isThz ? "ν" : "λ"}: %{customdata[1]:.2f}<br>${t("chart_az") || "Azimuth"}: %{customdata[2]:.1f}°<br>${t("chart_ell") || "Ellipticity"}: %{customdata[3]:.3f}<extra></extra>`,
          });
        } else {
          // Mono mode - just one result at target wavelength (wlStart)
          const wavelengths = spectralData.wavelengths;
          let targetIdx = 0;
          let minDiff = Infinity;
          
          for (let i = 0; i < wavelengths.length; i++) {
            const diff = Math.abs(wavelengths[i] - wlStart);
            if (diff < minDiff) {
              minDiff = diff;
              targetIdx = i;
            }
          }

          const pts = getEllipsePoints(
            spectralData.azimuth[targetIdx],
            spectralData.ellipticity[targetIdx],
          );
          const tResultStr = t("lbl_result") || "Result";
          traces.push({
            type: "scatter",
            mode: "lines+markers",
            x: pts.x,
            y: pts.y,
            marker: {
              size: pts.x.map((_, i) => (i === RESULT_MARKER_IDX ? 10 : 0)),
              color: "#e65100",
              symbol: "diamond",
            },
            line: { color: "#e65100", width: 3, dash: "solid" },
            name: tResultStr,
            customdata: pts.x.map(() => [spectralData.azimuth[targetIdx], spectralData.ellipticity[targetIdx]]),
            hovertemplate: `<b>${t("lbl_result") || "Result"}</b><br>${t("chart_az") || "Azimuth"}: %{customdata[0]:.1f}°<br>${t("chart_ell") || "Ellipticity"}: %{customdata[1]:.3f}<extra></extra>`,
          });
        }
      }

      traces.push({
        type: "scatter",
        mode: "lines+markers",
        name: t("lbl_target_t") || "Target (T)",
        x: tData.x,
        y: tData.y,
        marker: {
          size: tData.x.map((_, i) => (i === TARGET_MARKER_IDX ? 8 : 0)),
          color: "#a855f7",
          symbol: "square",
        },
        line: { color: "#a855f7", width: 2, dash: "dot" },
        customdata: tData.x.map(() => [target.az, target.ell]),
        hovertemplate: `${t("lbl_target_t") || "Target (T)"}<br>${t("chart_az") || "Azimuth"}: %{customdata[0]:.1f}°<br>${t("chart_ell") || "Ellipticity"}: %{customdata[1]:.3f}<extra></extra>`,
      });

      traces.push({
        type: "scatter",
        mode: "lines+markers",
        name: t("lbl_initial_s0") || "Initial (S0)",
        x: s0Data.x,
        y: s0Data.y,
        marker: {
          size: s0Data.x.map((_, i) => (i === INITIAL_MARKER_IDX ? 8 : 0)),
          color: "#3b82f6",
        },
        line: { color: "#3b82f6", width: 2, dash: "dashdot" },
        customdata: s0Data.x.map(() => [input.az, input.ell]),
        hovertemplate: `${t("lbl_initial_s0") || "Initial (S0)"}<br>${t("chart_az") || "Azimuth"}: %{customdata[0]:.1f}°<br>${t("chart_ell") || "Ellipticity"}: %{customdata[1]:.3f}<extra></extra>`,
      });

      return { traces, annotations };
    }, [input, target, spectralData, optMode, wlStart, wlEnd, isDark, isThz, t, activeHoveredWlIdx]);

    return (
      <div className="w-full h-full relative" style={{ minHeight: "300px" }}>
        <Plot
          data={dataLayout.traces as any}
          onHover={(e) => {
            if (e.points && e.points[0]) {
              const pt = e.points[0];
              const customData = pt.customdata as any;
              if (customData) {
                const realData = Array.isArray(customData[0]) ? customData[0] : customData;
                if (realData.length >= 4 && typeof realData[0] === "number") {
                  setActiveHoveredWlIdx(realData[0]);
                } else {
                  setActiveHoveredWlIdx(null);
                }
              }
            }
          }}
          onUnhover={() => {
            setActiveHoveredWlIdx(null);
          }}
          layout={
            {
              uirevision: "true",
              autosize: true,
              margin: { l: 20, r: 20, t: 20, b: 20 },
              xaxis: {
                range: [-1.2, 1.2],
                zeroline: false,
                showgrid: false,
                showticklabels: false,
                scaleanchor: "y",
                scaleratio: 1,
              },
              yaxis: {
                range: [-1.2, 1.2],
                zeroline: false,
                showgrid: false,
                showticklabels: false,
              },
              annotations: dataLayout.annotations,
              showlegend: false,
              paper_bgcolor: "rgba(0,0,0,0)",
              plot_bgcolor: "rgba(0,0,0,0)",
              hovermode: "closest",
              hoverlabel: {
                bgcolor: isDark ? '#1e293b' : '#ffffff',
                font: { color: isDark ? '#f1f5f9' : '#0f172a', size: 11, family: 'Inter, sans-serif' },
                bordercolor: isDark ? '#334155' : '#e2e8f0',
              },
            } as any
          }
          config={{ displayModeBar: false, responsive: true }}
          style={{
            width: "100%",
            height: "100%",
            position: "absolute",
            top: 0,
            left: 0,
          }}
          useResizeHandler
        />
        
        {/* Legend Box in Upper-Right Corner */}
        <div className="absolute top-2 right-2 pointer-events-none z-10 max-w-[170px] w-[170px] flex flex-col items-end gap-2">
          <div className="bg-white/80 dark:bg-midnight-900/80 backdrop-blur-md p-3 rounded-lg shadow-lg dark:shadow-xl dark:shadow-black/30 border border-slate-200 dark:border-midnight-600 text-[10px] text-slate-700 dark:text-midnight-100 transition-colors duration-300 w-full">
            <div className="flex items-center mb-1.5">
              <div className="w-4 h-0 border-t-2 border-blue-600 border-dashdot mr-2 relative">
                <div className="absolute -top-[3px] left-1.5 w-1.5 h-1.5 rounded-full bg-blue-600"></div>
              </div>
              {t("lbl_initial_s0") || "Initial (S0)"}
            </div>
            <div className="flex items-center mb-1.5">
              <div className="w-4 h-0 border-t-2 border-purple-600 border-dotted mr-2 relative">
                <div className="absolute -top-[3px] left-1.5 w-1.5 h-1.5 bg-purple-600"></div>
              </div>
              {t("lbl_target_t") || "Target (T)"}
            </div>
            <div className="flex items-center">
              <div className="w-4 h-0 border-t-[3px] border-orange-600 mr-2 relative">
                <div className="absolute -top-[3px] left-1.5 w-1.5 h-1.5 bg-orange-600 rotate-45 scale-110"></div>
              </div>
              {optMode === "mono" ? (t("lbl_result") || "Result") : (t("lbl_center") || "Center")}
            </div>
          </div>
        </div>
      </div>
    );
  },
);
