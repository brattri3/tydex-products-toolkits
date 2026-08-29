from fastapi import APIRouter

from .attenuator import router as attenuator_router
from .core import router as core_router
from .polarization import router as polarization_router
from .spectroscopy import router as spectroscopy_router

# Суб-роутер для API v1
api_v1_router = APIRouter(prefix="/api/v1")

# Подключаем все доменные роутеры
# Мы уберем prefix="/api" из самих роутеров в следующих шагах для чистоты
api_v1_router.include_router(core_router)
api_v1_router.include_router(polarization_router)
api_v1_router.include_router(spectroscopy_router)
api_v1_router.include_router(attenuator_router)

__all__ = ["api_v1_router"]
