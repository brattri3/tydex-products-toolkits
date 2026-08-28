import numpy as np

from polarization_engine.engine import PolarizationEngine


def test_direct_solver_bounds(app_config):
    """
    Test direct solver for 180um, random plate angles,
    and verify azimuth and ellipticity ranges.
    """
    engine = PolarizationEngine(app_config)

    # Wavelength 180um
    wl = 180.0

    # Test 100 sets of angles for robustness
    for _ in range(100):
        # Random angles for plates
        angles = np.random.uniform(0, 180, size=len(app_config.thicknesses_um))

        # Direct task run
        # For mono mode, wl_start == wl_end
        result = engine.run_direct_task(
            angles_deg=angles,
            az_in=0.0,  # Default input polarization linear Horiz
            ell_in=0.0,
            wl_start=wl,
            wl_end=wl,
            opt_mode="mono",
        )

        # Extract results
        azimuths = result.spec_data["azimuth"]
        ellipticities = result.spec_data["ellipticity"]

        # Verify azimuth within physical limits [-90, 90] degrees
        assert np.all(azimuths >= -90.0), (
            f"Azimuth out of bounds (min: {np.min(azimuths)}) at angles {angles}"
        )
        assert np.all(azimuths <= 90.0), (
            f"Azimuth out of bounds (max: {np.max(azimuths)}) at angles {angles}"
        )

        # Verify ellipticity within physical limits [-1, 1]
        assert np.all(ellipticities >= -1.0), (
            f"Ellipticity out of bounds (min: {np.min(ellipticities)}) at angles {angles}"
        )
        assert np.all(ellipticities <= 1.0), (
            f"Ellipticity out of bounds (max: {np.max(ellipticities)}) at angles {angles}"
        )
