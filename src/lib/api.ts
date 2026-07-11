export interface ApiRequestOptions {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

const IS_SANDBOX =
  window.location.hostname.includes('run.app') || window.location.hostname.includes('sandbox');

export async function apiRequest<T>(
  url: string,
  options: Omit<RequestInit, 'body'> & { body?: any },
  apiOptions: ApiRequestOptions = {}
): Promise<T> {
  // If we are running in the sandbox/dev environment with no backend, just mock the data directly
  if (IS_SANDBOX) {
    if (url.includes('/api/materials')) {
      return {
        wl_min: 150,
        wl_max: 3000,
        name_en: 'Quartz (Mock)',
        supplier: 'AI Studio Sandbox',
        file_name: 'mock.csv',
      } as any;
    }
    if (url.includes('/api/config')) {
      return {} as any;
    }
    if (url.includes('/api/calculate')) {
      console.log('[Sandbox] Mocking calculation...');
      const b = options.body;
      const targetAz = b && b.target_az !== undefined ? b.target_az : 0;
      const targetEll = b && b.target_ell !== undefined ? b.target_ell : 0;

      // Simulate delay to make the UI look like it's calculating
      await new Promise((r) => setTimeout(r, 500));

      return {
        angles: [120.5, 92.1, -45.1],
        metrics: {
          rms_ell: 0.004,
          rms_az: 0.02,
          avg_az_err_deg: 0.05,
          bandwidth_pct: 12,
          bandwidth_az: 15,
          bandwidth_ell: 10,
          avg_purity: 1.0,
        },
        plots: {
          wavelengths: [200, 400, 600, 800],
          azimuth: [targetAz, targetAz, targetAz, targetAz],
          ellipticity: [targetEll, targetEll, targetEll, targetEll],
          retardation: [180, 180, 180, 180],
          purity: [1, 1, 1, 1],
        },
        solver_message: 'Mocked Success',
        solver_metadata: {
          duration_s: 0.012,
          iterations: 15,
          nfev: 45,
          achieved: { az: targetAz, ell: targetEll },
        },
      } as any;
    }
    if (url.includes('/api/reachability')) {
      return {
        points: [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
        ],
      } as any;
    }
    if (url.includes('/api/attenuator/calibrate')) {
      const b = options.body || {};
      const serial = b.serial || 'demo';

      let tp = 0.95;
      let ts = 0.005;
      let alpha0 = 0.2;
      let freqs = [0.1, 0.5, 1.0, 1.5, 2.0];
      let dr_spectrum = [-50, -55, -60, -65, -70];
      let spectra: Record<string, number[]> = {
        '0': [0, -0.5, -1, -2, -3],
        '45': [-3, -4, -6, -10, -15],
        '90': [-30, -35, -40, -45, -50],
      };

      if (serial === 'TYDEX-TGC-MW-85') {
        tp = 0.925;
        ts = 0.0001;
        alpha0 = 0.12;
        freqs = [0.1, 0.2, 0.3, 0.4, 0.5];
        dr_spectrum = [-40, -42, -44, -45, -46];
        spectra = {
          '0': [0, -0.1, -0.2, -0.3, -0.34],
          '45': [-3.1, -3.2, -3.3, -3.4, -3.5],
          '90': [-40, -42, -44, -45, -46],
        };
      } else if (serial === 'TYDEX-TGC-THZ-51') {
        tp = 0.782;
        ts = 0.0003;
        alpha0 = 0.08;
        freqs = [0.1, 0.5, 1.0, 1.5, 2.0];
        dr_spectrum = [-38, -40, -42, -45, -48];
        spectra = {
          '0': [0, -0.3, -0.7, -1.0, -1.08],
          '45': [-3.5, -4.0, -4.5, -5.0, -5.5],
          '90': [-38, -40, -42, -45, -48],
        };
      } else if (serial === 'TYDEX-TGC-IR-38') {
        tp = 0.848;
        ts = 0.001;
        alpha0 = 0.05;
        freqs = [0.1, 1.0, 5.0, 10.0, 15.0];
        dr_spectrum = [-35, -36, -37, -38, -40];
        spectra = {
          '0': [0, -0.1, -0.4, -0.6, -0.72],
          '45': [-3.2, -3.4, -3.8, -4.0, -4.2],
          '90': [-35, -36, -37, -38, -40],
        };
      }

      return {
        angles: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90],
        transmissions: [
          tp,
          tp * 0.95,
          tp * 0.85,
          tp * 0.7,
          tp * 0.5,
          tp * 0.3,
          tp * 0.15,
          tp * 0.05,
          tp * 0.01,
          ts,
        ],
        tp,
        ts,
        alpha0,
        freqs,
        spectra,
        dr_spectrum,
      } as any;
    }
    return { message: 'Mock response', data: [] } as any;
  }

  const { timeout = 60000, retries = 2, retryDelay = 1000 } = apiOptions;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const onAbort = () => controller.abort();
      if (options.signal) {
        if (options.signal.aborted) {
          throw new Error('AbortError');
        }
        options.signal.addEventListener('abort', onAbort);
      }

      const response = await fetch(url, {
        ...options,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      if (options.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }

      const rawText = await response.text();

      if (!response.ok) {
        let errorData: any = {};
        try {
          errorData = JSON.parse(rawText);
        } catch {
          errorData = { error: rawText || `HTTP ${response.status}` };
        }
        const err = new Error(errorData.error || errorData.detail || `HTTP ${response.status}`);
        (err as any).status = response.status;
        throw err;
      }

      let result: any;
      try {
        result = JSON.parse(rawText);
      } catch {
        throw new Error('Invalid JSON response from server');
      }

      return result as T;
    } catch (error: any) {
      lastError = error;

      if (error.name === 'AbortError' || error.message === 'AbortError') {
        throw error;
      }

      if (error.message === 'BACKEND_NOT_RUNNING') {
        throw error;
      }

      // Do not retry on client errors (4xx) except 429 Too Many Requests
      if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) {
        throw error;
      }

      // Retry for network errors and 5xx
      if (attempt < retries) {
        // Exponential backoff
        await new Promise((resolve) => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError;
}
