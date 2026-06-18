import numpy as np
import os
import sys
import threading
import webbrowser
import time
import asyncio
import concurrent.futures
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import traceback

from backend.api.models import (
    CalculationRequest, CalculationResult, SpectralData,
    ReachabilityRequest, ReachabilityResponse,
    TdsRequest, TdsResponse, FtirRequest,
    AttenuatorCalibrateRequest, AttenuatorCalibrateResponse,
    AttenuatorApplyRequest, AttenuatorApplyResponse,
    AttenuatorDirectRequest
)
from backend.physics.analysis.tds import compute_fft, calculate_stokes_from_tds
from backend.physics.analysis.ftir import analyze_ftir
from backend.physics.analysis.attenuator import THzAttenuatorCalibrator, MuellerAttenuatorModel
from backend.physics.engine import PolarizationEngine
from backend.physics.config import AppConfig
from backend.physics.logger import logger

app = FastAPI(title="TYDEX Polarization Toolkit API")

# Initialize Engine
config = AppConfig.load_from_file()
engine = PolarizationEngine(config)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Use ThreadPoolExecutor for CPU bound tasks
thread_pool = concurrent.futures.ThreadPoolExecutor(max_workers=config.api.max_concurrent_requests if hasattr(config, 'api') else 5)

def result_to_dto(res) -> CalculationResult:
    """Helper to convert EngineResult to CalculationResult Pydantic model."""
    # Convert numpy arrays to lists for JSON
    plots = SpectralData(
        wavelengths=res.wl_plot.tolist(),
        azimuth=res.spec_data['azimuth'].tolist(),
        ellipticity=res.spec_data['ellipticity'].tolist(),
        retardation=res.spec_data['retardation'].tolist() if 'retardation' in res.spec_data else None,
        eoa=res.spec_data['eoa'].tolist() if 'eoa' in res.spec_data else None,
        purity=res.spec_data['purity'].tolist() if 'purity' in res.spec_data else None,
        transmission=res.spec_data['transmission'].tolist() if 'transmission' in res.spec_data else None,
        poincare_path=res.spec_data['poincare_path'] if 'poincare_path' in res.spec_data else None
    )
    
    # Clean the metrics dictionary for JSON
    clean_metrics = {}
    for k, v in res.metrics.items():
        if isinstance(v, np.ndarray):
            clean_metrics[k] = float(v[0]) if v.size > 0 else 0.0
        else:
            clean_metrics[k] = float(v)

    return CalculationResult(
        angles=res.angles.tolist(),
        metrics=clean_metrics,
        plots=plots,
        uncertainty=res.uncertainty,
        solver_message=res.solver_message,
        solver_metadata=res.solver_metadata
    )

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "version": "1.0.0"}

@app.get("/api/materials")
async def get_materials_info():
    from backend.physics.materials import WL_MIN, WL_MAX, _mat_data, _quartz_file
    import os
    
    file_name = os.path.splitext(os.path.basename(_quartz_file))[0]
    
    return {
        "wl_min": WL_MIN,
        "wl_max": WL_MAX,
        "name_ru": _mat_data.get("name_ru", ""),
        "name_en": _mat_data.get("name_en", ""),
        "file_name": file_name,
        "supplier": _mat_data.get("supplier", "Unknown")
    }

@app.get("/api/config")
async def get_app_config():
    """Возвращает текущую конфигурацию приложения для синхронизации с UI."""
    return {
        "angle_error": config.bootstrap.angle_error_deg,
        "target_az_dev": config.target_az_dev,
        "target_ell_dev": config.target_ell_dev,
        "bw_thresh": config.bandwidth_threshold,
        "wl_min": config.default_plot_wl_start,
        "wl_max": config.default_plot_wl_end,
        "show_bootstrap": config.show_bootstrap_on_run
    }

@app.post("/api/calculate", response_model=CalculationResult)
async def calculate(req: CalculationRequest):
    logger.info(f"API Request: /api/calculate | mode={req.mode} | az_in={req.az_in} | target={req.target_az}/{req.target_ell}")
    
    plot_range = None
    if req.plot_wl_start is not None and req.plot_wl_end is not None and req.plot_wl_points is not None:
        plot_range = (req.plot_wl_start, req.plot_wl_end, req.plot_wl_points)
        
    try:
        loop = asyncio.get_running_loop()
        timeout = getattr(config, 'api', None) 
        timeout_s = timeout.request_timeout_s if timeout else 120
        
        if req.current_angles is not None:
            # Direct Task (Fast)
            res = await loop.run_in_executor(
                thread_pool,
                lambda: engine.run_direct_task(
                    angles_deg=np.array(req.current_angles),
                    az_in=req.az_in,
                    ell_in=req.ell_in,
                    wl_start=req.wl_start,
                    wl_end=req.wl_end,
                    target_az=req.target_az,
                    target_ell=req.target_ell,
                    target_az_dev=req.target_az_dev,
                    target_ell_dev=req.target_ell_dev,
                    opt_mode=req.mode,
                    with_bootstrap=req.with_bootstrap,
                    bootstrap_iters=req.bootstrap_iters,
                    angle_error=req.angle_error,
                    sparse_pts=req.sparse_pts,
                    plot_range=plot_range,
                    thicknesses=req.thicknesses
                )
            )
        else:
            # Inverse Task (CPU heavy)
            res = await asyncio.wait_for(
                loop.run_in_executor(
                    thread_pool,
                    lambda: engine.run_inverse_task(
                        target_az=req.target_az,
                        target_ell=req.target_ell,
                        target_az_dev=req.target_az_dev,
                        target_ell_dev=req.target_ell_dev,
                        az_in=req.az_in,
                        ell_in=req.ell_in,
                        wl_start=req.wl_start,
                        wl_end=req.wl_end,
                        priority=req.priority,
                        opt_mode=req.mode,
                        with_bootstrap=req.with_bootstrap,
                        bootstrap_iters=req.bootstrap_iters,
                        angle_error=req.angle_error,
                        sparse_pts=req.sparse_pts,
                        weights=req.weights,
                        plot_range=plot_range
                    )
                ),
                timeout=timeout_s
            )
        return result_to_dto(res)
    except asyncio.TimeoutError:
        logger.error("Calculation Error: Request timeout reached")
        raise HTTPException(status_code=504, detail="Calculation timed out. Please try to reduce parameters.")
    except ValueError as ve:
        logger.error(f"Calculation Validation Error: {str(ve)}")
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Calculation Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Calculation failed. See server logs for details.")

@app.post("/api/reachability", response_model=ReachabilityResponse)
async def reachability(req: ReachabilityRequest):
    logger.info(f"API Request: /api/reachability | wl={req.wavelength} | n={req.n_samples}")
    try:
        loop = asyncio.get_running_loop()
        timeout = getattr(config, 'api', None) 
        timeout_s = timeout.request_timeout_s if timeout else 120
        
        points = await asyncio.wait_for(
            loop.run_in_executor(
                thread_pool,
                lambda: engine.calculate_reachability(
                    az_in=req.az_in,
                    ell_in=req.ell_in,
                    wavelength_um=req.wavelength,
                    n_samples=req.n_samples
                )
            ),
            timeout=timeout_s
        )
        return ReachabilityResponse(points=points.tolist())
    except asyncio.TimeoutError:
        logger.error("Reachability Error: Request timeout reached")
        raise HTTPException(status_code=504, detail="Reachability calculation timed out.")
    except Exception as e:
        logger.error(f"Reachability Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Reachability calculation failed. See server logs for details.")

@app.post("/api/tds/analyze", response_model=TdsResponse)
async def analyze_tds(req: TdsRequest):
    try:
        time_ps = np.array(req.time_ps)
        e45 = np.array(req.e45_amplitude)
        e315 = np.array(req.e315_amplitude)

        if not (len(time_ps) == len(e45) == len(e315)):
            raise ValueError("Arrays must have the same length")

        freq_thz, e45_freq = compute_fft(time_ps, e45, req.window_size)
        _, e315_freq = compute_fft(time_ps, e315, req.window_size)

        stokes = calculate_stokes_from_tds(e45_freq, e315_freq)

        return TdsResponse(
            frequency_thz=freq_thz.tolist(),
            S0=stokes['S0'].tolist(),
            S1=stokes['S1'].tolist(),
            S2=stokes['S2'].tolist(),
            S3=stokes['S3'].tolist(),
            azimuth_deg=stokes['azimuth_deg'].tolist(),
            ellipticity_deg=stokes['ellipticity_deg'].tolist()
        )
    except Exception as e:
        logger.error(f"TDS Analyze Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="TDS Analyze failed.")

@app.post("/api/ftir/analyze", response_model=TdsResponse)
async def analyze_ftir_endpoint(req: FtirRequest):
    try:
        res = analyze_ftir(
            req.frequency_cm1,
            req.i_0,
            req.i_45,
            req.i_90,
            req.i_135
        )
        return TdsResponse(
            frequency_thz=res["frequency_thz"],
            S0=res["s0"],
            S1=res["s1"],
            S2=res["s2"],
            S3=res["s3_mod"],
            azimuth_deg=res["azimuth_deg"],
            ellipticity_deg=res["ellipticity_deg"],
            transmission=res["transmission"]
        )
    except Exception as e:
        logger.error(f"FTIR Analyze Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="FTIR Analyze failed.")

@app.post("/api/attenuator/calibrate", response_model=AttenuatorCalibrateResponse)
async def calibrate_attenuator(req: AttenuatorCalibrateRequest):
    try:
        # Determine the calibration folder based on the serial number
        subfolder = req.serial if req.serial else "demo"
        folder_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "calibrations", subfolder)
        
        # Fallback to default calibrations if folder doesn't exist
        if not os.path.exists(folder_path):
            folder_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "calibrations")
            
        if not os.path.exists(folder_path):
            return AttenuatorCalibrateResponse(angles=[], transmissions=[], tp=1.0, ts=0.0)
            
        calibrator = THzAttenuatorCalibrator(folder_path)
        calibrator.parse_and_process()
        
        angles, T_exp, dr_db = calibrator.extract_calibration_curve(req.freq_target, req.freq_bandwidth, noise_method=req.noise_method)
        Tp_extracted, Ts_extracted, alpha0_extracted = calibrator.fit_physical_parameters(angles, T_exp)
        
        freqs, spectra, dr_spectrum = calibrator.get_spectral_curves(noise_method=req.noise_method)
        
        return AttenuatorCalibrateResponse(
            angles=angles.tolist(),
            transmissions=T_exp.tolist(),
            tp=Tp_extracted,
            ts=Ts_extracted,
            alpha0=alpha0_extracted,
            dynamic_range=float(dr_db) if dr_db is not None else None,
            freqs=freqs,
            spectra=spectra,
            dr_spectrum=dr_spectrum
        )
    except Exception as e:
        logger.error(f"Attenuator Calibration Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Attenuator calibration failed.")

@app.post("/api/attenuator/apply", response_model=AttenuatorApplyResponse)
async def apply_attenuator(req: AttenuatorApplyRequest):
    try:
        model = MuellerAttenuatorModel(Tp=req.tp, Ts=req.ts)
        S_in = np.array(req.S_in)
        
        a1, a2, goal_intensity = model.inverse_advanced(
            S_in, 
            req.target_metric_mode, 
            req.target_metric_value, 
            req.reference_mode, 
            req.detector_type, 
            req.target_azimuth
        )
        S_final = model.forward_advanced(S_in, a1, a2, req.detector_type, req.target_azimuth)
        
        return AttenuatorApplyResponse(
            alpha1=a1,
            alpha2=a2,
            S_out=S_final.tolist(),
            actual_intensity=float(S_final[0]),
            goal_intensity=goal_intensity
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Attenuator Apply Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Attenuator calculation failed.")

@app.post("/api/attenuator/direct", response_model=AttenuatorApplyResponse)
async def direct_attenuator(req: AttenuatorDirectRequest):
    try:
        model = MuellerAttenuatorModel(Tp=req.tp, Ts=req.ts)
        S_in = np.array(req.S_in)
        
        S_final = model.forward_advanced(S_in, req.alpha1, req.alpha2, req.detector_type, req.target_azimuth)
        
        return AttenuatorApplyResponse(
            alpha1=req.alpha1,
            alpha2=req.alpha2,
            S_out=S_final.tolist(),
            actual_intensity=float(S_final[0]),
            goal_intensity=float(S_final[0]) # For direct we don't have a goal
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Attenuator Direct Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Attenuator direct calculation failed.")


# Mount static files for production (PyInstaller /exe path)
def get_base_path():
    try:
        return sys._MEIPASS
    except Exception:
        return os.path.abspath(".")

dist_path = os.path.join(get_base_path(), "dist")

if os.path.exists(dist_path):
    # Mount assets folder
    assets_path = os.path.join(dist_path, "assets")
    if os.path.exists(assets_path):
        app.mount("/assets", StaticFiles(directory=assets_path), name="assets")
    
    @app.get("/{catchall:path}")
    def serve_react_app(catchall: str):
        # Serve any requested file if it exists and is under dist_path, otherwise return index.html
        requested_path = os.path.abspath(os.path.join(dist_path, catchall))
        if not requested_path.startswith(os.path.abspath(dist_path)):
            # Fallback to index if attempting path traversal
            return FileResponse(os.path.join(dist_path, "index.html"))
        if os.path.isfile(requested_path):
            return FileResponse(requested_path)
        return FileResponse(os.path.join(dist_path, "index.html"))
else:
    logger.warning(f"Dist folder not found at {dist_path}! Frontend will not be served.")

def open_browser():
    time.sleep(1.5)
    webbrowser.open("http://localhost:8000")

if __name__ == "__main__":
    # 1. ОБЯЗАТЕЛЬНО для Windows + PyInstaller + SciPy/Multiprocessing
    import multiprocessing
    multiprocessing.freeze_support()

    if "--test" in sys.argv:
        print("Frontend/Backend check successful")
        sys.exit(0)

    if getattr(sys, 'frozen', False):
        # Мы в .exe файле
        # 2. Запускаем браузер только в основном процессе
        threading.Thread(target=open_browser, daemon=True).start()
        
        # 3. В .exe передаем объект app напрямую, слушаем только локальный интерфейс для безопасности
        uvicorn.run(
            app, 
            host="127.0.0.1", 
            port=8000, 
            workers=1  # Важно: сервер должен быть в 1 поток, SciPy сам создаст свои процессы
        )
    else:
        # Вызов в Dev Build AI
        uvicorn.run(
            "backend.main:app", 
            host="127.0.0.1", 
            port=8005, 
            reload=True
        )