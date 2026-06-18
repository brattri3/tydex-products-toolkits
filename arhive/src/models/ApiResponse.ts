import { CalculationResult, SpectralData, UncertaintyData, AppMetrics, ReachabilityResponse } from '../types';

export class ReachabilityResponseModel implements ReachabilityResponse {
  points: number[][]; // [x, y, z][]

  constructor(data: any = {}) {
    this.points = data.points || [];
  }
}

export class SpectralDataModel implements SpectralData {
  wavelengths: number[];
  azimuth: number[];
  ellipticity: number[];
  retardation: number[];
  eoa: number[];
  purity: number[];
  transmission: number[];
  poincare_path: { az: number; ell: number; type?: string }[];

  constructor(data: any = {}) {
    this.wavelengths = data.wavelengths || [];
    this.azimuth = data.azimuth || [];
    this.ellipticity = data.ellipticity || [];
    this.retardation = data.retardation || [];
    this.eoa = data.eoa || [];
    this.purity = data.purity || [];
    this.transmission = data.transmission || [];
    this.poincare_path = data.poincare_path || [];
  }
}

export class CalculationResultModel implements CalculationResult {
  angles: number[];
  metrics: AppMetrics;
  plots: SpectralDataModel;
  uncertainty?: UncertaintyData;
  solver_message: string;
  solver_metadata?: Record<string, any>;
  isRecalc?: boolean;

  constructor(data: any = {}) {
    this.angles = data.angles || [];
    this.metrics = data.metrics || {
      rms_ell: 0,
      rms_az: 0,
      avg_az_err_deg: 0,
      bandwidth_pct: 0,
      bandwidth_az: 0,
      bandwidth_ell: 0,
      stability_index: 0,
      avg_purity: 0,
      merit_function: 0
    };
    this.plots = new SpectralDataModel(data.plots);
    this.uncertainty = data.uncertainty;
    this.solver_message = data.solver_message || '';
    this.solver_metadata = data.solver_metadata;
    this.isRecalc = data.isRecalc;
  }

  get isSuccessful(): boolean {
    return this.solver_message.includes('Found') || this.solver_message.includes('Success');
  }
}
