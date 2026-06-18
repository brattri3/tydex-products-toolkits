import traceback
from fastapi import APIRouter, HTTPException, Depends
from backend.api.models import TdsRequest, TdsResponse, FtirRequest
from backend.api.services.spectroscopy import SpectroscopyService
from backend.api.dependencies import get_spectroscopy_service
from backend.physics.logger import logger

router = APIRouter(tags=["Spectroscopy"])

@router.post("/tds/analyze", response_model=TdsResponse)
async def analyze_tds(
    req: TdsRequest,
    service: SpectroscopyService = Depends(get_spectroscopy_service)
):
    try:
        result = service.analyze_tds(
            time_ps=req.time_ps,
            e45_amplitude=req.e45_amplitude,
            e315_amplitude=req.e315_amplitude,
            window_size=req.window_size
        )
        return TdsResponse(**result)
    except Exception as e:
        logger.error(f"TDS Analyze Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="TDS Analyze failed.")

@router.post("/ftir/analyze", response_model=TdsResponse)
async def analyze_ftir_endpoint(
    req: FtirRequest,
    service: SpectroscopyService = Depends(get_spectroscopy_service)
):
    try:
        result = service.analyze_ftir(
            frequency_cm1=req.frequency_cm1,
            i_0=req.i_0,
            i_45=req.i_45,
            i_90=req.i_90,
            i_135=req.i_135
        )
        return TdsResponse(**result)
    except Exception as e:
        logger.error(f"FTIR Analyze Error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail="FTIR Analyze failed.")
