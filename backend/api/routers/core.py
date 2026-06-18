from fastapi import APIRouter, Depends
from backend.physics.config import AppConfig
from backend.api.dependencies import get_config

router = APIRouter()

@router.get("/health", tags=["Core"])
async def health_check():
    return {"status": "ok", "version": "1.0.0"}

@router.get("/materials", tags=["Core"])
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

@router.get("/config", tags=["Core"])
async def get_app_config(config: AppConfig = Depends(get_config)):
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
