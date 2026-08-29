import os

import numpy as np
import pytest
from api.main import app
from fastapi.testclient import TestClient
from polarization_engine.analysis.attenuator import MuellerAttenuatorModel, THzAttenuatorCalibrator

client = TestClient(app)


def test_mueller_polarizer_matrix():
    model = MuellerAttenuatorModel(Tp=1.0, Ts=0.0)
    ideal_polarizer = model._polarizer_matrix()

    expected = np.array([[0.5, 0.5, 0, 0], [0.5, 0.5, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])

    np.testing.assert_allclose(ideal_polarizer, expected, atol=1e-7)


def test_mueller_forward_parallel():
    model = MuellerAttenuatorModel(Tp=1.0, Ts=0.0)
    S_in = np.array([1, 1, 0, 0])  # Horizontal perfectly polarized light

    # Pass through two horizontal polarizers (0 deg)
    S_out = model.forward(S_in, alpha1=0.0, alpha2=0.0)

    # 0.5 transmittance for ideal unpolarized light, but it's horizontaly polarized
    # M1 = H-polarizer: output is [1, 1, 0, 0]
    # M2 = H-polarizer: output is [1, 1, 0, 0]
    np.testing.assert_allclose(S_out, [1.0, 1.0, 0.0, 0.0], atol=1e-7)

    # Pass through crossed polarizers: 0 and 90
    S_out_crossed = model.forward(S_in, alpha1=0.0, alpha2=90.0)
    np.testing.assert_allclose(S_out_crossed, [0.0, 0.0, 0.0, 0.0], atol=1e-7)


def test_mueller_forward_advanced():
    model = MuellerAttenuatorModel(Tp=1.0, Ts=0.0)
    S_in = np.array([1, 1, 0, 0])

    # With sensitive detector, target_azimuth = 90
    # But output is 0 if alpha2 is 0. Output is vertical if alpha2=90.
    S_out = model.forward_advanced(
        S_in, alpha1=0.0, alpha2=0.0, detector_type="sensitive", target_azimuth=90.0
    )
    np.testing.assert_allclose(S_out[0], 0.0, atol=1e-7)


def test_mueller_inverse_advanced():
    model = MuellerAttenuatorModel(Tp=1.0, Ts=0.0)
    S_in = np.array([1, 1, 0, 0])

    # We want 50% transmission relative to input, detector insensitive, target az = 0
    alpha1, alpha2, goal_intensity, I_base = model.inverse_advanced(
        S_in,
        target_metric_mode="transmission",
        target_metric_value=50.0,
        reference_mode="input",
        detector_type="insensitive",
        target_azimuth=0.0,
    )

    assert np.isclose(goal_intensity, 0.5)
    assert np.isclose(I_base, 1.0)
    assert np.isclose(alpha2, 0.0)
    # Cos^4(alpha1) for intensity: M1 gives 1*cos^2(alpha1), M2 gives cos^2(alpha1)*cos^2(alpha1-alpha2)
    # Actually, from H polarization (S=[1,1,0,0]) through M1(a) -> I1 = cos^2(a).
    # Through M2(0) -> I2 = I1 * cos^2(-a) = cos^4(a).
    # target I_out = 0.5 -> cos^4(a) = 0.5 -> cos(a) = (0.5)^0.25 -> a = ~32.76 deg
    # Let's just check the resulting intensity:
    S_out = model.forward_advanced(
        S_in, alpha1, alpha2, detector_type="insensitive", target_azimuth=0.0
    )
    assert np.isclose(S_out[0], 0.5, atol=1e-3)


def test_mueller_inverse_advanced_relative():
    # Blanco model with standard parameters to check physical inserted losses
    model = MuellerAttenuatorModel(freq_THz=1.0, angle_offset=-0.45)
    S_in = np.array([1.0, 1.0, 0.0, 0.0])

    alpha1, alpha2, goal_intensity, I_base = model.inverse_advanced(
        S_in,
        target_metric_mode="transmission",
        target_metric_value=50.0,
        reference_mode="zero_angle",
        detector_type="sensitive",
        target_azimuth=0.0,
    )
    # For zero_angle, I_base = I(alpha1=0) ≈ 0.8845
    # goal_intensity = 0.5 * I_base ≈ 0.4422
    assert np.isclose(I_base, 0.8845, atol=1e-3)
    assert np.isclose(goal_intensity, 0.4422, atol=1e-3)
    assert np.isclose(alpha2, 0.0)

    # Check that alpha1 is around 32.81 degrees
    assert np.isclose(np.abs(alpha1), 32.81, atol=0.1)


def test_mueller_unpolarized():
    model = MuellerAttenuatorModel(Tp=1.0, Ts=0.0)
    S_in = np.array([1.0, 0.0, 0.0, 0.0])  # Unpolarized

    # After first polarizer (alpha=0), it becomes horizontally polarized and intensity drops by half
    S_out_1 = model.rotated_polarizer(0.0) @ S_in
    np.testing.assert_allclose(S_out_1, [0.5, 0.5, 0.0, 0.0], atol=1e-7)

    # Full forward with alpha1=0, alpha2=90 should be zero
    S_out_2 = model.forward(S_in, 0.0, 90.0)
    np.testing.assert_allclose(S_out_2, [0.0, 0.0, 0.0, 0.0], atol=1e-7)


def test_api_apply_negative_params():
    req = {
        "tp": 1.5,  # Invalid transmission > 1
        "ts": -0.5,  # Invalid leakage < 0
        "S_in": [1.0],  # Invalid stokes vector length
        "target_metric_mode": "attenuation",
        "target_metric_value": 3.0,
        "reference_mode": "input",
        "detector_type": "insensitive",
        "target_azimuth": 45.0,
    }
    response = client.post("/api/v1/attenuator/apply", json=req)
    assert response.status_code == 422  # Pydantic validation error


def test_calibrator_with_demo_data():
    demo_folder = os.path.join(
        os.path.dirname(__file__), "..", "..", "..", "data", "calibrations", "demo"
    )
    if not os.path.exists(demo_folder):
        pytest.skip(f"Demo directory {demo_folder} not found.")

    calib = THzAttenuatorCalibrator(demo_folder)
    calib.parse_and_process()

    # Extract curve at 1.0 THz, bandwidth 0.2
    angles, trans, dr_db = calib.extract_calibration_curve(
        freq_target=1.0, freq_bandwidth=0.2, noise_method="dark"
    )
    assert len(angles) > 0
    assert len(trans) == len(angles)

    Tp, Ts, alpha0 = calib.fit_physical_parameters(angles, trans)
    assert 0 <= Tp <= 1.0
    assert 0 <= Ts <= 1.0
    assert Ts <= Tp


def test_api_calibrate():
    req = {"freq_target": 1.0, "freq_bandwidth": 0.2, "noise_method": "dark"}
    response = client.post("/api/v1/attenuator/calibrate", json=req)
    assert response.status_code == 200
    data = response.json()
    assert "tp" in data
    assert "ts" in data
    assert "alpha0" in data
    assert "dynamic_range" in data
    assert "spectra" in data
    assert "dr_spectrum" in data
    assert "angles" in data
    assert "transmissions" in data


def test_api_apply():
    req = {
        "tp": 0.95,
        "ts": 0.05,
        "S_in": [1.0, 1.0, 0.0, 0.0],
        "target_metric_mode": "attenuation",
        "target_metric_value": 3.0,
        "reference_mode": "input",
        "detector_type": "insensitive",
        "target_azimuth": 45.0,
    }
    response = client.post("/api/v1/attenuator/apply", json=req)
    assert response.status_code == 200
    data = response.json()
    assert "alpha1" in data
    assert "alpha2" in data
    assert "S_out" in data
    assert "actual_intensity" in data
    assert "goal_intensity" in data
    assert data["alpha2"] == 45.0


def test_api_direct():
    req = {
        "tp": 0.95,
        "ts": 0.05,
        "S_in": [1.0, 1.0, 0.0, 0.0],
        "alpha1": 10.0,
        "alpha2": 20.0,
        "detector_type": "sensitive",
        "target_azimuth": 0.0,
    }
    response = client.post("/api/v1/attenuator/direct", json=req)
    assert response.status_code == 200
    data = response.json()
    assert data["alpha1"] == 10.0
    assert data["alpha2"] == 20.0
    assert "S_out" in data
    assert "actual_intensity" in data
