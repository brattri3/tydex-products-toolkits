# Design System Manifesto: "The Engineering Constructor"
**Version:** 1.0.0
**Project:** Tydex Products Toolkits

## 1. Vision
We build interfaces that look like precision instruments. Every pixel must serve a diagnostic or industrial purpose. Efficiency and clarity are our primary aesthetics.

## 2. The "Constructor" Principle
Interactive elements are not just "components"—they are "Modules" with standardized interfaces.

### 2.1. Atomic Structure
- **Atoms:** `Input`, `Toggle`, `Button`, `Label`, `Badge`.
- **Molecules:** `FieldGroup` (Label + Input + Unit + Validation), `Toolbar` (Action grouping).
- **Organisms:** `ParameterPanel`, `PlotContainer`, `LogViewer`.

### 2.2. States of Matter
Every component in the system MUST support 4 fundamental states:
1. **Interactive:** Full access.
2. **Loading:** Animated skeleton or spinner (data fetching).
3. **Disabled:** Greyed out (interaction logically impossible).
4. **Locked (Gated):** Visible but requires "Premium/License" to interact. Shows a "Lock" icon.

## 3. UX Behavioral Rules
- **Non-Destructive Actions:** Use "Undo" patterns for complex parameter changes.
- **Semantic Units:** Inputs MUST allow users to specify units. The component handles the math.
- **Predictable Layout:** Left side = Parameters. Center = Visualization. Right side = Metadata/Results.

## 4. Technology Stack
- **Styling:** Strict Tailwind CSS. No custom utility classes without a prefix.
- **Icons:** `Lucide-React`. Unified set for standard actions (Settings, Export, Lock, Help).
- **Communication:** Every component interacts with a centralized Zustand store. Components are purely functional observers of the global state.

## 6. Техническая реализация и компоненты
Все детали реализации элементов "конструктора" (логика ввода, валидация, режимы блокировки) описаны в отдельном документе:
👉 [Спецификация компонентов](/docs/COMPONENT_SPECIFICATION.md)

## 7. Архитектура Лицензирования
Интерфейс обязан реагировать на глобальное состояние `licenseStatus`.
- **Demo**: Ограничение `min/max` в `AppInput`, визуальные замки на кнопках экспорта.
- **Trial/Full**: Полный доступ.
Логика перехода реализуется через `AppWelcomeModal` — основной узел конверсии пользователя.
