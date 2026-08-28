from __future__ import annotations

import numpy as np

try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray

from .jones import get_system_matrix

# Basis transformation matrix T mapping field coherency rho = E (x) E* to Stokes S = [S0, S1, S2, S3]^T
T_MATRIX = np.array(
    [
        [1.0 + 0.0j, 0.0 + 0.0j, 0.0 + 0.0j, 1.0 + 0.0j],
        [1.0 + 0.0j, 0.0 + 0.0j, 0.0 + 0.0j, -1.0 + 0.0j],
        [0.0 + 0.0j, 1.0 + 0.0j, 1.0 + 0.0j, 0.0 + 0.0j],
        [0.0 + 0.0j, -1.0j, 1.0j, 0.0 + 0.0j],
    ],
    dtype=np.complex128,
)

# Exact inverse of T_MATRIX: T_inv = 0.5 * T^H
T_MATRIX_INV = 0.5 * np.array(
    [
        [1.0 + 0.0j, 1.0 + 0.0j, 0.0 + 0.0j, 0.0 + 0.0j],
        [0.0 + 0.0j, 0.0 + 0.0j, 1.0 + 0.0j, 1.0j],
        [0.0 + 0.0j, 0.0 + 0.0j, 1.0 + 0.0j, -1.0j],
        [1.0 + 0.0j, -1.0 + 0.0j, 0.0 + 0.0j, 0.0 + 0.0j],
    ],
    dtype=np.complex128,
)


def jones_to_mueller(jones_mat: NDArray) -> NDArray:
    """
    Converts a 2x2 complex Jones matrix (or batch array of Jones matrices)
    into a 4x4 real Mueller matrix (or batch array of Mueller matrices).

    Uses the exact analytical expansion corresponding to the Stokes basis
    transformation M = T @ (J (x) J*) @ T_inv.

    Parameters
    ----------
    jones_mat : NDArray
        Complex Jones matrix of shape (2, 2), (N, 2, 2), or (..., 2, 2).

    Returns
    -------
    NDArray
        Real Mueller matrix of shape (4, 4), (N, 4, 4), or (..., 4, 4).
    """
    j_arr = np.asarray(jones_mat, dtype=np.complex128)
    if j_arr.ndim < 2 or j_arr.shape[-2:] != (2, 2):
        raise ValueError(f"Expected Jones matrix with shape (..., 2, 2), got {jones_mat.shape}")

    is_single = j_arr.ndim == 2
    if is_single:
        j_arr = j_arr[np.newaxis, ...]


    a = j_arr[..., 0, 0]
    b = j_arr[..., 0, 1]
    c = j_arr[..., 1, 0]
    d = j_arr[..., 1, 1]

    abs_a2 = np.abs(a) ** 2
    abs_b2 = np.abs(b) ** 2
    abs_c2 = np.abs(c) ** 2
    abs_d2 = np.abs(d) ** 2

    ab_c = a * np.conj(b)
    cd_c = c * np.conj(d)
    ac_c = a * np.conj(c)
    bd_c = b * np.conj(d)
    ad_c = a * np.conj(d)
    bc_c = b * np.conj(c)

    out_shape = j_arr.shape[:-2] + (4, 4)
    m = np.zeros(out_shape, dtype=np.float64)

    # Row 0
    m[..., 0, 0] = 0.5 * (abs_a2 + abs_b2 + abs_c2 + abs_d2)
    m[..., 0, 1] = 0.5 * (abs_a2 - abs_b2 + abs_c2 - abs_d2)
    m[..., 0, 2] = np.real(ab_c + cd_c)
    m[..., 0, 3] = -np.imag(ab_c + cd_c)

    # Row 1
    m[..., 1, 0] = 0.5 * (abs_a2 + abs_b2 - abs_c2 - abs_d2)
    m[..., 1, 1] = 0.5 * (abs_a2 - abs_b2 - abs_c2 + abs_d2)
    m[..., 1, 2] = np.real(ab_c - cd_c)
    m[..., 1, 3] = -np.imag(ab_c - cd_c)

    # Row 2
    m[..., 2, 0] = np.real(ac_c + bd_c)
    m[..., 2, 1] = np.real(ac_c - bd_c)
    m[..., 2, 2] = np.real(ad_c + bc_c)
    m[..., 2, 3] = -np.imag(ad_c - bc_c)

    # Row 3
    m[..., 3, 0] = np.imag(ac_c + bd_c)
    m[..., 3, 1] = np.imag(ac_c - bd_c)
    m[..., 3, 2] = np.imag(ad_c + bc_c)
    m[..., 3, 3] = np.real(ad_c - bc_c)

    return m[0] if is_single else m


def get_mueller_retarder(
    retardation_rad: NDArray | float, azimuth_rad: NDArray | float
) -> NDArray:
    """
    Constructs a 4x4 Mueller matrix (or array of Mueller matrices) for a general phase retarder.

    Parameters
    ----------
    retardation_rad : NDArray | float
        Phase retardation in radians (scalar or array of shape (N,)).
    azimuth_rad : NDArray | float
        Fast axis azimuth angle in radians (scalar or array of shape (N,)).

    Returns
    -------
    NDArray
        Mueller matrix of shape (4, 4) or (N, 4, 4).
    """
    ret_arr = np.atleast_1d(retardation_rad)
    az_arr = np.atleast_1d(azimuth_rad)
    n = max(ret_arr.size, az_arr.size)
    if ret_arr.size != n:
        ret_arr = np.full(n, ret_arr[0])
    if az_arr.size != n:
        az_arr = np.full(n, az_arr[0])

    cos_delta = np.cos(ret_arr)
    sin_delta = np.sin(ret_arr)
    cos_2t = np.cos(2.0 * az_arr)
    sin_2t = np.sin(2.0 * az_arr)

    cos2_2t = cos_2t**2
    sin2_2t = sin_2t**2
    c2t_s2t = cos_2t * sin_2t

    m = np.zeros((n, 4, 4), dtype=np.float64)
    m[:, 0, 0] = 1.0

    m[:, 1, 1] = cos2_2t + sin2_2t * cos_delta
    m[:, 1, 2] = (1.0 - cos_delta) * c2t_s2t
    m[:, 1, 3] = sin_2t * sin_delta

    m[:, 2, 1] = (1.0 - cos_delta) * c2t_s2t
    m[:, 2, 2] = sin2_2t + cos2_2t * cos_delta
    m[:, 2, 3] = -cos_2t * sin_delta

    m[:, 3, 1] = -sin_2t * sin_delta
    m[:, 3, 2] = cos_2t * sin_delta
    m[:, 3, 3] = cos_delta

    return m[0] if np.isscalar(retardation_rad) and np.isscalar(azimuth_rad) else m


def get_mueller_polarizer(
    azimuth_rad: NDArray | float, tp: float = 1.0, ts: float = 0.0
) -> NDArray:
    """
    Constructs a 4x4 Mueller matrix (or array of Mueller matrices) for a linear polarizer
    with principal intensity transmittances tp and ts and transmission axis azimuth theta.

    Parameters
    ----------
    azimuth_rad : NDArray | float
        Transmission axis azimuth angle in radians (scalar or array of shape (N,)).
    tp : float, optional
        Principal intensity transmittance along transmission axis. Default is 1.0.
    ts : float, optional
        Principal intensity transmittance along orthogonal extinction axis. Default is 0.0.

    Returns
    -------
    NDArray
        Mueller matrix of shape (4, 4) or (N, 4, 4).
    """
    az_arr = np.atleast_1d(azimuth_rad)
    n = az_arr.size

    q = 0.5 * (tp + ts)
    r = 0.5 * (tp - ts)
    p = np.sqrt(max(0.0, tp * ts))

    cos_2t = np.cos(2.0 * az_arr)
    sin_2t = np.sin(2.0 * az_arr)
    cos2_2t = cos_2t**2
    sin2_2t = sin_2t**2
    c2t_s2t = cos_2t * sin_2t

    m = np.zeros((n, 4, 4), dtype=np.float64)
    m[:, 0, 0] = q
    m[:, 0, 1] = r * cos_2t
    m[:, 0, 2] = r * sin_2t
    m[:, 0, 3] = 0.0

    m[:, 1, 0] = r * cos_2t
    m[:, 1, 1] = q * cos2_2t + p * sin2_2t
    m[:, 1, 2] = (q - p) * c2t_s2t
    m[:, 1, 3] = 0.0

    m[:, 2, 0] = r * sin_2t
    m[:, 2, 1] = (q - p) * c2t_s2t
    m[:, 2, 2] = q * sin2_2t + p * cos2_2t
    m[:, 2, 3] = 0.0

    m[:, 3, 0] = 0.0
    m[:, 3, 1] = 0.0
    m[:, 3, 2] = 0.0
    m[:, 3, 3] = p

    return m[0] if np.isscalar(azimuth_rad) else m


def get_mueller_rotator(rotation_rad: NDArray | float) -> NDArray:
    """
    Constructs a 4x4 Mueller coordinate rotator matrix (or array of matrices).

    Parameters
    ----------
    rotation_rad : NDArray | float
        Rotation angle in radians (scalar or array of shape (N,)).

    Returns
    -------
    NDArray
        Mueller rotator matrix of shape (4, 4) or (N, 4, 4).
    """
    rot_arr = np.atleast_1d(rotation_rad)
    n = rot_arr.size

    cos_2t = np.cos(2.0 * rot_arr)
    sin_2t = np.sin(2.0 * rot_arr)

    m = np.zeros((n, 4, 4), dtype=np.float64)
    m[:, 0, 0] = 1.0
    m[:, 1, 1] = cos_2t
    m[:, 1, 2] = sin_2t
    m[:, 2, 1] = -sin_2t
    m[:, 2, 2] = cos_2t
    m[:, 3, 3] = 1.0

    return m[0] if np.isscalar(rotation_rad) else m


def get_mueller_system_matrix(
    thicknesses: NDArray,
    angles_rad: NDArray,
    wavelengths_um: NDArray | float,
    dn_precalc: NDArray | float | None = None,
) -> NDArray:
    """
    Computes the 4x4 Mueller system matrix for a multi-layer waveplate stack across wavelengths.

    Parameters
    ----------
    thicknesses : NDArray
        Array of plate thicknesses in micrometers.
    angles_rad : NDArray
        Array of plate fast-axis azimuth angles in radians.
    wavelengths_um : NDArray | float
        Wavelength in micrometers (scalar or array of shape (N_wl,)).
    dn_precalc : NDArray | float | None, optional
        Precalculated birefringence array.

    Returns
    -------
    NDArray
        Mueller system matrix of shape (4, 4) or (N_wl, 4, 4).
    """
    j_sys = get_system_matrix(
        thicknesses=thicknesses,
        angles_rad=angles_rad,
        wavelengths_um=wavelengths_um,
        dn_precalc=dn_precalc,
    )
    return jones_to_mueller(j_sys)


def calculate_diattenuation(mueller_mat: NDArray) -> NDArray | float:
    """
    Calculates the diattenuation D from the first row of a Mueller matrix:
    D = sqrt(M_01^2 + M_02^2 + M_03^2) / M_00.

    Safeguarded against division by zero (for M_00 <= 1e-12) and clipped to [0.0, 1.0].

    Parameters
    ----------
    mueller_mat : NDArray
        Mueller matrix of shape (4, 4), (N, 4, 4), or (..., 4, 4).

    Returns
    -------
    NDArray | float
        Diattenuation value in [0.0, 1.0] (scalar float or array matching batch shape).
    """
    m = np.asarray(mueller_mat, dtype=np.float64)
    is_single = m.ndim == 2
    m_stack = m[np.newaxis, ...] if is_single else m

    if m_stack.shape[-2:] != (4, 4):
        raise ValueError(f"Expected Mueller matrix with shape (..., 4, 4), got {mueller_mat.shape}")

    m00 = m_stack[..., 0, 0]
    m01 = m_stack[..., 0, 1]
    m02 = m_stack[..., 0, 2]
    m03 = m_stack[..., 0, 3]

    num = np.sqrt(m01**2 + m02**2 + m03**2)
    denom = np.where(m00 > 1e-12, m00, 1.0)
    d = np.where(m00 > 1e-12, num / denom, 0.0)
    d_clipped = np.clip(d, 0.0, 1.0)

    return float(d_clipped[0]) if is_single else d_clipped


def stokes_transform(mueller_mat: NDArray, stokes_vec: NDArray) -> NDArray:
    """
    Transforms a 4-component Stokes vector (or array of Stokes vectors)
    through a Mueller matrix (or array of Mueller matrices): S_out = M @ S_in.

    Parameters
    ----------
    mueller_mat : NDArray
        Mueller matrix of shape (4, 4), (N, 4, 4), or (..., 4, 4).
    stokes_vec : NDArray
        Stokes vector of shape (4,), (N, 4), or (..., 4).

    Returns
    -------
    NDArray
        Transformed Stokes vector of matching shape.
    """
    m = np.asarray(mueller_mat, dtype=np.float64)
    s = np.asarray(stokes_vec, dtype=np.float64)

    if s.shape[-1] != 4 or m.shape[-2:] != (4, 4):
        raise ValueError(
            f"Expected Stokes vector with last dim 4 and Mueller matrix with last dims (4, 4), "
            f"got stokes shape {s.shape} and mueller shape {m.shape}"
        )

    if m.ndim == 2 and s.ndim == 1:
        return m @ s
    elif m.ndim == 3 and s.ndim == 1:
        return np.einsum("nij,j->ni", m, s)
    elif m.ndim == 3 and s.ndim == 2:
        return np.einsum("nij,nj->ni", m, s)
    else:
        return np.squeeze(np.matmul(m, s[..., np.newaxis]), axis=-1)
