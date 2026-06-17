# Упаковка проекта в исполняемый файл (.exe)

Этот раздел описывает процесс упаковки проекта (Vite + React Фронтенд и FastAPI Бэкенд) в один независимый исполняемый файл (`.exe`).

## Подход к упаковке (Архитектура)

Так как требуется запускать интерфейс во вкладке браузера без WebView-оболочки (Electron, Tauri и т.д.), был выбран подход, при котором:

1. **Единый файл:** Фронтенд (React) собирается в статику (`dist` папку) и "вшивается" прямиком в Python `.exe` с помощью PyInstaller (параметр `--add-data`).
2. **FastAPI как Web-Сервер:** Backend на основе FastAPI дополнительно настроен на отдачу как статики фронтенда (CSS/JS/HTML), так и JSON API через Uvicorn.
3. **Авто-запуск:** При запуске `.exe`, Python скрипт автоматически запускает background-задачу через модуль `webbrowser`, которая открывает `localhost:8000` в браузере по умолчанию пользователя, после чего поднимает сервер.

## Изменения в коде

Для реализации этой схемы в файл `backend/main.py` были внесены следующие изменения:
- Добавлена логика `get_base_path()` для понимания, запущен ли код из-под `.exe` (из временной папки `sys._MEIPASS`) или в режиме разработки.
- Настроен `StaticFiles` для раздачи папки `dist/assets` и fallback на `dist/index.html` для перехвата SPA роутинга React:
  ```python
  if os.path.exists(dist_path):
      app.mount("/assets", StaticFiles(directory=os.path.join(dist_path, "assets")), name="assets")
      
      @app.get("/{catchall:path}")
      def serve_react_app(catchall: str): ...
  ```
- Добавлен поток, который авто-запускает браузер:
  ```python
  def open_browser(): time.sleep(1.5); webbrowser.open("http://localhost:8000")
  if getattr(sys, 'frozen', False):
      threading.Thread(target=open_browser, daemon=True).start()
  ```

В директорию `scripts/` был добавлен скрипт `build_app.py`, автоматизирующий сборку, и в `package.json` добавлена команда `npm run build:exe`.

## Инструкция по сборке

### 1. Подготовка

Убедитесь, что у вас установлен Python (с `pip`) и Node.js.
Установите библиотеку PyInstaller, если её еще нет (скрипт сделает это автоматически, но для надежности):

```bash
pip install pyinstaller
```

### 2. Сборка приложения
Для создания `.exe` просто запустите добавленную команду:

```bash
npm run build:exe
```
Или напрямую с помощью Python:
```bash
python scripts/build_app.py
```

### 3. Что делает скрипт?

1. Выполняет `npm install` и затем `npm run build` (что под капотом вызывает Vite build).
2. Создает папку `dist` с собранным минифицированным UI.
3. Запускает PyInstaller следующей командой (в зависимости от вашей ОС разделитель может быть `;` или `:`):
   ```bash
   pyinstaller --noconfirm --onefile --clean --name tydex_polarization --add-data "dist;dist" backend/main.py
   ```
4. PyInstaller спарсит все ваши `.py` файлы, скачает требуемые Python-библиотеки в один автономный исполняемый файл и также поместит туда папку `dist`.

### 4. Результат

После завершения всего процесса в проекте появится папка `dist` (собранный исполняемый файл).
Главный файл `.exe` можно будет найти по пути:
`dist/tydex_polarization.exe`

Если вы передадите `tydex_polarization.exe` на компьютер без Python и NodeJS, приложение запустится, так как все зависимости запакованы в бинарник. 

**При запуске `tydex_polarization.exe`:**
1. Файл распаковывается во временную директорию (в этот момент может появиться черное консольное окошко. При желании его можно скрыть, добавив `--noconsole` или `--windowed` флаг в скрипте `scripts/build_app.py`, но для отладки пока оставлено).
2. Uvicorn поднимает сервис на 8000 порту.
3. Через несколько секунд у вас автоматически откроется дефолтный браузер по адресу `http://localhost:8000`, где будет доступен ваш интерфейс TYDEX.
