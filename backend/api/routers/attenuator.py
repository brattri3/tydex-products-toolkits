import traceback

from fastapi import APIRouter, Depends, HTTPException

from backend.api.dependencies import get_attenuator_service
from backend.api.models import (
    AttenuatorApplyRequest,
    AttenuatorApplyResponse,
    AttenuatorCalibrateRequest,
    AttenuatorCalibrateResponse,
    AttenuatorDirectRequest,
)
from backend.api.services.attenuator import AttenuatorService
from backend.physics.logger import logger

router = APIRouter(prefix="/attenuator", tags=["Attenuator"])


@router.post("/calibrate", response_model=AttenuatorCalibrateResponse)
async def calibrate_attenuator(
    req: AttenuatorCalibrateRequest, service: AttenuatorService = Depends(get_attenuator_service)
):
    try:
        result = service.calibrate(
            serial=req.serial,
            freq_target=req.freq_target,
            freq_bandwidth=req.freq_bandwidth,
            noise_method=req.noise_method,
        )
        return AttenuatorCalibrateResponse(**result)
    except Exception as e:
        logger.error(f"Attenuator Calibration Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Attenuator calibration failed.")


@router.post("/apply", response_model=AttenuatorApplyResponse)
async def apply_attenuator(
    req: AttenuatorApplyRequest, service: AttenuatorService = Depends(get_attenuator_service)
):
    try:
        result = service.apply(
            tp=req.tp,
            ts=req.ts,
            s_in=req.S_in,
            target_metric_mode=req.target_metric_mode,
            target_metric_value=req.target_metric_value,
            reference_mode=req.reference_mode,
            detector_type=req.detector_type,
            target_azimuth=req.target_azimuth,
            freq_THz=req.freq_THz,
            use_case_scenario=req.use_case_scenario,
            angle_offset=req.angle_offset,
        )
        return AttenuatorApplyResponse(**result)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Attenuator Apply Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Attenuator calculation failed.")


@router.post("/direct", response_model=AttenuatorApplyResponse)
async def direct_attenuator(
    req: AttenuatorDirectRequest, service: AttenuatorService = Depends(get_attenuator_service)
):
    try:
        result = service.direct(
            tp=req.tp,
            ts=req.ts,
            s_in=req.S_in,
            alpha1=req.alpha1,
            alpha2=req.alpha2,
            detector_type=req.detector_type,
            target_azimuth=req.target_azimuth,
            freq_THz=req.freq_THz,
            use_case_scenario=req.use_case_scenario,
            angle_offset=req.angle_offset,
        )
        return AttenuatorApplyResponse(**result)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"Attenuator Direct Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="Attenuator direct calculation failed.")
