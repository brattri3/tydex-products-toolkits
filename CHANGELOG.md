# Polarization Analysis Platform - Changelog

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
