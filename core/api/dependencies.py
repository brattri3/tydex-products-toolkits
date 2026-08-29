import concurrent.futures
import os

from polarization_engine.config import AppConfig
from polarization_engine.engine import PolarizationEngine

from api.services.attenuator import AttenuatorService
from api.services.spectroscopy import SpectroscopyService

# Global instances (initialized on startup, or lazily)
config = AppConfig.load_from_file()
engine = PolarizationEngine(config)

# Get base_dir for data files
base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

spectroscopy_service = SpectroscopyService()
attenuator_service = AttenuatorService(base_dir=base_dir)

# Thread pool for CPU-bound tasks
max_workers = config.api.max_concurrent_requests if hasattr(config, "api") else 5
thread_pool = concurrent.futures.ThreadPoolExecutor(max_workers=max_workers)


def get_config() -> AppConfig:
    return config


def get_engine() -> PolarizationEngine:
    return engine


def get_thread_pool() -> concurrent.futures.ThreadPoolExecutor:
    return thread_pool


def get_spectroscopy_service() -> SpectroscopyService:
    return spectroscopy_service


def get_attenuator_service() -> AttenuatorService:
    return attenuator_service
