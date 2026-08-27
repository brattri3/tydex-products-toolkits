# Polarization Analysis Platform - Changelog

## [Unreleased] - 2026-08-20
### Added
- **[Physics Engine Expert]**: Добавлены учебное пособие по ахроматическим пластинам и двуязычные пояснительные записки для заказчика (LaTeX-файлы в папке `docs/`).

## [Unreleased] - 2026-07-12
### Added
- **[Physics Engine Expert]**: Из генератора демонстрационных спектров (mockup) полностью удалена генерация псевдослучайных шумовых всплесков для обеспечения идеально гладких зависимостей передаточной функции.
- **[Frontend Expert]**: Добавлена полная локализация для интерфейса Attenuator Studio v2 на русском и английском языках (заголовки калибровочного статуса, спектрального пропускания, углов, дополнительных настроек и сценариев использования).
- **[Frontend Expert]**: Исправлены тесты Vitest: исправлен `useTouchDevice` для работы в jsdom без window.matchMedia, исправлен импорт `@testing-library/jest-dom`, и доработан поиск текстовых полей ввода.
- **[Frontend Expert]**: Полностью переработан интерфейс дашборда во вкладке «Анализ» для режима v2. Добавлен спектральный график передаточной функции аттенюатора по частоте с интерактивным выделением полосы интегрирования.
- **[Frontend Expert]**: Добавлено перекрестие рабочей точки (азимут WGP1 и соответствующее значение пропускания) на графике закона Малюса.
- **[Frontend Expert]**: Модернизирована панель управления `AttenuatorInputPanel.tsx` для режима v2: интегрировано двунаправленное связывание расчетных параметров и ручных углов, выбор конфигурации ФПА и слайдеры спектральной полосы.
- **[Senior Architect]**: Реализовано переключение версий интерфейса v1/v2 и сценариев применения в секции Advanced Setup.

## [Unreleased-Previous] - 2026-07-11
### Added
- **[Frontend Expert]**: Разработан интерактивный UI-компонент `AttenuatorDirectTaskPanel` со слайдерами, инпутами и мгновенным расчетом пропускания/ослабления, DoP, а также геометрических параметров эллипса.
- **[Frontend Expert]**: Создана интерактивная SVG-визуализация оптической схемы аттенюатора с физически вращающимися дисками ротаторов и динамическими эллипсами поляризации в реальном времени.
- **[Senior Architect]**: Интегрирована вкладка "Direct Task" (Прямая задача) в `Attenuator.tsx` для десктопной и мобильной версий, настроена сквозная синхронизация углов $\alpha_1, \alpha_2$ с панелью параметров.
- **[Physics Engine Expert]**: Реализован расчет вектора Стокса и геометрических параметров эллипса (азимут, эллиптичность,DoP) на промежуточных и выходной стадиях прохождения пучка на клиенте.
- **[QA Tester]**: Добавлены переводы для элементов прямой задачи в локали `ru.json` и `en.json`.
- **[DevOps Specialist]**: Инициализирован проект: установлены Node.js зависимости (`npm install`), настроено виртуальное окружение Python 3.14 (`venv`) с установкой пакетов из `pyproject.toml` в режиме `[dev]`.
- **[DevOps Specialist]**: Интегрирован семантический инструмент `CodeGraph` (`@colbymchenry/codegraph`), добавлены скрипты `codegraph:init` и `codegraph:sync` в `package.json`, инициализирована локальная база данных проекта (`npx codegraph init`).
### Removed
- **[DevOps Specialist]**: Удален неиспользуемый избыточный npm-пакет `pdf-parse` из `devDependencies` (`package.json`).

## [1.2.2] - 2026-06-23
### Changed
- **[Frontend Expert]**: Исправлен критический математический баг приоритета операторов в `Attenuator.tsx`. Относительная интенсивность излучения теперь корректно умножается на 100 перед округлением для точного вывода в процентах (`(applyResult?.actual_intensity ?? 0) * 100`).
- **[Frontend Expert] [UX Designer]**: Полностью переработана навигационная система прибора в мобильной версии. Роли вложенных вкладок внутри «Анализа» и верхних табов слиты в плоскую структуру из 3-х четких высокоуровневых мобильных вкладок: «Инпут», «Анализ» и «Паспорт изделия».
- **[Frontend Expert]**: Полностью удалены анимации резинового («резиноподобного») появления у вкладок во избежание деформации контента при переключении.
- **[Frontend Expert] [UX Designer]**: Удалена справочная Таблица 2 со всеми отсылками к иным моделям и классам приборов серии Tydex. Паспортные спецификации теперь строго локализованы под конкретный физический аттенюатор.
- **[Frontend Expert]**: Integrated a global `ScrollToTop` router wrapper component to force all application screens to load with both vertical and horizontal scroll positions reset strictly to `(0, 0)` upon navigation. This prevents home screen scroll carrying over into active workspace tools.
- **[Frontend Expert]**: Configured the default mobile view for the Attenuator tool to show the input panel (`'inputs'`) first rather than the charts (`'analysis'`), allowing users to easily inspect and modify input values upon workspace entry on compact displays.
- **[Frontend Expert]**: Set the default initial value for the Goal Atten./Trans. input field to `-10 dB` for a more standard starting state.
- **[Physics Engine Expert]**: Re-engineered decibel-to-transmission percentage mathematical conversions to support native negative attenuation representation in accordance with scientific optics standards.
- **[Frontend Expert]**: Configured `Goal Atten./Trans.` in `AttenuatorInputPanel` to leverage native negative numbers directly in the text field. Provided seamless conversion transforms on unit toggling (from -75 dB .. 0 dB to 0% .. 100%) and bounded limits.
- **[Senior Architect]**: Simplified the optimization payload pipeline by sending the naturally-signed, user-entered metric values directly to the FastAPI backend API endpoint, eliminating error-prone double negation transforms client-side.

## [1.2.1] - 2026-06-23
### Changed
- **[Frontend Expert]**: Optimized atomic UI components (`AppInput`, `AppDualInput`) for mobile touchscreens by integrating horizontal +/- buttons directly into the input field carriage. This preserves vertical space while providing large, permanently visible touch targets. Added `inputmode="decimal"` and automated device detection.
- **[Frontend Expert]**: Adapt dimension/unit selector buttons inside `AppInput` and `AppDualInput` for long names like degrees, radians, etc., by using responsive padding, larger default minimum widths (`min-w-[50px]`), blocking text wrapping (`whitespace-nowrap`), and forcing parent flex layouts with `min-w-0` on nested input carriers to avoid browser squeezing.
- **[Frontend Expert]**: Redesigned `AttenuatorInputPanel` for mobile: fixed missing container rounding, reduced internal padding and gaps to minimize "air", and implemented high-density `FormSection` layout for better vertical efficiency on touch devices.
- **[Frontend Expert]**: Enhanced visual hierarchy for nested polarization states: added brand-accented left borders (`teal`), unified sub-mode switching with high-contrast `RadioGroup` components, and clarified section titles.
- **[Frontend Expert]**: Added `useTouchDevice` hook for context-aware interface adaptation.
- **[Frontend Expert]**: Optimized `SettingsControls.tsx` with responsive spacing for atomic form elements.

## [1.2.0] - 2026-06-22
### Added
- **[Frontend Expert]**: Introduced a high-density Landing Page (`HomePage`) at the application root for industrial tool selection.
- **[Frontend Expert]**: Implemented `AppNavigation` - a unified multi-device navigation system featuring a Left Navigation Rail for desktop and a collapsible Floating Hub for mobile devices to maximize vertical workspace.
- **[UX Designer]**: Optimized Mobile Header by migrating theme and language switchers to the Settings Panel, ensuring a focus-oriented workspace.
- **[Frontend Expert]**: Fixed horizontal layout overflow on mobile by removing restrictive minimum widths and implementing responsive grid stacking (`grid-cols-1 sm:grid-cols-2`) for input fields.
- **[QA Tester]**: Resolved React Hook dependency warnings and shadowed variable declarations across `PlotPanel.tsx` and `PolarizationEllipses.tsx`.
- **[Senior Architect]**: Reorganized system routing: Moved Broadband Studio to `/broadband`, kept Attenuator and Constructor on their respective routes, and established a new Command Center at `/`.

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
