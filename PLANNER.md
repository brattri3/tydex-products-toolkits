# Polarization Analysis Platform - Planner

## Current Sprint: Phase 1 - Core Physics Engine & Integration
- [x] Initial structure setup
- [x] Base store implementation (Zustand)
- [x] Basic UI Layout (Grid system)
- [x] Input panel for device parameters
- [x] Atomic & Molecular UI components (`AppInput`, `AppDualInput`) with adaptive stacking and responsive controls
- [x] High-precision industrial UI density (narrowed controls, optimized inner spacing)
- [ ] Integration of 3D Poincare Sphere visualization
- [ ] Advanced Matrix calculations (Mueller & Jones)
- [ ] Export system for PDF reports

## Current Sprint: Phase 2 - Precision Attenuator Studio

### 0. Навигация и Главный экран (Navigation & Home)
- [x] **[UX Designer]**: Реализовать полноэкранный Landing Page (`HomePage`) с выбором инструментов.
- [x] **[Frontend Expert]**: Имплементировать унифицированную навигацию (Sidebar Rail для Desktop, Bottom Bar для Mobile) для быстрого переключения между Broadband, Attenuator и Constructor.
- [x] **[Frontend Expert]**: Адаптировать атомарные компоненты ввода (`AppInput`, `AppDualInput`) для тачскрин-устройств: интеграция горизонтальных кнопок +/- непосредственно в корпус поля ввода для компактности и высокой доступности (UX), а также динамическая адаптация размера и отступов переключателя размерностей для корректного отображения длинных названий на мобильных экранах.
- [x] **[Frontend Expert]**: Оптимизировать `AttenuatorInputPanel` для мобильных устройств: устранение лишнего "воздуха", внедрение скругленных углов контейнера, адаптация `FormSection` для плотной верстки на малых экранах.
- [x] **[Frontend Expert]**: Улучшить визуальную иерархию вложенных настроек поляризации: внедрение брендированного акцента (левая граница teal), замена кастомных табов на унифицированный `RadioGroup` с улучшенным контрастом.
- [x] **[UX Designer]**: Реализовать "Focus Mode" для мобильных устройств: замена закрепленной панели на минимизируемый Floating Hub.
- [x] **[UX Designer]**: Оптимизировать хедер для мобильных устройств: перенос переключателей темы и языка в панель настроек (шестеренка).
- [x] **[Frontend Expert]**: Устранить горизонтальный скролл на мобильных устройствах (удаление `min-w-[420px]`).
- [x] **[Architect]**: Реструктурировать роутинг: `/` - Главная, `/broadband` - Основное приложение.

### 1. Архитектура UI и синхронизация (Layout Sync)
- [x] **[Frontend Expert]**: Синхронизировать лейаут с Broadband Studio: сделать боковую панель настроек персистентной.
- [x] **[Architect]**: Реализовать систему детекции оборудования через JSON-спецификации по лицензионному ключу.
- [x] **[Frontend]**: Сконфигурировать все поля ввода: заданы диапазоны, шаги, и поддержка альтернативных единиц (THz/GHz, W/m²/mW/cm²).

### 2. Вкладка "Dashboard" (Контроль и Мониторинг)
- [x] **[Frontend]**: Создать виджет "Malus Law Chart" для визуализации текущего положения ротатора.
- [x] **[Physics/Frontend]**: Вывести характеристики выходного пучка (Intensity, Azimuth, Transmission %) в реальном времени.
- [x] **[UI]**: Добавить блок идентификации устройства (Model, S/N, Aperture).

### 3. Вкладка "Product Passport" (Спектральный анализ)
- [x] **[UX/Frontend]**: Перенести спектральные карты и графики ахроматических метрик.
- [x] **[Frontend Expert]**: Добавить интерактивную таблицу полных спецификаций оборудования и лабораторных угловых коэффициентов во вкладке "Product Passport" с поддержкой переключения языков.
- [x] **[UX Designer / Frontend Expert]**: Разработать продвинутую систему синхронизации цифровых паспортов приборов Tydex, привязанную к материалу и рабочему оптическому диапазону (Microwave, Terahertz, Infrared), с прямой калибровкой в реальном времени по лицензионному ключу.
- [ ] **[Frontend]**: Реализовать функцию "Экспорт в PDF", собирающую графики и статистику в один документ для печати. (Заглушка кнопки добавлена).

### 3. Вкладка "Прямая задача" (Direct Task)
- [x] **[Physics]** Строго разделить математику $T(\theta) \sim \cos^4 \theta$ для чувствительных к поляризации приемников и $T(\theta) \sim \cos^2 \theta$ для нечувствительных.
- [x] **[Frontend]** Интерфейс для прямой задачи: ввод начальной поляризации, ввод типа приемника (Sensitive / Insensitive), ввод углов Ротатора 1 и 2.
- [x] **[Frontend]** Вывод расчетного коэффициента ослабления и конечного состояния поляризации.

### 4. Вкладка "Обратная задача" (Inverse Task / Solver V2)
- [x] **[Physics/Backend]** Реализовать решатель обратной задачи: по заданному коэффициенту ослабления (в %) и типу приемника (чувствительный/нечувствительный) выдать оптимальные углы ротаторов $\theta_1, \theta_2$.
- [x] **[Frontend]** Интерфейс: Ввод целевого ослабления (Target Transmission) -> Вывод комбинации углов.

### 5. Панель настроек (Settings Panel)
- [ ] **[Frontend]** Рефакторинг `AttenuatorSettingsPanel` в едином стиле (Design System Manifesto). 
- [ ] **[UX]** Перенести в настройки глобальные параметры: Extinction Ratio отдельных решеток, выбор файлов калибровки (калибровочные данные Light/Dark), шаг расчетов.

## Changelog
- **[Physics Engine Expert]**: Добавлены учебное пособие по ахроматическим пластинам и двуязычные пояснительные записки для заказчика (LaTeX-файлы в папке `docs/`).
- **[Physics Engine Expert]**: Из генератора демонстрационных спектров (mockup) полностью удалена генерация псевдослучайных шумовых всплесков для обеспечения идеально гладких зависимостей передаточной функции.
- **[Frontend Expert]**: Добавлена полная локализация для интерфейса Attenuator Studio v2 (заголовки калибровочного статуса, спектрального пропускания, углов, дополнительных настроек и сценариев использования) на русском и английском языках.
- **[Frontend Expert]**: Добавлен прецизионный интерактивный локатор центральной частоты ($f_0$ / $\lambda_0$) и полупрозрачная фоновая полоса выбранного спектрального диапазона (Bandwidth) на Рисунке 1 в Паспорте прибора (`AttenuatorPassportPanel.tsx`). Компонент автоматически адаптируется под переключение единиц измерения (частота в ТГц или длина волны в мкм), выводя информативный буквенно-цифровой идентификатор (например, $f_0$: 1.00 THz или $\lambda_0$: 299.79 µm) с текущей шириной полосы в домене спектрографа.
- **[Frontend Expert]**: Добавлена независимая прокрутка панелей (Independent Scroll) на ПК-версиях для всех трех основных приложений: Broadband Studio (`App.tsx`), Attenuator Studio (`Attenuator.tsx`) и `Constructor.tsx`. Зафиксирована высота основного контейнера `<main>` в пределах рабочей области просмотра (viewport-constrained screen height via `lg:max-h-screen lg:overflow-hidden`), а глобальный скролл страницы заблокирован в пользу раздельного вертикального скроллинга левой (настройки, вводы) и правой (графики, паспорта, показатели и логи) колонок. Реализованы компактные кастомные скроллбары (`styled-scrollbar`) в `index.css` для превосходного визуального соответствия профессиональным CAD-системам. Это позволяет инженерам в реальном времени наблюдать за поведением спектров и графиков при интерактивном переключении и прокрутке тонких параметров.
- **[Frontend Expert]**: Добавлено прецизионное физическое усреднение спектральных линий для положительных и отрицательных углов у Рисунка 1 в Паспорте прибора. Внедрен двухэтапный конвейер: извлечение уникальных абсолютных углов, поиск и группировка соответствующих положительных и отрицательных калибровочных логов Menlo Systems, расчет мгновенных значений пропускания путем перевода логарифмических данных в физическую линейную шкалу (relative power coefficients) и конвертация результирующего среднего обратно в дБ / %. На графике теперь отображаются строго высокоточные усредненные кривые, исключающие дублирование и отражающие реальное качество физической юстировки.
- **[Frontend Expert]**: Исправлена фундаментальная физико-математическая ошибка маппинга отрицательных углов на спектральном графике (Рис. 1, Паспорт). Прежняя логика вычисления кратчайшего расстояния форсировала перевод углов файлов калибровки в положительные величины, в то время как знак запрашиваемого угла оставался без изменений, приводя к тому, что все отрицательные значения θ ошибочно стягивались к наименьшему положительному значению (0° с величиной -0.19 дБ). Внедрено прецизионное сопоставление по знаку (Exact Sign Match) и физическое сравнение абсолютных фазовых ординат, полностью устраняющее идентичность спектральных кривых для отрицательных положений ротатора.
- **[Frontend Expert]**: Модернизирован спектральный график Рисунка 1 в Паспорте прибора. Добавлена поддержка вывода всех реально измеренных спектров для всех углов из файла калибровки (динамическое определение набора углов из спектрометрических данных Menlo), а также отрисовка предела детектируемого динамического диапазона (уровня фонового шума) в виде контрастной пунктирной линии. Реализован бесшовный переключатель режима представления данных (Линейные Проценты % / Логарифмические Децибелы дБ) со сменой доменов, меток и координатных шкал графика.
- **[Physics Engine Expert]**: Разработана прецизионная схема аппроксимации калибровочных данных методом взвешенных наименьших квадратов (Weighted Least Squares). Для устранения эффекта "нефизичного падения" характеристики в районе 90° введена автоматическая балансировка масштабов (linear vs logarithmic scale disparities) и зафиксирована весовая доминанта (коэффициент 120.0) для последней точки на 90 градусах, жестко связывающая утечку $T_s$ с реальным физическим минимумом.
- **[Frontend Expert]**: Добавлено прецизионное форматирование (`tickFormatter`) для оси ординат (Y-Axis), ограничивающее количество знаков после запятой до 1 десятичного разряда (во избежание длинных дробных чисел при включенном режиме Autoscale).
- **[Frontend Expert] [UX Designer]**: Отполирован интерактивный график «Malus Law Performance». Родителю задана явная физическая высота (`h-[350px]`), предотвращающая схлопывание ResponsiveContainer во флекс-родителе. Цвета координатных шкал приведены к сдержанной инженерии (Slate/Muted) с использованием изящного моноширинного шрифта.
- **[Frontend Expert]**: Интегрированы переключатели «Autoscale Y-Axis» (динамический подбор домена ординат в зависимости от экстремумов текущего датасета) и «Show Noise» (подсветка предела динамического диапазона / уровня шума) в виде компактной кнопочной группы после индикатора INPUT.
- **[Frontend Expert]**: Добавлен прецизионный указатель положения первой дифракционной решетки (Rotator 1: α₁) в виде вертикальной пунктирной линии бирюзового цвета с крупным ярким текстовым индикатором.
- **[Frontend Expert] [UX Designer]**: Полностью переработана архитектура дашборда во вкладке «Анализ». Логика отображения сегментирована на 4 ключевых смысловых блока в строго заданном порядке: «Output Beam State» (текущее состояние луча), «Malus Law Performance» (график закона Малюса), «Device Identification» (идентификация оборудования) и новая панель «System Performance Specifications» (сводные паспортные характеристики в реальном времени).
- **[Frontend]**: Внедрена новая панель System Performance Metrics, объединяющая ключевые показатели: Current Max Trans, Extinction Ratio, Current Min Trans и Dyn. Range. Панель оснащена собственным независимым переключателем единиц (% / dB).
- **[Frontend]**: Релизована адаптивная сетка (3-х колоночный Grid на ПК) для оптимального размещения физических данных. Output Beam State и Device Identification расположены в узкой боковой колонке, в то время как График и Панель Спецификаций занимают широкую центральную область (col-span-2).
- **[Frontend] [Physics]**: Интегрирована прецизионная система расчета и визуализации погрешностей (Tolerances & Uncertainties) в реальном времени. В утилиты `src/utils/physicsUtils.ts` добавлена функция `propagateUncertainty`, которая рассчитывает погрешности интенсивности и децибел на основе погрешности угла установки ротатора (Rotator Tolerance $\Delta\alpha$) и флуктуаций источника (Source Fluctuations).
- **[Frontend] [UX Designer]**: Реализована возможность бесшовного переключения шкал между процентами пропускания (`%`) и ослаблением в децибелах (`dB`) на главном графике закона Малюса и в информационной панели «Output Beam State». При смене шкалы автоматически перестраивается координатная сетка Y-Axis графика, изменяются единицы измерения, контекстные подсказки и интервальные погрешности.
- **[Frontend]**: В панель ввода добавлена новая секция «3.5. Tolerances & Noise» с тонкими регулировками углового отклонения ротаторов ($\Delta\alpha$ от 0° до 2° с шагом 0.01°) и нестабильности источника (от 0% до 10% с шагом 0.1%).
- **[Frontend Expert]**: Добавлено динамическое предупреждение высокой чувствительности (High Sensitivity Alert) при превышении погрешности измерения свыше 10%, информирующее инженера-исследователя о необходимости юстировки или перехода на пьезоприводы.
- **[Frontend Expert]**: Полностью удалены анимации резинового («резиноподобного») появления у вкладок. В `AppTabs.tsx` эффектная пружинная анимация `motion.div` с `layoutId="activeTabBadge"` заменена на чистый, мгновенно переключающийся статический фон `div`. В `Attenuator.tsx` удален обволакивающий `motion.div` with `layout` свойством, провоцировавший вязкие прыжки размеров контента при переключении между дашбордом ввода и паспортом прибора. Теперь смена вкладок происходит со строго профессиональной, мгновенной отзывчивостью без лишней динамической деформации.
- **[Frontend Expert] [UX Designer]**: Полностью переработана навигационная система прибора в мобильной версии. Роли вложенных вкладок внутри «Анализа» и верхних табов слиты в плоскую структуру из 3-х четких высокоуровневых мобильных вкладок: «Инпут» (ввод начальных условий), «Анализ» (основной дашборд с графиком закона Малюса и показателями выходного излучения) и «Паспорт изделия» (технический отчет прибора). На больших мониторах сохранено привычное отображение сквозной боковой панели ввода и двух вкладок содержания. На мобильных устройствах исключено нагромождение вложенных вкладок (nested tabs). Кнопка «СКАЧАТЬ PDF» аккуратно адаптирована и отображается на тач-экранах во всю ширину только при активном паспорте.
- **[Frontend Expert] [UX Designer]**: Удалена справочная Таблица 2 и массив `generalSpecsMatrix` со всеми отсылками к иным моделям и классам приборов серии Tydex. Все паспортные спецификации и характеристики теперь строго локализованы под конкретный физический аттенюатор (определяемый загруженной лицензией или ее Demo-версией). Таблица 1 лишена порядковой цифры и переименована в «Индивидуальные параметры поставляемого прибора» для более профессионального вида. Исключена временная переменная `deviceCategory`, а логика определения инфракрасных моделей переведена на прямые проверки `isInfrared`.
- **[Frontend Expert] [UX Designer]**: Полностью переработана цветовая гамма технического паспорта прибора в соответствии с принятыми нормами колористики нашего интерактивного приложения (Colorist Audit). Интегрированы переменные темы (`bg-dusty-800` и `dark:bg-midnight-800`, а также вложенные элементы `bg-dusty-900/40`), что позволило устранить дисбаланс контрастности (убран яркий белый фон в режиме по умолчанию) и обеспечить гармоничный профессиональный облик.
- **[Frontend Expert] [UX Designer]**: Оптимизирована верстка паспорта для идеального отображения на ПК и мобильных устройствах (UI Specialist Audit). Все таблицы обернуты в умные горизонтально прокручиваемые контейнеры (`overflow-x-auto`), предотвращающие переполнение окон на экранах любой ширины. Тексты и графики снабжены адаптивными отступами (`p-4 sm:p-6 md:p-8`), устраняющими сдавливание элементов.
- **[UX Designer]**: Согласно сухому техническому регламенту убраны все упоминания метрологической точности, сертификации, сроков действия и штампы. Удалены упоминания измерений на Будкере. Все графики перестроены исключительно на прямые прецизионные измерения спектрометра Menlo Systems с упоминанием поляризационно-чувствительного приемника Menlo.
- **[Frontend Expert]**: Избавлен интерфейс от нависающих абсолютных плашек (типа CALIBRATION REGION). Верстка приведена к плоскому и последовательному академическому стилю технического отчета со сквозной нумерацией рисунков и таблиц (Рис. 1, Рис. 2, Рис. 3) с подробными подписями под каждым графиком. Оптимизирован интерактивный переключатель представления величин (Linear Percent vs. Logarithmic Decibel) для детального наблюдения утечки crossed-компоненты (Ts).
- **[Frontend Expert (Colorist Audit)]**: Aligned the Product Passport with Tydex/Toolkit design system standards. Eliminated invalid tailwind color codes (`bg-dusty-850`, `dark:bg-midnight-850`, `dark:bg-slate-900`) and transitioned all sub-panels to compliant theme-responsive elevated token variables (`bg-dusty-700` and `dark:bg-midnight-700`), ensuring optimum high-contrast readability in both light and dark modes.
- **[UX Designer / UI Expert (Clutter Clean-up & PDF Collation)]**: De-cluttered the laboratory passport by removing high-opacity background watermark overlays and complex layout containers. Collated the absolute, official specifications directly from the Tydex PDF datasheet to compile a "Series Technical Matrix" (Microwave TGC-A vs. Terahertz TGC-B vs. Infrared TGC-C), adding clear active indicators linking the user's specific calibrator serial to the standard specifications, and embedded a physical operation excerpt text from the manual translating on language toggling.
- **[Frontend Expert]**: Redesigned and implemented the technical **Product Passport** under the `'passport'` tab in a pristine, unified, single-sheet printable design. Built dual-spectrum plotting (broadband mesh transmittance envelope and dynamic wavelength-averaged Malus's Law curve), featuring direct overlay labels indicating the active central frequency and bandwidth on the law plot.
- **[Senior Architect]**: Centralized and shifted the license key input field to the dedicated `AttenuatorSettingsPanel`, maintaining a clean, non-interactive, document-honest product passport, and synced key states reactively with local cache systems.
- **[Frontend Expert]**: Designed and implemented the complete, fully responsive **Product Passport (Технический паспорт прибора)** section under the `'passport'` tab. Built a physical specification sheet, dynamic laboratory calibration tables calculated in real time, active license package inclusions, and verified metrology quality stamp parameters.
- **[UX Designer / Senior Architect]**: Integrated a robust, secure **Key Activation / Verification System** binding individual laboratory attenuation lines and device geometries directly under official Tydex part numbers (e.g. TGC-A, TGC-B, TGC-C) in `hardware_models.json`. Enabled instant visual feedback validation, reactive configuration synchronization, and persistent local caching.
- **[Frontend Expert]**: Integrated a global `ScrollToTop` router wrapper component to force all application screens to load with both vertical and horizontal scroll positions reset strictly to `(0, 0)` upon navigation. This prevents home screen scroll carrying over into active workspace tools.
- **[Frontend Expert]**: Configured the default mobile view for the Attenuator tool to show the input panel (`'inputs'`) first rather than the charts (`'analysis'`), allowing users to easily inspect and modify input values upon workspace entry on compact displays.
- **[Frontend Expert]**: Set the default initial value for the Goal Atten./Trans. input field to `-10 dB` for a more standard starting state.
- **[Physics Engine Expert]**: Re-engineered decibel-to-transmission percentage mathematical conversions to support native negative attenuation representation in accordance with scientific optics standards.
- **[Frontend Expert]**: Configured `Goal Atten./Trans.` in `AttenuatorInputPanel` to leverage native negative numbers directly in the text field. Provided seamless conversion transforms on unit toggling (from -75 dB .. 0 dB to 0% .. 100%) and bounded limits.
- **[Senior Architect]**: Simplified the optimization payload pipeline by sending the naturally-signed, user-entered metric values directly to the FastAPI backend API endpoint, eliminating error-prone double negation transforms client-side.
- **[Frontend Expert]**: Адаптированы атомарные UI компоненты (`AppInput`, `AppDualInput`) для мобильных тач-интерфейсов. Внедрены горизонтальные кнопки +/- во всю ширину, постоянная видимость контролов на мобильных, и `inputmode="decimal"` для удобства ввода. Добавлен хук `useTouchDevice`.
- **[Frontend Expert]**: Resolved horizontal scrolling on mobile by implementing responsive grid stacking (`grid-cols-1 sm:grid-cols-2`) in `InputPanel` and `AttenuatorInputPanel`.
- **[Frontend Expert]**: Eliminated restrictive `min-w-[400px]` from main panels to allow fluid adaptation on small screens.
- **[QA Tester]**: Fixed React Hook dependency warnings and shadowed variable declarations in `PlotPanel.tsx` and `PolarizationEllipses.tsx`.
- **[Frontend Expert]**: Implemented Mobile Focus Mode - the navigation bar is now a collapsible Floating Hub that minimizes into a single tool icon to maximize workspace.
- **[Frontend Expert]**: Created a new high-density Landing Page (Command Center) at `/` for tool selection.
- **[Frontend Expert]**: Implemented a unified `AppNavigation` system with a Left Side Rail for desktop and a Bottom Navigation Bar for mobile, enabling seamless switching between Broadband Studio, Attenuator Studio, and Constructor.
- **[Senior Architect]**: Refined application routing and layout structure to accommodate the new global navigation system.
- **[Frontend Expert]**: Updated Stokes parameters (Absolute/Normalized) with 4-decimal precision and 0.01 step.
- **[Frontend Expert]**: Customized "Goal Atten./Trans." input with leading minus sign in dB mode, high-precision percent mode, and improved step/clamping logic.
- **[Senior Architect]**: Implemented an advanced 3-submode polarization input panel for mixed states, supporting Parameterized (P, ψ, χ), Absolute Stokes (S₀..S₃), and Normalized (s₁..s₃) inputs with real-time conversion and dual-unit support.
- **[Frontend Expert]**: Overhauled the Attenuator input section: reordered primary modes, added detailed help tooltips with physical ranges, and enabled user-requested sliders for bounded Stokes parameters.
- **[QA Tester]**: Fixed `targetMetricMode` reference error in `Attenuator.tsx` direct task path.
- **[Frontend Expert]**: Resolved `isSolverAlt is not defined` crash in Attenuator panel.
- **[Frontend Expert]**: Сконфигурированы все поля ввода аттенюатора: добавлены заголовки, валидация диапазонов, шаги и переключаемые единицы измерения (THz/GHz, W/m²/mW/cm²) по аналогии с Broadband Studio.
- **[Frontend Expert]**: Завершен "Акт 2" фазы 2: интерфейс синхронизирован с Broadband Studio, боковая панель стала сквозной. Добавлена вкладка Dashboard с графиком закона Малюса и статусом выходного излучения. Внедрена система аппаратных спецификаций из JSON.
- **[QA Tester]**: Исправлена критическая ошибка рендеринга на `/attenuator`, связанная с отсутствием проверок на `undefined` при итерации по массивам данных калибровки. Добавлены моки для API аттенюатора в Sandbox-режиме.
- **[Frontend Expert]**: Имплементирован "Акт 1" фазы 2: созданы новые компоненты `AppTabs`, `AppStatCard`. Модуль аттенюатора переведен на систему вкладок с заглушками для прямой и обратной задачи, а графики перенесены во вкладку "Product Passport", добавлены AppStatCards для вывода основных параметров.
- **[Senior Architect]**: Проведен структурный и архитектурный аудит подпрограммы "Аттенюатор". Запланирован Phase 2 (Precision Attenuator Studio) в PLANNER.md согласно принципам Design Manifesto и физическому руководству.
- **[DevOps Specialist]**: Added `dev:backend` script to `package.json` for local Python backend startup.
- **[DevOps Specialist]**: Configured Vite proxy in `vite.config.ts` to automatically route `/api` requests to the local backend (port 8005).
- **[DevOps Specialist]**: Updated project dependencies to secure versions (`vite@5.4.11`, `eslint@8.57.1`) to resolve security vulnerabilities.
- **[Frontend Expert]**: Implemented high-density compact layout across all components and panels.
- **[Frontend Expert]**: Reduced global spacing and padding for a more professional industrial aesthetic.
- **[Frontend Expert]**: Further narrowed step-controls and eliminated air gaps around separators in input fields.
- **[Frontend Expert]**: Centered text alignment in `AppInput` and `AppDualInput` fields for enhanced precision look.
- **[Senior Architect]**: Locked `InputPanel` to permanent 2-column horizontal layout, established a 400px minimum container width, and implemented centered max-width constraints for narrow viewports.
- **[Frontend Expert]**: Resolved Recharts measurement regression (0x0 warnings) by stabilizing container wrappers in `PlotPanel`.

## Known Issues
- Mobile responsiveness for the 3D canvas is limited
- Floating point precision errors in high-angle cases
