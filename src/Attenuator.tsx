import { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, ReferenceArea, ReferenceLine } from 'recharts';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { apiRequest } from './lib/api';
import { AttenuatorCalibrateRequest, AttenuatorCalibrateResponse, AttenuatorApplyResponse } from './types';
import { AttenuatorSettingsPanel } from './components/AttenuatorSettingsPanel';
import { AttenuatorInputPanel } from './components/AttenuatorInputPanel';
import { DeploymentEstimator } from './components/DeploymentEstimator';
import { Header } from './components/Header';

export default function Attenuator() {
  const [calibratedDs, setCalibratedDs] = useState<AttenuatorCalibrateResponse | null>(null);
  const [loadingCal, setLoadingCal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noiseMethod, setNoiseMethod] = useState<'dark' | 'hf'>('dark');
  
  // Settings Mode
  const [showSettings, setShowSettings] = useState(false);
  
  // Mobile tabs
  const [activeTab, setActiveTab] = useState<'inputs' | 'analysis'>('inputs');

  const [freqTarget, setFreqTarget] = useState(1.0);
  const [freqBandwidth, setFreqBandwidth] = useState(0.2);
  const [inputPolMode, setInputPolMode] = useState<'unpolarized' | 'partially_polarized' | 'fully_polarized'>('partially_polarized');
  const [unpolIntensity, setUnpolIntensity] = useState(1.0);
  const [fullyPol, setFullyPol] = useState({ intensity: 1.0, azimuth: 0, ellipticity: 0 });

  const [targetMetricMode, setTargetMetricMode] = useState<'transmission' | 'attenuation'>('transmission');
  const [targetMetricValue, setTargetMetricValue] = useState(50);
  
  const [referenceMode, setReferenceMode] = useState<'input' | 'parallel'>('input');
  const [detectorType, setDetectorType] = useState<'sensitive' | 'insensitive'>('sensitive');
  const [targetOutputAzimuth, setTargetOutputAzimuth] = useState(0);

  const [alpha1, setAlpha1] = useState(0);
  const [alpha2, setAlpha2] = useState(0);

  // default stokes to half unpolarized, half right-circular as user requested 
  const [stokes, setStokes] = useState({ s0: 1, s1: 0, s2: 0, s3: 0.5 });

  const [applyResult, setApplyResult] = useState<AttenuatorApplyResponse | null>(null);


  useEffect(() => {
    handleCalibrate();
  }, [noiseMethod, freqTarget, freqBandwidth]);

  const handleCalibrate = async () => {
    setLoadingCal(true);
    setError(null);
    try {
      const savedSettings = localStorage.getItem('appState_v1');
      let serial = undefined;
      if (savedSettings) {
         try {
            const parsed = JSON.parse(savedSettings);
            if (parsed.proModeEnabled && parsed.licenseKey) {
                serial = parsed.licenseKey;
            }
         } catch(e) {}
      }
      if (!serial) {
          serial = localStorage.getItem('tydex_license_key') || undefined;
      }

      const data = await apiRequest<AttenuatorCalibrateResponse>('/api/attenuator/calibrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { 
          freq_target: freqTarget, 
          freq_bandwidth: freqBandwidth, 
          serial: serial, 
          noise_method: noiseMethod 
        } as AttenuatorCalibrateRequest
      });
      setCalibratedDs(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingCal(false);
    }
  };

  const getStokesInput = () => {
      let S_in = [1, 0, 0, 0];
      if (inputPolMode === 'unpolarized') {
          S_in = [unpolIntensity, 0, 0, 0];
      } else if (inputPolMode === 'partially_polarized') {
          S_in = [stokes.s0, stokes.s1, stokes.s2, stokes.s3];
      } else {
          // fully polarized from physical params
          const s0 = fullyPol.intensity;
          const chi = fullyPol.ellipticity * Math.PI / 180;
          const psi = fullyPol.azimuth * Math.PI / 180;
          // Here chi and psi are already given. Wait, elipticity was asked to be a parameter.
          // Usually ellipticity is parameter epsilon (-1 to 1) or angle chi. Let's assume chi is angle in degrees.
          S_in = [
            s0,
            s0 * Math.cos(2*chi) * Math.cos(2*psi),
            s0 * Math.cos(2*chi) * Math.sin(2*psi),
            s0 * Math.sin(2*chi)
          ];
      }
      return S_in;
  };

  const handleApplyOptimizer = async () => {
    if (!calibratedDs) return;
    setError(null);
    try {
      const S_in = getStokesInput();

      const data = await apiRequest<AttenuatorApplyResponse>('/api/attenuator/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          tp: calibratedDs.tp,
          ts: calibratedDs.ts,
          S_in: S_in,
          target_metric_mode: targetMetricMode,
          target_metric_value: targetMetricValue,
          reference_mode: referenceMode,
          detector_type: detectorType,
          target_azimuth: targetOutputAzimuth
        }
      });
      setApplyResult(data);
      // Update the UI rotators to match the optimal ones
      setAlpha1(data.alpha1);
      setAlpha2(data.alpha2);
      
      if (window.innerWidth < 1024) setActiveTab('analysis');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleApplyDirect = async () => {
    if (!calibratedDs) return;
    setError(null);
    try {
      const S_in = getStokesInput();

      const data = await apiRequest<AttenuatorApplyResponse>('/api/attenuator/direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          tp: calibratedDs.tp,
          ts: calibratedDs.ts,
          S_in: S_in,
          alpha1: alpha1,
          alpha2: alpha2,
          detector_type: detectorType,
          target_azimuth: targetOutputAzimuth
        }
      });
      setApplyResult(data);
      if (window.innerWidth < 1024) setActiveTab('analysis');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const chartData = useMemo(() => {
    if (!calibratedDs || !calibratedDs.freqs) return [];
    
    // Group spectra by absolute angle
    const groupedSpectra: Record<string, number[][]> = {};
    Object.keys(calibratedDs.spectra).forEach(angleStr => {
      const absAngle = Math.abs(parseFloat(angleStr)).toString();
      if (!groupedSpectra[absAngle]) groupedSpectra[absAngle] = [];
      groupedSpectra[absAngle].push(calibratedDs.spectra[angleStr]);
    });

    const averagedSpectra: Record<string, number[]> = {};
    Object.keys(groupedSpectra).forEach(absAngle => {
      const spectrumCount = groupedSpectra[absAngle].length;
      const spectrumLen = groupedSpectra[absAngle][0].length;
      const sumSpectrum = new Array(spectrumLen).fill(0);
      
      groupedSpectra[absAngle].forEach(spec => {
        spec.forEach((val, i) => sumSpectrum[i] += val);
      });
      
      averagedSpectra[absAngle] = sumSpectrum.map(v => v / spectrumCount);
    });

    return calibratedDs.freqs.map((f, i) => {
      const point: any = { freq: f, dr: -Math.abs(calibratedDs.dr_spectrum[i]) };
      Object.keys(averagedSpectra).forEach(absAngle => {
        point[`a${absAngle}`] = averagedSpectra[absAngle][i];
      });
      return point;
    });
  }, [calibratedDs]);

  const angularChartData = useMemo(() => {
    if (!calibratedDs) return [];
    
    const expMap = new Map<number, number[]>();
    calibratedDs.angles.forEach((ang, i) => {
      const absAng = Math.round(Math.abs(ang) * 10) / 10;
      if (!expMap.has(absAng)) expMap.set(absAng, []);
      expMap.get(absAng)!.push(calibratedDs.transmissions[i]);
    });

    const theoretical = [];
    for (let a = 0; a <= 90; a += 1) {
      const radPos = (a - calibratedDs.alpha0) * Math.PI / 180;
      const radNeg = (-a - calibratedDs.alpha0) * Math.PI / 180;
      
      const tPos = calibratedDs.tp * Math.pow(Math.cos(radPos), 4) + calibratedDs.ts * Math.pow(Math.sin(radPos), 4);
      const tNeg = calibratedDs.tp * Math.pow(Math.cos(radNeg), 4) + calibratedDs.ts * Math.pow(Math.sin(radNeg), 4);
      
      const tAvg = (tPos + tNeg) / 2;

      theoretical.push({
        angle: a,
        theory: 10 * Math.log10(Math.max(tAvg, 1e-12))
      });
    }

    const merged = theoretical.map(t => {
      const expVals = expMap.get(Math.round(t.angle * 10) / 10);
      let expVal: number | null = null;
      if (expVals && expVals.length > 0) {
        const avgExp = expVals.reduce((a, b) => a + b, 0) / expVals.length;
        expVal = 10 * Math.log10(Math.max(avgExp, 1e-12));
      }
      return { 
        ...t, 
        exp: expVal,
        noise: calibratedDs.dynamic_range ? -Math.abs(calibratedDs.dynamic_range) : null
      };
    });

    return merged;
  }, [calibratedDs]);

  const lineColors: Record<string, string> = {
    '20': '#4b5563', '30': '#ef4444', '40': '#3b82f6', '50': '#22c55e',
    '60': '#a855f7', '70': '#f59e0b', '80': '#06b6d4', '90': '#7f1d1d'
  };

  return (
    <div className="flex flex-col min-h-screen bg-dusty-900 dark:bg-midnight-900 min-w-[420px] transition-colors duration-300">
      <Header 
        onOpenSettings={() => setShowSettings(true)}
        isApp={true}
      />
      
      <main className="flex-1 flex flex-col lg:flex-row p-3 md:p-6 lg:pb-8 gap-4 md:gap-6 max-w-[1536px] w-full mx-auto min-h-[calc(100vh-73px)] transition-colors duration-300">
        
        {/* Mobile Tab Switcher */}
        <div className="flex lg:hidden bg-dusty-800 dark:bg-midnight-800 border border-dusty-600 dark:border-midnight-600 p-1 rounded-xl shadow-sm mb-2 shrink-0">
          <button 
            onClick={() => setActiveTab('inputs')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'inputs' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            INPUTS
          </button>
          <button 
            onClick={() => setActiveTab('analysis')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeTab === 'analysis' ? 'bg-teal text-white shadow-md' : 'text-dusty-400 dark:text-midnight-400'}`}
          >
            ANALYSIS
          </button>
        </div>

        {/* Left column - Settings / Input Panel */}
        <div className={clsx(
          "w-full lg:w-80 xl:w-96 flex-shrink-0 transition-all",
          activeTab !== 'inputs' && "hidden lg:block"
        )}>
           <AttenuatorInputPanel 
             freqTarget={freqTarget}
             setFreqTarget={setFreqTarget}
             freqBandwidth={freqBandwidth}
             setFreqBandwidth={setFreqBandwidth}
             inputPolMode={inputPolMode}
             setInputPolMode={setInputPolMode}
             unpolIntensity={unpolIntensity}
             setUnpolIntensity={setUnpolIntensity}
             stokes={stokes}
             setStokes={setStokes}
             fullyPol={fullyPol}
             setFullyPol={setFullyPol}
             targetMetricMode={targetMetricMode}
             setTargetMetricMode={setTargetMetricMode}
             targetMetricValue={targetMetricValue}
             setTargetMetricValue={setTargetMetricValue}
             referenceMode={referenceMode}
             setReferenceMode={setReferenceMode}
             detectorType={detectorType}
             setDetectorType={setDetectorType}
             targetOutputAzimuth={targetOutputAzimuth}
             setTargetOutputAzimuth={setTargetOutputAzimuth}
             alpha1={alpha1}
             setAlpha1={setAlpha1}
             alpha2={alpha2}
             setAlpha2={setAlpha2}
             onCalculateOptimizer={handleApplyOptimizer}
             onCalculateDirect={handleApplyDirect}
             disabledOptimizer={!calibratedDs}
           />
        </div>

        {/* Right column - Content */}
        <motion.div 
          layout
          className={clsx(
            "flex-1 flex flex-col gap-4 md:gap-6 min-w-0 min-h-0 container-query",
            activeTab === 'inputs' && "hidden lg:flex"
          )}
        >
          {error && (
            <div className="bg-red-500/10 text-red-500 dark:text-red-400 p-4 rounded-xl border border-red-500/20 text-sm font-medium">
              {error}
            </div>
          )}

          {/* SPRECTRAL CHART */}
          <div className="bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex flex-col min-h-[800px]">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100">Spectral Attenuation Map</h2>
               {loadingCal && <span className="text-xs font-mono text-teal animate-pulse uppercase">Recalibrating...</span>}
             </div>
             {chartData.length > 0 ? (
                <div className="flex-1 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="opacity-10 dark:opacity-20" vertical={false} />
                      <XAxis dataKey="freq" type="number" domain={[0.05, 2.0]} ticks={[0.1, 0.3, 0.5, 0.7, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0]} stroke="currentColor" className="text-dusty-400" tick={{fontSize: 10}} label={{ value: 'Frequency (THz)', position: 'insideBottom', offset: -15, fontSize: 11, fill: 'currentColor' }} />
                      <YAxis domain={[-70, 5]} stroke="currentColor" className="text-dusty-400" tick={{fontSize: 10}} label={{ value: 'Attenuation (dB)', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'currentColor' }} />
                      <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px', fontSize: '12px' }} />
                      <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: '15px', fontSize: '11px', color: '#9ca3af' }} iconType="circle" />
                      
                      <ReferenceArea x1={Math.max(0, freqTarget - freqBandwidth/2)} x2={freqTarget + freqBandwidth/2} fill="#2dd4bf" fillOpacity={0.1} />
                      <ReferenceLine x={freqTarget} stroke="#2dd4bf" strokeDasharray="3 3" />

                      {Array.from(new Set(Object.keys(calibratedDs?.spectra || {}).map(a => Math.abs(parseFloat(a)).toString()))).sort((a, b) => parseFloat(a) - parseFloat(b)).map(angle => (
                         <Line key={angle} type="monotone" dataKey={`a${angle}`} stroke={lineColors[angle] || '#9ca3af'} name={`${angle}°`} dot={false} isAnimationActive={false} strokeWidth={2} />
                      ))}
                      <Line type="monotone" dataKey="dr" stroke="#64748b" name="Dyn. Range" strokeDasharray="4 4" dot={false} isAnimationActive={false} strokeWidth={1} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
             ) : (
                <div className="flex-1 flex items-center justify-center text-sm font-mono text-dusty-500 dark:text-midnight-500 uppercase tracking-widest text-center px-4">
                  Calibration Data Not Available
                </div>
             )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
            {/* ANGULAR DEPENDENCE CHART */}
            <div className="bg-dusty-800 dark:bg-midnight-800 p-6 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex flex-col min-h-[350px]">
              <div className="mb-6">
                <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100">Angular Transmission Model</h2>
                <p className="text-xs text-dusty-400 dark:text-midnight-400 mt-1">Malus law fit vs exp data at {freqTarget.toFixed(2)} THz</p>
              </div>
              {angularChartData.length > 0 ? (
                 <div className="flex-1 w-full text-xs">
                   <ResponsiveContainer width="100%" height="100%">
                     <LineChart data={angularChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                       <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="opacity-10 dark:opacity-20" vertical={false} />
                       <XAxis dataKey="angle" type="number" domain={[0, 90]} ticks={[0, 15, 30, 45, 60, 75, 90]} stroke="currentColor" className="text-dusty-400" tick={{fontSize: 10}} label={{ value: 'Absolute Angle (°)', position: 'insideBottom', offset: -15, fontSize: 11, fill: 'currentColor' }} />
                       <YAxis domain={['auto', 'auto']} stroke="currentColor" className="text-dusty-400" tick={{fontSize: 10}} label={{ value: 'Transmission (dB)', angle: -90, position: 'insideLeft', fontSize: 11, fill: 'currentColor' }} />
                       <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px', fontSize: '12px' }} />
                       <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: '15px', fontSize: '11px', color: '#9ca3af' }} iconType="circle" />
                       
                       <Line type="monotone" dataKey="theory" stroke="#2dd4bf" name="Theoretical Model" dot={false} isAnimationActive={false} strokeWidth={2.5} />
                       <Line type="monotone" dataKey="exp" stroke="#ef4444" name="Experimental Data" strokeWidth={0} dot={{ r: 4, fill: '#ef4444', stroke: '#1e293b', strokeWidth: 1.5 }} isAnimationActive={false} legendType="circle" />
                       <Line type="monotone" dataKey="noise" stroke="#64748b" name="System Floor" strokeDasharray="4 4" dot={false} isAnimationActive={false} strokeWidth={1} />
                     </LineChart>
                   </ResponsiveContainer>
                 </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm font-mono text-dusty-500 dark:text-midnight-500 uppercase tracking-widest text-center px-4">
                  No Angular Data
                </div>
              )}
            </div>

            {/* RESULTS AND STATS */}
            <div className="flex flex-col gap-4 md:gap-6 min-h-[350px]">
              {calibratedDs && (
                <div className="bg-dusty-800 dark:bg-midnight-800 p-5 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex-1">
                  <h3 className="text-[10px] font-bold text-dusty-400 uppercase tracking-widest mb-4">Calibration Core Residuals</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                       <span className="text-[10px] font-bold text-dusty-400 uppercase tracking-tighter">Intrinsic Tp</span>
                       <span className="text-xl font-mono text-teal">{calibratedDs.tp.toFixed(4)}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                       <span className="text-[10px] font-bold text-dusty-400 uppercase tracking-tighter">Extinction Ts</span>
                       <span className="text-xl font-mono text-teal">{calibratedDs.ts.toExponential(2)}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                       <span className="text-[10px] font-bold text-dusty-400 uppercase tracking-tighter">Offset &alpha;₀</span>
                       <span className="text-xl font-mono text-teal">{calibratedDs.alpha0.toFixed(2)}&deg;</span>
                    </div>
                    <div className="flex flex-col gap-1">
                       <span className="text-[10px] font-bold text-dusty-400 uppercase tracking-tighter">Peak DR</span>
                       <span className="text-xl font-mono text-teal">{calibratedDs.dynamic_range?.toFixed(1) || 'N/A'} <span className="text-[10px]">dB</span></span>
                    </div>
                  </div>
                </div>
              )}

              {applyResult && (
                <div className="bg-teal/5 dark:bg-teal/10 p-5 rounded-xl border border-teal/20 shadow-sm flex-1 animate-in fade-in zoom-in-95 duration-300">
                  <div className="flex justify-between items-center mb-4">
                     <h3 className="text-[10px] font-bold text-teal uppercase tracking-widest">Inverse Solution Found</h3>
                     <div className="px-1.5 py-0.5 bg-teal/20 text-teal rounded text-[9px] font-black border border-teal/30 tracking-widest">SUCCESS</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm font-mono text-teal">
                    <div className="flex flex-col p-3 bg-teal/5 rounded-lg border border-teal/10">
                      <span className="text-[9px] text-teal/70 uppercase font-bold tracking-widest mb-1">Rotator 1</span>
                      <span className="text-2xl font-bold">{applyResult.alpha1.toFixed(2)}&deg;</span>
                    </div>
                    <div className="flex flex-col p-3 bg-teal/5 rounded-lg border border-teal/10">
                      <span className="text-[9px] text-teal/70 uppercase font-bold tracking-widest mb-1">Rotator 2</span>
                      <span className="text-2xl font-bold">{applyResult.alpha2.toFixed(2)}&deg;</span>
                    </div>
                    <div className="col-span-2 flex flex-col p-3 bg-teal/5 rounded-lg border border-teal/10">
                      <span className="text-[9px] text-teal/70 uppercase font-bold tracking-widest mb-1">Achieved Absolute Intensity</span>
                      <div className="flex items-baseline gap-2">
                         <span className="text-2xl font-bold">{applyResult.actual_intensity.toFixed(4)}</span>
                         <span className="text-[10px] text-teal/50">goal: {applyResult.goal_intensity?.toFixed(4)}</span>
                      </div>
                      <p className="text-[9px] text-teal/60 mt-1">Err: {Math.abs(applyResult.actual_intensity - (applyResult.goal_intensity || 0)).toExponential(2)}</p>
                    </div>
                  </div>
                </div>
              )}

              <DeploymentEstimator calibratedDs={calibratedDs} />
            </div>
          </div>
        </motion.div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <AttenuatorSettingsPanel
          noiseMethod={noiseMethod}
          onChange={(updates) => {
            if (updates.noiseMethod !== undefined) setNoiseMethod(updates.noiseMethod);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
