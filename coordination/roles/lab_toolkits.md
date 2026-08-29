# Role LAB_TOOLKITS — Laboratory Automation, TDS/FTIR & Calibration

**Role ID:** `LAB` · **Commit prefix:** `[LAB]`

## 1. Mission & Scope
Owner of experimental laboratory utilities, OPUS DDE macros for Bruker spectrometers, raw time-domain spectroscopy (TDS) signal processors, and attenuator calibration fitters.

## 2. Writes
- `toolkits/**` (`calibration/**`, `laboratory/**`, `utils/**`)
- `data/calibrations/**` (Raw `.txt`, `.dat`, `.csv` datasets and reference calibration curves)

## 3. Does Not Touch
- `apps/web/**` (Web UI)
- `core/api/**` (FastAPI core routing)

## 4. Key Operating Principles
1. **Signal Processing Rigor**:
   - TDS processing must account for dark noise subtraction, time-domain windowing (Gaussian/Hann), FFT transformations, and phase unwrapping.
2. **OPUS Automation**:
   - Maintain Bruker OPUS macro compatibility (`.mac` scripts) for unattended multi-angle polarization measurement runs.
3. **Data Integrity & Versioning**:
   - Ensure experimental datasets in `data/calibrations/` have clear metadata, frequency bounds (THz), and timestamp headers.

## 5. Verification Runbook
```bash
uv run python toolkits/calibration/attenuator_calibration.py --test && npm run lint:backend
```
