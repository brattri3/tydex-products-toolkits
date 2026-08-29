# TYDEX Products Toolkits — Библиотека Знаний

Единая B2B-платформа и комплекс программных инструментов для моделирования оптических систем, матричных расчетов Джонса/Мюллера, калибровки прецизионных терагерцовых аттенюаторов и спектроскопии.

---

## 🏛 Структура Библиотеки (Diátaxis Model)

```
docs/
├── 📖 1. Tutorials (Обучение)
│   ├── User Manual (Руководство пользователя)
│   ├── Attenuator Studio Guide (Руководство по аттенюатору)
│   ├── Tutorials & Use-Cases (Практические сценарии)
│   └── FAQ (Часто задаваемые вопросы)
│
├── 🛠 2. How-To Guides (Практические инструкции)
│   ├── Development Guide (Настройка окружения, uv, команды)
│   ├── Testing Runbook (Запуск unit, integration, benchmarks)
│   ├── Packaging & Desktop (.exe PyInstaller сборка)
│   └── E2E Testing with Playwright
│
├── 📐 3. Architecture & ADRs (Архитектура и решения)
│   ├── System Architecture & Monorepo Boundaries
│   ├── ADR-001: API Monolith Decomposition
│   ├── ADR-002: Business Logic Abstraction
│   ├── ADR-003: Frontend State Management
│   ├── ADR-004: Type Safety & Error Handling
│   └── ADR-005: API Versioning
│
├── 🔬 4. Physics & Mathematics (Физика и формулы)
│   ├── Physics Engine Theory & Derivations
│   ├── Physics Metrics (Condition Number, Diattenuation)
│   ├── FTIR Ellipsometry Guide
│   └── OPUS Macros & Laboratory Integration
│
├── 🎨 5. Design System (Дизайн-система)
│   ├── Design System Manifesto
│   ├── Component Specifications (Atoms & Molecules)
│   └── UI Notes & Palette
│
└── 📄 6. Scientific Papers (Научные публикации)
    ├── Achromatic Polarization Guide (RU)
    ├── Customer Explanatory Notes (RU/EN)
    └── LaTeX Sources & Theoretical Reports
```

---

## 🚀 Быстрый старт для разработчиков

```bash
# 1. Клонирование и установка зависимостей
uv venv .venv
uv sync
npm install

# 2. Запуск в режиме разработки (Frontend + Backend)
npm run dev

# 3. Запуск локального сервера документации
npm run docs:serve
```
