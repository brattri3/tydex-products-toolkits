---
trigger:
  paths:
    - "core/polarization_engine/**"
    - "core/api/**"
    - "tests/unit/backend/**"
---

# Physics Engine & Backend Rules

1. **Zero UI Dependencies**:
   - `core/polarization_engine/` must remain a pure scientific calculation library. No web/UI dependencies.
   - All optical math (Jones, Mueller, Stokes, Attenuator, FTIR) must be vectorized using NumPy where arrays are involved.

2. **Test-Driven Calculations (TDD)**:
   - Any new formula, optical component, or metric must be accompanied by unit tests in `tests/unit/backend/`.
   - Maintain $\ge 80\%$ test coverage on backend logic.

3. **API Contract & DTO Safety**:
   - Serialization to JSON must use Pydantic models in `core/api/models.py`.
   - Route handlers in `core/api/routers/` must be decoupled from calculation algorithms.

4. **Code Quality**:
   - Code must pass `uv run ruff check` and `uv run ruff format` with 0 errors.
