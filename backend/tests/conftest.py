import pytest
import numpy as np
from backend.physics.config import AppConfig

def pytest_addoption(parser):
    parser.addoption(
        "--plot", action="store_true", default=False, help="Show plots for visual verification"
    )

@pytest.fixture
def show_plots(request):
    return request.config.getoption("--plot")

@pytest.fixture
def app_config():
    return AppConfig(
        thicknesses_um=[1000.0, 500.0],
        default_opt_wl_start=160.0,
        default_opt_wl_end=170.0,
        bandwidth_threshold=0.1
    )
