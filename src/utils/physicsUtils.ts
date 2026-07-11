export function getPolarizerMatrix(tp: number, ts: number): number[][] {
  const m00 = (tp + ts) / 2;
  const m01 = (tp - ts) / 2;
  const m22 = Math.sqrt(Math.max(0, tp * ts));
  return [
    [m00, m01, 0, 0],
    [m01, m00, 0, 0],
    [0, 0, m22, 0],
    [0, 0, 0, m22],
  ];
}

export function getRotationMatrix(thetaDeg: number): number[][] {
  const th = (thetaDeg * 2 * Math.PI) / 180;
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [
    [1, 0, 0, 0],
    [0, c, s, 0],
    [0, -s, c, 0],
    [0, 0, 0, 1],
  ];
}

export function multiplyMatrices(A: number[][], B: number[][]): number[][] {
  const C = Array(4)
    .fill(0)
    .map(() => Array(4).fill(0));
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += A[i][k] * B[k][j];
      }
      C[i][j] = sum;
    }
  }
  return C;
}

export function multiplyMatrixVector(M: number[][], V: number[]): number[] {
  const Out = Array(4).fill(0);
  for (let i = 0; i < 4; i++) {
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      sum += M[i][j] * V[j];
    }
    Out[i] = sum;
  }
  return Out;
}

export function getRotatedPolarizer(thetaDeg: number, tp: number, ts: number): number[][] {
  const R = getRotationMatrix(thetaDeg);
  const R_inv = getRotationMatrix(-thetaDeg);
  const M = getPolarizerMatrix(tp, ts);
  return multiplyMatrices(R_inv, multiplyMatrices(M, R));
}

export function forwardAdvancedTS(
  S_in: number[],
  a1: number,
  a2: number,
  tp: number,
  ts: number,
  detectorType: string,
  targetAzimuth: number
): number[] {
  const M1 = getRotatedPolarizer(a1, tp, ts);
  const M2 = getRotatedPolarizer(a2, tp, ts);
  let S_out = multiplyMatrixVector(multiplyMatrices(M2, M1), S_in);
  if (detectorType === 'sensitive') {
    const M_det = getRotatedPolarizer(targetAzimuth, tp, ts);
    S_out = multiplyMatrixVector(M_det, S_out);
  }
  return S_out;
}

export interface UncertaintyResult {
  nominalIntensity: number;
  minIntensity: number;
  maxIntensity: number;
  totalError: number;
  errorPercent: number;
  dbValue: number;
  dbError: number;
}

/**
 * Propagates uncertainties of mechanically rotated polarizers as independent variables.
 */
export function propagateUncertainty(
  S_in: number[],
  a1: number,
  a2: number,
  tp: number,
  ts: number,
  detectorType: string,
  targetAzimuth: number,
  angleTolerance: number, // degrees, e.g. 0.15
  intensityNoise: number // percent, e.g. 1.0 (mean ±1%)
): UncertaintyResult {
  const S_nom = forwardAdvancedTS(S_in, a1, a2, tp, ts, detectorType, targetAzimuth);
  const I_nom = S_nom[0];

  // Evaluate extreme alignment scenarios
  const S_uu = forwardAdvancedTS(
    S_in,
    a1 + angleTolerance,
    a2 + angleTolerance,
    tp,
    ts,
    detectorType,
    targetAzimuth
  );
  const S_ud = forwardAdvancedTS(
    S_in,
    a1 + angleTolerance,
    a2 - angleTolerance,
    tp,
    ts,
    detectorType,
    targetAzimuth
  );
  const S_du = forwardAdvancedTS(
    S_in,
    a1 - angleTolerance,
    a2 + angleTolerance,
    tp,
    ts,
    detectorType,
    targetAzimuth
  );
  const S_dd = forwardAdvancedTS(
    S_in,
    a1 - angleTolerance,
    a2 - angleTolerance,
    tp,
    ts,
    detectorType,
    targetAzimuth
  );

  const dI_uu = Math.abs(S_uu[0] - I_nom);
  const dI_ud = Math.abs(S_ud[0] - I_nom);
  const dI_du = Math.abs(S_du[0] - I_nom);
  const dI_dd = Math.abs(S_dd[0] - I_nom);

  const angleError = Math.max(dI_uu, dI_ud, dI_du, dI_dd);
  const sourceError = I_nom * (intensityNoise / 100);

  // Combine independent errors in quadrature (RMS addition)
  const totalError = Math.sqrt(angleError * angleError + sourceError * sourceError);

  const minIntensity = Math.max(0, I_nom - totalError);
  const maxIntensity = I_nom + totalError;
  const errorPercent = I_nom > 0 ? (totalError / I_nom) * 100 : 0;

  // Attenuation: 10 * log10(I_nom)
  const dbValue = I_nom > 0 ? 10 * Math.log10(I_nom) : -75;
  // d(10*log10(I)) = 10 * log10(e) * dI / I = 4.34294 * dI / I
  const dbError = I_nom > 0 ? (4.342944 * totalError) / I_nom : 0;

  return {
    nominalIntensity: I_nom,
    minIntensity,
    maxIntensity,
    totalError,
    errorPercent,
    dbValue,
    dbError,
  };
}
