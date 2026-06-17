# Аудит Архитектуры и Безопасности (Этапы 1-2)

**Дата:** 2026-06-17
**Агенты:** [Senior Architect], [Security Specialist]
**Связь с Эпиками:** Epic 1 (Ребрендинг/Модульность), Epic 2 (RSA Licensing)

## Цель и Область покрытия (Scope)
Оценка готовности серверной части (FastAPI) и клиентской (React) к масштабированию в многомодульную платформу "Tydex Products Toolkits". Экспертиза возможности безопасного внедрения оффлайн-лицензирования (RSA) на уровне API.

## Выявленные проблемы (Findings)

### 1. Бэкенд: Монолитный API Роутер (God-object)
* **Файл:** `backend/main.py` (около 400 строк).
* **Проблема:** Все эндпоинты (`/api/calculate`, `/api/ftir`, `/api/attenuator/*`) сгруппированы в одном файле. При добавлении нового модуля (Dielectric Coating Analyzer), файл станет нечитаемым. Смешана логика статического хостинга (React) и вычислений.

### 2. Бэкенд/Фронтенд: Отсутствие Криптографической Безопасности
* **Файлы:** `src/components/SettingsPanel.tsx`, `src/Attenuator.tsx`.
* **Проблема:** Текущая реализация "лицензии" — это простой ввод серийного номера в текстовое поле, который сохраняется в `localStorage` (без подписи) и используется лишь для выбора папки калибровок. Механизм блокировки "тяжелых" расчетов (Differential Evolution, Монте-Карло) отсутствует на сервере. Злоумышленник может слать POST-запросы к `/api/calculate` в обход UI.

### 3. Фронтенд: Отсутствие ленивой загрузки (Lazy Loading) и Общего Layout'а
* **Файл:** `src/main.tsx`, `src/App.tsx`.
* **Проблема:** В `main.tsx` используются прямые импорты страниц (`App`, `Constructor`, `Attenuator`). При сборке (.exe) это приводит к единому раздутому JS-бандлу. При переключении между модулями полностью перезагружается контекст, нет единого компонента `MainLayout.tsx`, который бы предоставлял общую навигацию (Sidebar, Header). В `App.tsx` смешано управление состоянием, API-запросы и логика UI.

## Предложения по рефакторингу (Refactoring Plan)

### Фаза 1: Модульность API (Backend Refactoring)
* Вместо `app.post` использовать `APIRouter` из FastAPI.
* Создать структуру файлов:
  * `backend/api/routes_polarization.py`
  * `backend/api/routes_attenuator.py`
  * `backend/api/routes_licensing.py`
* Вынести статический хостинг в отдельную функцию-декоратор в `backend/server_utils.py`.

### Фаза 2: RSA Лицензирование на уровне API (Security Phase)
* Внедрить зависимость `backend/security/license_manager.py`.
* Лицензия (строка `base64`) будет содержать Payload `{ "tier": "FULL", "modules": ["polarization", "attenuator", "dca"], "exp": <unix_ts> }`, подписанный закрытым ключом RSA производителем.
* В `main.py` загружается публичный ключ (`public.pem`).
* Эндпоинты защищаются через `Depends(verify_license)` в `APIRouter`. Если пользователь в режиме `DEMO`, то тяжелые вычисления отклоняются с HTTP 403 Forbidden.

### Фаза 3: Единый Layout и Ленивая Загрузка (Frontend Refactoring)
* Создать `src/layout/MainLayout.tsx` с глобальным `Sidebar` (для выбора модулей) и `Header`.
* Обернуть роуты в `src/main.tsx` в `React.lazy()` и `Suspense` для Code Splitting.
* Реализовать `LicenseContext` (React Context) для хранения проверенного сервером статуса лицензии, чтобы условно рендерить UI "замочки" (Paywall) на закрытых модулях.
