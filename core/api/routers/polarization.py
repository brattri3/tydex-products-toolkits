import asyncio
import concurrent.futures
import traceback

import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from polarization_engine.config import AppConfig
from polarization_engine.engine import PolarizationEngine
from polarization_engine.logger import logger

from api.dependencies import get_config, get_engine, get_thread_pool
from api.models import (
    CalculationRequest,
    CalculationResult,
    ReachabilityRequest,
    ReachabilityResponse,
    SpectralData,
)

router = APIRouter(tags=["Polarization"])


def result_to_dto(res) -> CalculationResult:
    """Helper to convert EngineResult to CalculationResult Pydantic model."""
    plots = SpectralData(
        wavelengths=res.wl_plot.tolist(),
        azimuth=res.spec_data["azimuth"].tolist(),
        ellipticity=res.spec_data["ellipticity"].tolist(),
        retardation=res.spec_data["retardation"].tolist()
        if "retardation" in res.spec_data
        else None,
        eoa=res.spec_data["eoa"].tolist() if "eoa" in res.spec_data else None,
        purity=res.spec_data["purity"].tolist() if "purity" in res.spec_data else None,
        transmission=res.spec_data["transmission"].tolist()
        if "transmission" in res.spec_data
        else None,
        poincare_path=res.spec_data["poincare_path"] if "poincare_path" in res.spec_data else None,
        condition_number=res.spec_data["condition_number"].tolist()
        if "condition_number" in res.spec_data and res.spec_data["condition_number"] is not None
        else None,
        diattenuation=res.spec_data["diattenuation"].tolist()
        if "diattenuation" in res.spec_data and res.spec_data["diattenuation"] is not None
        else None,
    )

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
        solver_metadata=res.solver_metadata,
    )


@router.post("/calculate", response_model=CalculationResult)
async def calculate(
    req: CalculationRequest,
    config: AppConfig = Depends(get_config),
    engine: PolarizationEngine = Depends(get_engine),
    thread_pool: concurrent.futures.ThreadPoolExecutor = Depends(get_thread_pool),
):
    logger.info(
        f"API Request: /api/calculate | mode={req.mode} | az_in={req.az_in} | target={req.target_az}/{req.target_ell}"
    )

    plot_range = None
    if (
        req.plot_wl_start is not None
        and req.plot_wl_end is not None
        and req.plot_wl_points is not None
    ):
        plot_range = (req.plot_wl_start, req.plot_wl_end, req.plot_wl_points)

    try:
        loop = asyncio.get_running_loop()
        timeout = getattr(config, "api", None)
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
                    thicknesses=req.thicknesses,
                ),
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
                        plot_range=plot_range,
                    ),
                ),
                timeout=timeout_s,
            )
        return result_to_dto(res)
    except asyncio.TimeoutError:
        logger.error("Calculation Error: Request timeout reached")
        raise HTTPException(
            status_code=504, detail="Calculation timed out. Please try to reduce parameters."
        )
    except ValueError as ve:
        logger.error(f"Calculation Validation Error: {str(ve)}")
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Calculation Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(
            status_code=500, detail="Calculation failed. See server logs for details."
        )


@router.post("/reachability", response_model=ReachabilityResponse)
async def reachability(
    req: ReachabilityRequest,
    config: AppConfig = Depends(get_config),
    engine: PolarizationEngine = Depends(get_engine),
    thread_pool: concurrent.futures.ThreadPoolExecutor = Depends(get_thread_pool),
):
    logger.info(f"API Request: /api/reachability | wl={req.wavelength} | n={req.n_samples}")
    try:
        loop = asyncio.get_running_loop()
        timeout = getattr(config, "api", None)
        timeout_s = timeout.request_timeout_s if timeout else 120

        points = await asyncio.wait_for(
            loop.run_in_executor(
                thread_pool,
                lambda: engine.calculate_reachability(
                    az_in=req.az_in,
                    ell_in=req.ell_in,
                    wavelength_um=req.wavelength,
                    n_samples=req.n_samples,
                ),
            ),
            timeout=timeout_s,
        )
        return ReachabilityResponse(points=points.tolist())
    except asyncio.TimeoutError:
        logger.error("Reachability Error: Request timeout reached")
        raise HTTPException(status_code=504, detail="Reachability calculation timed out.")
    except Exception as e:
        logger.error(f"Reachability Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(
            status_code=500, detail="Reachability calculation failed. See server logs for details."
        )
