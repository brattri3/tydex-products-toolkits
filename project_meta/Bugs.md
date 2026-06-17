# Баг-трекер / Bugs Tracker

## Открытые баги
(нет)

## Решенные баги
- [Bug 1] `PlotPanel.tsx:46` - `val.toFixed is not a function`. Исправлен (добавлена фильтрация `_range`, `_min`, `_max` ключей в тултипе и проверка типа `val`).
- [Bug 2] Ошибки в `e2e/network.spec.ts` (`expect` unused, `e: unknown`, File not included). Исправлено.
- [Bug 3] Ошибки компиляции TS в `e2e/network.spec.ts` (TS2705 Promise constructor, TS2550 String.includes). Добавлены `target` и `lib` в `tsconfig.node.json`. Исправлено.
- [Bug 5] Ошибки в `playwright.config.ts` (TS2580 `Cannot find name 'process'` и TS2688 `Cannot find type definition file for 'node'`). Исправлено через импорт `process from 'node:process'` и рефактор `export default`. Убран глобальный `types: ["node"]`.
- [Bug 6] `playwright.config.ts` Unused default export. Добавлен комментарий `// noinspection JSUnusedGlobalSymbols` и возвращен экспорт на месте.
