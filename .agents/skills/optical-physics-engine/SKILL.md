---
name: optical-physics-engine
description: Expert reference and guidelines for matrix optics, Jones & Mueller calculus, Stokes formalism, and scientific TDD testing in the polarization engine.
---

# Optical Physics Engine Skill

Use this skill when developing, refactoring, or testing mathematical optical algorithms in `core/polarization_engine/`.

## 1. Mathematical Formalisms & Invariants

### A. Jones Matrix Calculus (`jones.py`)
- Standard phase retarder with phase retardation $\delta$ and azimuth angle $\theta$:
  $$M(\delta, \theta) = \begin{pmatrix} \cos(\delta/2) + i\sin(\delta/2)\cos(2\theta) & i\sin(\delta/2)\sin(2\theta) \\ i\sin(\delta/2)\sin(2\theta) & \cos(\delta/2) - i\sin(\delta/2)\cos(2\theta) \end{pmatrix}$$
- Vectorization: All functions must support batched wavelength tensors $(N_{wl}, 2, 2)$ via NumPy broadcasting and matrix multiplication `@`.

### B. Stokes Vector Formalism (`stokes.py`)
- Normalized Stokes vector $S = [s_0, s_1, s_2, s_3]^T$:
  $$s_0 = |E_x|^2 + |E_y|^2, \quad s_1 = (|E_x|^2 - |E_y|^2)/s_0, \quad s_2 = 2\mathrm{Re}(E_x E_y^*)/s_0, \quad s_3 = 2\mathrm{Im}(E_x E_y^*)/s_0$$
- Physical convention: Right-circular polarization (RCP) has $s_3 = +1$.
- Safeguard: Zero beam intensity ($s_0 < 10^{-12}$) must return $[0, 0, 0, 0]$ without producing NaNs.

### C. Mueller Matrix Calculus (`mueller.py`)
- 4x4 real matrix mapping input Stokes vectors to output Stokes vectors: $S_{out} = M S_{in}$.
- Pure retarders satisfy Lorentz metric invariance: $M^T \eta M = \eta$ where $\eta = \operatorname{diag}(1, -1, -1, -1)$.
- Diattenuation formula: $D = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ with safe clipping to $[0.0, 1.0]$.

## 2. Test-Driven Development (TDD) Protocols
1. Always write `pytest` unit tests in `tests/unit/backend/` before implementing new formulas.
2. Test both scalar and array inputs for all matrix operations.
3. Test edge-case singularities ($0^\circ, 90^\circ, 180^\circ$ angles, zero intensity, half-wave plate ambiguities).
