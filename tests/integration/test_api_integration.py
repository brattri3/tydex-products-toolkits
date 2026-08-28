import pytest
from api.main import app
from api.models import CalculationResult
from fastapi.testclient import TestClient


@pytest.fixture
def client():
    return TestClient(app)


def test_health_check(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": "1.0.0"}


def test_calculate_direct(client):
    """Тест прямой задачи: передаем углы, получаем расчет."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 170.0,
        "az_in": 0.0,
        "ell_in": 0.0,
        "current_angles": [15, 15, 15],
        "mode": "achromatic",
        "priority": "accuracy",
        "with_bootstrap": False,
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 200
    data = response.json()

    # Pydantic schema validation
    calc_res = CalculationResult.model_validate(data)
    assert calc_res.solver_message == "Success"

    assert "angles" in data
    assert len(data["angles"]) == 3
    assert "plots" in data
    assert "wavelengths" in data["plots"]
    assert "poincare_path" in data["plots"]
    assert "transmission" in data["plots"]
    assert "condition_number" in data["plots"]
    assert "diattenuation" in data["plots"]
    assert len(data["plots"]["transmission"]) == len(data["plots"]["wavelengths"])
    assert len(data["plots"]["condition_number"]) == len(data["plots"]["wavelengths"])
    assert len(data["plots"]["diattenuation"]) == len(data["plots"]["wavelengths"])
    assert len(data["plots"]["poincare_path"]) > 0
    assert "az" in data["plots"]["poincare_path"][0]

    assert "metrics" in data
    assert "rms_ell" in data["metrics"]
    assert "condition_number" in data["metrics"]
    assert "diattenuation" in data["metrics"]
    assert data["metrics"]["condition_number"] == pytest.approx(1.0, abs=1e-5)
    assert data["metrics"]["diattenuation"] == pytest.approx(0.0, abs=1e-5)
    assert data["solver_message"] == "Success"


def test_calculate_inverse(client):
    """Тест обратной задачи: поиск углов."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 165.0,
        "az_in": 0.0,
        "ell_in": 0.0,
        "target_az": 0.0,
        "target_ell": 1.0,  # Круговая
        "mode": "mono",
        "priority": "accuracy",
        "with_bootstrap": False,
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 200
    data = response.json()

    # Pydantic schema validation
    calc_res = CalculationResult.model_validate(data)
    assert calc_res.solver_message == "Success"

    assert len(data["angles"]) == 3
    # Проверяем, что эллиптичность близка к 1 в метриках (или хотя бы рассчитана)
    assert "rms_ell" in data["metrics"]
    assert "condition_number" in data["metrics"]
    assert "diattenuation" in data["metrics"]
    assert data["metrics"]["condition_number"] == pytest.approx(1.0, abs=1e-5)
    assert data["metrics"]["diattenuation"] == pytest.approx(0.0, abs=1e-5)


def test_calculate_direct_invalid_angles(client):
    """Test API rejects mismatched angles."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 170.0,
        "az_in": 0.0,
        "ell_in": 0.0,
        "current_angles": [15, 15],  # Config has 3 by default
        "mode": "achromatic",
        "priority": "accuracy",
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 400


def test_reachability(client):
    """Тест облака достижимости."""
    payload = {"az_in": 0.0, "ell_in": 0.0, "wavelength": 162.5, "n_samples": 100}
    response = client.post("/api/v1/reachability", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert "points" in data
    assert len(data["points"]) > 0
    assert len(data["points"][0]) == 3  # x, y, z
