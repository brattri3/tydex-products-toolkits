# ADR 004: Синхронизация типов и Глобальная обработка ошибок

## Title
Стандартизация API-контрактов (Pydantic / TypeScript) и унификация ответов с ошибками (Global Exception Handler).

## Context
В "Шаге 4: Синхронизация типов" был выявлен потенциальный рассинхрон или недостаточная типизация при передаче данных между FastAPI (backend) и React (frontend). Ошибки `HTTPException` и `RequestValidationError` возвращали разные структуры JSON: `{"detail": "..."}`. На стороне фронтенда ожидалась структура `ApiError` (`error`, `code`, `details`).
Также часть эндпоинтов, таких как `apiRequest<any>('/api/calculate', ...)`, не была приведена к строгой типизации, что создавало риски падения UI.

## Decision
1. Настроена строгая типизация запросов. Для `TdsRequest`, `FtirRequest`, и `CalculationRequest` добавлены точные интерфейсы в `src/types.ts`, совпадающие с `backend/api/models.py`.
2. Изменен механизм отправки запросов (в `src/components/TdsDataUpload.tsx`, `App.tsx` и `Constructor.tsx`), заменены `any` на конкретные TypeScript-интерфейсы.
3. В FastAPI был внедрен `global_http_exception_handler`, а также обработчики для 422 и 500 ошибок в `backend/api/exceptions.py`. Теперь бекенд строго отдает унифицированную структуру `error, code, details`.
4. В оболочке `apiRequest` (`src/lib/api.ts`) создана `class ApiError extends Error`, чтобы аккумулировать поля `status, code, details` и выбрасывать их в `catch(err)`.

## Consequences
**Позитивные:**
* Повышена отказоустойчивость: фронтенд всегда знает, какую структуру ошибки ждать.
* Строгая проверка типов на этапе сборки/разработки: мы не передадим в бэкенд несовместимые payload.
* Удобство локализации и дебаггинга за счет кода ошибки (`code`).

**Негативные (Trade-offs):**
* Временные затраты на поддержку двойных контрактов (Pydantic/TS). При дальнейшем масштабировании, возможно, следует внедрить OpenAPI-генератор SDK, но на данной стадии это избыточно.
