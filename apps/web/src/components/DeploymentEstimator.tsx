import { useState } from 'react';
import { AttenuatorCalibrateResponse } from '../types';

interface DeploymentEstimatorProps {
  calibratedDs: AttenuatorCalibrateResponse | null;
}

export function DeploymentEstimator({ calibratedDs }: DeploymentEstimatorProps) {
  const [scheme, setScheme] = useState<'polarized' | 'unpolarized'>('polarized');
  const [angle, setAngle] = useState<number>(45);

  if (!calibratedDs) return null;

  const rad = ((angle - calibratedDs.alpha0) * Math.PI) / 180;

  let transmission = 0;
  if (scheme === 'polarized') {
    // Polarized Source -> Attenuator -> Any Detector (cos^4)
    transmission =
      calibratedDs.tp * Math.pow(Math.cos(rad), 4) + calibratedDs.ts * Math.pow(Math.sin(rad), 4);
  } else {
    // Unpolarized Source -> Attenuator -> Any Detector (0.5 * cos^2)
    transmission =
      0.5 * calibratedDs.tp * Math.pow(Math.cos(rad), 2) +
      0.5 * calibratedDs.ts * Math.pow(Math.sin(rad), 2);
  }

  const db = 10 * Math.log10(Math.max(transmission, 1e-12));

  return (
    <div className="bg-dusty-800 dark:bg-midnight-800 p-5 rounded-xl border border-dusty-700 dark:border-midnight-600 shadow-sm flex-1 flex flex-col">
      <h3 className="text-[10px] font-bold text-dusty-400 uppercase tracking-widest mb-4">
        Deployment Scheme Estimator
      </h3>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-dusty-300 dark:text-midnight-300 font-medium">
            Input Light Source
          </label>
          <select
            value={scheme}
            onChange={(e) => setScheme(e.target.value as any)}
            className="bg-dusty-900 dark:bg-midnight-900 border border-dusty-700 dark:border-midnight-600 text-sm rounded-lg p-2 text-dusty-100 dark:text-midnight-100 focus:outline-none focus:border-teal"
          >
            <option value="polarized">Linear Polarized (TDS / Lasers)</option>
            <option value="unpolarized">Unpolarized (Thermal / BWO)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center">
            <label className="text-xs text-dusty-300 dark:text-midnight-300 font-medium">
              Rotation Angle (&theta;)
            </label>
            <span className="text-xs font-mono text-teal">{angle}&deg;</span>
          </div>
          <input
            type="range"
            min="0"
            max="90"
            step="1"
            value={angle}
            onChange={(e) => setAngle(parseFloat(e.target.value))}
            className="w-full accent-teal"
          />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-3 p-3 bg-dusty-900 dark:bg-midnight-900 rounded-lg border border-dusty-700 dark:border-midnight-600">
          <div className="flex flex-col">
            <span className="text-[9px] text-dusty-400 font-bold uppercase tracking-widest">
              Expected Loss
            </span>
            <span className="text-lg font-mono font-bold text-red-400">{db.toFixed(2)} dB</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] text-dusty-400 font-bold uppercase tracking-widest">
              Transmission
            </span>
            <span className="text-lg font-mono font-bold text-teal">
              {(transmission * 100).toPrecision(3)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
