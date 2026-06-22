# Polarization Analysis Platform - Changelog

## [1.1.2] - 2026-06-19
### Fixed
- **[Frontend Expert]**: Mapped the units and angles for Plate Orientations allowing unit switching between `deg` and `rad` seamlessly.
- **[Frontend Expert]**: Added data payload unit pre-processing (degToRad, radToDeg) to prevent sending invalid angular measurements to the backend.
- **[Frontend Expert]**: Refactored `AppInput` and `AppDualInput` to render toggle sliders in document flow without width restrictions (`w-full`), pushing elements down instead of overlapping them absolute.
- **[Frontend Expert]**: Expanded "Toggle Slider" to conditionally appear on all fields possessing `min`/`max` boundaries.
- **[Frontend Expert]**: Added dual-slider support in `AppDualInput` allowing independent adjustments of Value and Tolerance inline.
- **[Frontend Expert]**: Fixed an infinite loop in auto-recalculate mode by wrapping `handleRecalculate` with `useCallback` to prevent unnecessary network requests on static inputs.
- **[DevOps Specialist]**: Enabled full-stack local debugging. Removed hardcoded sandbox mocking for `localhost` in `src/lib/api.ts` to allow real backend communication.
- **[DevOps Specialist]**: Fixed 404 errors during local development by adding `rewrite` rules to Vite proxy to match the backend's `/v1` API prefix.
- **[DevOps Specialist]**: Restored missing `package.json` and `vite.config.ts` with correct backend proxy settings (port 8005).
- **[Senior Architect]**: Unified industrial layout density after restoring the build configuration.

## [1.1.1] - 2026-06-19
### Changed
- **[DevOps Specialist]**: Updated and stabilized the core build stack. Migrated to `vite@5.4.11` and `eslint@8.57.1` to resolve security vulnerabilities (including fixes for high/critical issues) without breaking the React 18 stack.
- **[DevOps Specialist]**: Hardened dependency versions and verified environment stability via automated linting.

## [1.1.0] - 2026-06-19
### Added
- **[Frontend Expert]**: Implemented `AppDualInput` component for multi-parameter visualization (Value ± Tolerance).
- **[Frontend Expert]**: Unified industrial arrow controls across all input components.

### Changed
- **[Frontend Expert]**: Resolved Recharts sizing warnings across all workbench modes (Main, Constructor, Attenuator). Applied stable relative wrappers with explicit `min-height`, `min-width`, and increased debounce to prevent 0x0 measurement errors during viewport transitions.
- **[Frontend Expert]**: Refined `InputPanel` layout for stable "Molecular UI" centering and density across all viewports.
- **[Frontend Expert]**: Refactored `AppInput` to support unit-specific precision, steps, and localized labels.
- **[Frontend Expert]**: Moved control arrows to unified positions (left for primary values, right for tolerance before dimension picker).
- **[Frontend Expert]**: Added full keyboard (Arrows, Enter, Ctrl modifier) and Mouse Wheel support for all interactive inputs.

## [1.0.4] - 2026-06-12
### Added
- New 3D visualization core
- Support for multiple coating layers
- Real-time logging system

### Fixed
- Fixed crash when wavelength was set to zero
- Improved performance on low-end GPUs

## [1.0.3] - 2026-06-05
### Added
- Initial alpha release
- Basic Fresnel equations solver
