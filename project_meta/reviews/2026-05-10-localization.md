# Code review: полнота локализации UI (2026-05-10)

Область: `src/locales/en.json`, `src/locales/ru.json`, использование `react-i18next` в компонентах `src/`.

---

## Итог

**Файлы `en.json` и `ru.json` по множеству ключей полностью совпадают:** в обоих по 133 ключа; лишних или отсутствующих ключей между языками нет (сравнение множеств ключей).

**Полноты локализации интерфейса нет:** часть подписей захардкожена в `.tsx`; отдельные вызовы `t('…')` ссылаются на **несуществующие** ключи (срабатывают английские fallback после `||`). Модалка справки (`HelpModal`) по сути **не следует** выбранному языку приложения: вкладки и основной текст заданы вручную.

---

## Ключи в коде, отсутствующие в `en.json` / `ru.json`

В `PlotPanel.tsx` используются ключи **`btn_autoscale_y`**, **`btn_reset_zoom`**, **`chart_transmission`**, **`chart_purity`** — в локалях их **нет**; отображается строка после `||` (английский), в том числе при выборе русского языка.

```481:482:src/components/PlotPanel.tsx
                title={t('btn_autoscale_y') || 'Autoscale Y'}
```

```610:611:src/components/PlotPanel.tsx
                <PlotHeader title={t('chart_transmission') || 'Transmission (%)'} range="" />
```

---

## Захардкоженный текст (не через `t()`)

| Место | Примеры |
|--------|---------|
| **`HelpModal.tsx`** | Заголовок `{t('btn_help')} & Guidance`; вкладки «Метрики / Сценарии / Физика»; заголовки вроде «RMS Ellipticity», «Stability Index»; большие блоки текста на русском и английском вперемешку — при любом `i18n.language` контент модалки не переводится единым набором ключей |
| **`SettingsPanel.tsx`** | `FormSection title="Appearance"`, «Dark Mode (Beta)», «Flat Spectrum Mode», «Robust Design (Beta)», `label="Weight"`, подпись `Unit Display (мкм / ТГц)`, опции `'Wavelength (µm)'` / `'Frequency (THz)'` |
| **`PlotPanel.tsx`** | `title="Toggle Range Mode"` у переключателя диапазона углов |
| **`InputPanel.tsx`** | Бейдж `Real-time`; суффикс `' (THz)'` к подписям длин волн |
| **`App.tsx`** | Запасной вариант `t('tab_logs') \|\| 'LOGS'` |
| **`PolarizationPlane.tsx`**, **`PoincareSphere.tsx`** (и частично **`PolarizationEllipses.tsx`**) | Подписи легенд Plotly и оверлеев: «Initial (S0)», «Target (T)», «Tolerance», «Track Arc», «Plate Boundary», оси «Re Γ» / «Im Γ» и т.д. — без ключей локализации |

---

## Синхронизация en/ru по смыслу

- Для **общих ключей** структура и плейсхолдеры (`{{…}}`) согласованы; в `LogPanel` для `log_material_loaded` подставляется `name` из `name_ru` / `name_en` в зависимости от `i18n.language` — это корректно для двуязычного лога.
- В строках локалей встречаются **смешанные** формулировки (например, «(Manual)» в русской строке `log_recalc`, «& Guidance» в заголовке модалки) — это не рассинхрон файлов, а качество текстов.

---

## Рекомендации

1. Добавить в **обе** локали недостающие ключи: `btn_autoscale_y`, `btn_reset_zoom`, `chart_transmission`, `chart_purity` (и по возможности убрать зависимость от английского fallback).
2. Вынести в JSON все видимые строки из `HelpModal`, `SettingsPanel` (включая тему и единицы), `PlotPanel` (`Toggle Range Mode`), `InputPanel` (`Real-time`, единицы).
3. Для графиков Plotly: либо общие ключи для легенд/осей, либо осознанно оставить «научные» подписи латиницей с одной согласованной политикой.

---

## Соглашение по именованию в `reviews/`

`YYYY-MM-DD-<тема>.md` (как в этом файле).
