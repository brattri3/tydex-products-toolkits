import numpy as np
import pytest

from polarization_engine.config import AppConfig
from polarization_engine.engine import PolarizationEngine


def test_negative_invalid_thickness():
    """Test physics engine behavior with invalid thicknesses (e.g., negative)."""
    with pytest.raises(ValueError, match="All thicknesses must be positive values."):
        AppConfig(thicknesses_um=[-500.0, 1000.0])


def test_negative_empty_thickness():
    """Test engine with empty thickness array."""
    with pytest.raises(ValueError, match="Thicknesses list cannot be empty."):
        AppConfig(thicknesses_um=[])


def test_negative_wavelength_out_of_bounds(app_config):
    """Test wavelengths out of bounds."""
    engine = PolarizationEngine(app_config)
    angles = np.array([10.0, 45.0, 80.0])

    with pytest.raises(ValueError):
        engine.run_direct_task(
            angles_deg=angles,
            az_in=0.0,
            ell_in=0.0,
            wl_start=1.0,  # Too low for Terahertz range if dn not calibrated
            wl_end=5.0,
            opt_mode="achromatic",
        )


def test_mismatch_angles_and_thicknesses(app_config):
    """Number of angles must match number of plates."""
    engine = PolarizationEngine(app_config)
    # config (from conftest) has 2 thicknesses: [1000.0, 500.0]
    angles = np.array([10.0, 45.0, 30.0])  # 3 angles instead of 2

    with pytest.raises(ValueError):
        engine.run_direct_task(
            angles_deg=angles,
            az_in=0.0,
            ell_in=0.0,
            wl_start=160.0,
            wl_end=170.0,
            opt_mode="achromatic",
        )
