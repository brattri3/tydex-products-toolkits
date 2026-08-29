# Project Plan — Mueller Matrix & Physics Metrics

## Objectives
1. Survey the polarization engine codebase (`core/polarization_engine/`, `core/api/`, `tests/`) to understand current Jones matrix calculations, analysis metrics, and FastAPI response schemas.
2. Implement 4x4 Mueller matrix math:
   - Construct Mueller matrices for phase plates (retarders, polarizers, etc.)
   - Convert 2x2 Jones matrices to 4x4 Mueller matrices with NumPy vectorization support.
3. Implement new physical metrics in `core/polarization_engine/analysis/metrics.py`:
   - Condition Number ($\kappa$) of the system's Jones matrix (ratio of largest to smallest singular value).
   - Diattenuation calculated from the first row of the Mueller matrix.
   - Integrate into `calculate_full_metrics`.
4. Update FastAPI Pydantic response models in `core/api/models.py` with `condition_number` and `diattenuation`.
5. Implement unit tests and integration tests verifying mathematical correctness and schema serialization.
6. Conduct rigorous gates (Worker -> Reviewers -> Challengers -> Forensic Auditor).
