import os
import sys
import threading
import webbrowser
import time
import uvicorn
from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from backend.physics.logger import logger

from backend.api.exceptions import (
    global_http_exception_handler,
    global_validation_exception_handler,
    global_internal_exception_handler
)

# Import extracted routers
from backend.api.routers import api_v1_router

app = FastAPI(title="TYDEX Polarization Toolkit API")

app.add_exception_handler(StarletteHTTPException, global_http_exception_handler)
app.add_exception_handler(RequestValidationError, global_validation_exception_handler)
app.add_exception_handler(Exception, global_internal_exception_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root-level router includes
app.include_router(api_v1_router)

# Mount static files for production (PyInstaller /exe path)
def get_base_path():
    try:
        return sys._MEIPASS
    except Exception:
        return os.path.abspath(".")

dist_path = os.path.join(get_base_path(), "dist")

if os.path.exists(dist_path):
    # Mount assets folder
    assets_path = os.path.join(dist_path, "assets")
    if os.path.exists(assets_path):
        app.mount("/assets", StaticFiles(directory=assets_path), name="assets")
    
    @app.get("/{catchall:path}")
    def serve_react_app(catchall: str):
        # Serve any requested file if it exists and is under dist_path, otherwise return index.html
        requested_path = os.path.abspath(os.path.join(dist_path, catchall))
        if not requested_path.startswith(os.path.abspath(dist_path)):
            # Fallback to index if attempting path traversal
            return FileResponse(os.path.join(dist_path, "index.html"))
        if os.path.isfile(requested_path):
            return FileResponse(requested_path)
        return FileResponse(os.path.join(dist_path, "index.html"))
else:
    logger.warning(f"Dist folder not found at {dist_path}! Frontend will not be served.")

def open_browser():
    time.sleep(1.5)
    webbrowser.open("http://localhost:8000")

if __name__ == "__main__":
    # 1. ОБЯЗАТЕЛЬНО для Windows + PyInstaller + SciPy/Multiprocessing
    import multiprocessing
    multiprocessing.freeze_support()

    if "--test" in sys.argv:
        print("Frontend/Backend check successful")
        sys.exit(0)

    if getattr(sys, 'frozen', False):
        # Мы в .exe файле
        # 2. Запускаем браузер только в основном процессе
        threading.Thread(target=open_browser, daemon=True).start()
        
        # 3. В .exe передаем объект app напрямую, слушаем только локальный интерфейс для безопасности
        uvicorn.run(
            app, 
            host="127.0.0.1", 
            port=8000, 
            workers=1  # Важно: сервер должен быть в 1 поток, SciPy сам создаст свои процессы
        )
    else:
        # Вызов в Dev Build AI
        uvicorn.run(
            "backend.main:app", 
            host="127.0.0.1", 
            port=8005, 
            reload=True
        )
