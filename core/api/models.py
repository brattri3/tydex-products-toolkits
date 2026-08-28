from typing import Dict, List, Literal, Optional

from polarization_engine.materials import WL_MAX, WL_MIN
from pydantic import BaseModel, Field, model_validator


class PolarizationPoint(BaseModel):
    """
    Модель точки состояния поляризации.

    Attributes
    ----------
    azimuth : float
        Азимут в градусах.
    ellipticity : float
        Эллиптичность (от -1 до 1).
    """

    azimuth: float = Field(..., description="Азимут в градусах")
    ellipticity: float = Field(..., description="Эллиптичность (-1 до 1)")


class CalculationRequest(BaseModel):
    """
    Модель запроса на расчет оптической конфигурации (прямая и обратная задача).
    """

    wl_start: float = Field(default=160.0, ge=WL_MIN, le=WL_MAX)
    wl_end: float = Field(default=200.0, ge=WL_MIN, le=WL_MAX)
    az_in: float = Field(default=0.0, ge=0.0, le=180.0)
    ell_in: float = Field(default=0.0, ge=-1.0, le=1.0)
    target_az: Optional[float] = Field(default=0.0)
    target_ell: Optional[float] = Field(default=0.0)
    target_az_dev: Optional[float] = Field(
        default=None, description="Допустимое отклонение азимута ±deg"
    )
    target_ell_dev: Optional[float] = Field(
        default=None, description="Допустимое отклонение эллиптичности ±"
    )
    mode: Literal["achromatic", "mono"] = Field(default="achromatic")
    priority: Literal["auto", "stability", "accuracy", "transmission", "custom"] = Field(
        default="auto"
    )
    current_angles: Optional[List[float]] = None
    with_bootstrap: bool = Field(default=False)
    bootstrap_iters: Optional[int] = Field(
        default=None, description="Number of Monte Carlo iterations"
    )
    angle_error: Optional[float] = Field(
        default=None, description="Angle error margin for Bootstrap"
    )
    sparse_pts: Optional[int] = Field(
        default=None, description="Number of sparse points for Bootstrap"
    )
    weights: Optional[Dict[str, float]] = Field(default=None)
    plot_wl_start: Optional[float] = Field(default=None, ge=WL_MIN, le=WL_MAX)
    plot_wl_end: Optional[float] = Field(default=None, ge=WL_MIN, le=WL_MAX)
    plot_wl_points: Optional[int] = Field(default=None, ge=10, le=2000)
    thicknesses: Optional[List[float]] = Field(
        default=None, description="Array of plate thicknesses in um"
    )

    @model_validator(mode="after")
    def validate_wl_range(self):
        if self.wl_end < self.wl_start:
            raise ValueError("wl_end must be >= wl_start")
        if self.plot_wl_start is not None and self.plot_wl_end is not None:
            if self.plot_wl_end < self.plot_wl_start:
                raise ValueError("plot_wl_end must be >= plot_wl_start")
        return self


class TdsRequest(BaseModel):
    time_ps: List[float]
    e45_amplitude: List[float]
    e315_amplitude: List[float]
    window_size: Optional[int] = None


class FtirRequest(BaseModel):
    frequency_cm1: List[float]
    i_0: List[float]
    i_45: List[float]
    i_90: List[float]
    i_135: List[float]


class TdsResponse(BaseModel):
    frequency_thz: List[float]
    # Arrays matching frequency
    S0: List[float]
    S1: List[float]
    S2: List[float]
    S3: List[float]
    azimuth_deg: List[float]
    ellipticity_deg: List[float]
    transmission: Optional[List[float]] = None


class PathPoint(BaseModel):
    az: float
    ell: float
    type: Optional[str] = None


class SpectralData(BaseModel):
    wavelengths: List[float]
    azimuth: List[float]
    ellipticity: List[float]
    retardation: Optional[List[float]] = None
    eoa: Optional[List[float]] = None
    purity: Optional[List[float]] = None
    transmission: Optional[List[float]] = None
    poincare_path: Optional[List[PathPoint]] = None
    condition_number: Optional[List[float]] = None
    diattenuation: Optional[List[float]] = None



class CalculationResult(BaseModel):
    angles: List[float]
    metrics: Dict[str, float]
    plots: SpectralData
    uncertainty: Optional[Dict] = None
    solver_message: str = "Success"
    solver_metadata: Optional[Dict] = None


class AttenuatorCalibrateRequest(BaseModel):
    freq_target: float = Field(default=1.0)
    freq_bandwidth: float = Field(default=0.2)
    serial: Optional[str] = None
    noise_method: str = Field(default="dark")


class AttenuatorCalibrateResponse(BaseModel):
    angles: List[float]
    transmissions: List[float]
    tp: float
    ts: float
    alpha0: float
    dynamic_range: Optional[float] = None
    freqs: List[float]
    spectra: Dict[str, List[float]]
    dr_spectrum: List[float]


class AttenuatorApplyRequest(BaseModel):
    tp: float
    ts: float
    S_in: List[float] = Field(..., min_length=4, max_length=4)
    target_metric_mode: str = Field(default="transmission")  # transmission or attenuation
    target_metric_value: float = Field(default=50.0)
    reference_mode: str = Field(default="input")  # input or parallel
    detector_type: str = Field(default="sensitive")  # sensitive or insensitive
    target_azimuth: float = Field(default=0.0)
    freq_THz: Optional[float] = Field(default=1.0)
    use_case_scenario: Optional[str] = Field(default=None)
    angle_offset: Optional[float] = Field(default=0.0)


class AttenuatorApplyResponse(BaseModel):
    alpha1: float
    alpha2: float
    S_out: List[float]
    actual_intensity: float
    goal_intensity: float
    reference_intensity: Optional[float] = None
    actual_db_relative: Optional[float] = None


class AttenuatorDirectRequest(BaseModel):
    tp: float
    ts: float
    S_in: List[float] = Field(..., min_length=4, max_length=4)
    alpha1: float
    alpha2: float
    detector_type: str = Field(default="sensitive")
    target_azimuth: float = Field(default=0.0)
    freq_THz: Optional[float] = Field(default=1.0)
    use_case_scenario: Optional[str] = Field(default=None)
    angle_offset: Optional[float] = Field(default=0.0)


class ReachabilityRequest(BaseModel):
    az_in: float = Field(default=0.0)
    ell_in: float = Field(default=0.0)
    wavelength: float = Field(default=180.0)
    n_samples: int = Field(default=2000, le=5000)


class ReachabilityResponse(BaseModel):
    points: List[List[float]]  # [[x, y, z], ...]
