---
name: desktop-packager
description: Procedures for compiling, bundling, and debugging standalone desktop executables (.exe) using PyInstaller and Vite.
---

# Desktop App Packager Skill

Use this skill when compiling or troubleshooting standalone desktop applications (`apps/desktop/`).

## 1. Packaging Architecture
- **Frontend Assets**: Built via Vite (`npm run build`) into `apps/web/dist`.
- **Backend API**: Packaged with PyInstaller from `core/api/main.py`.
- **Static Asset Embedding**: Frontend files are bundled into the binary and served via FastAPI StaticFiles.

## 2. Compilation Runbook
```bash
# 1. Build the production React frontend
npm run build

# 2. Build the PyInstaller executable
npm run build:exe
```

## 3. Important Invariants
1. `apps/desktop/build_app.py` must verify `apps/web/dist` exists before calling PyInstaller.
2. In frozen mode (`getattr(sys, 'frozen', False)`), static directory paths must resolve relative to `sys._MEIPASS`.
3. Include `multiprocessing.freeze_support()` at the entry point of `core/api/main.py` for Windows subprocess safety.
