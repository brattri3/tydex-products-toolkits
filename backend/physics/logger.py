import logging
import os
import sys
import time
from functools import wraps
from pathlib import Path

# Базовая конфигурация
log_formatter = logging.Formatter(
    "[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s", datefmt="%H:%M:%S"
)

# Создаем корневой логгер
logger = logging.getLogger("polarization")
logger.setLevel(logging.INFO)

# Console handler
console_handler = logging.StreamHandler(sys.stdout)
console_handler.setFormatter(log_formatter)
logger.addHandler(console_handler)

# File handler for .exe
if getattr(sys, "frozen", False):
    app_name = "tydex_polarization_toolkit"
    if sys.platform == "win32":
        log_dir = Path(os.path.expandvars(r"%APPDATA%")) / app_name
    elif sys.platform == "darwin":
        log_dir = Path(os.path.expanduser("~/Library/Application Support")) / app_name
    else:
        log_dir = Path(os.path.expanduser(f"~/.{app_name}"))

    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / "app.log"

    file_handler = logging.FileHandler(str(log_file), encoding="utf-8")
    file_handler.setFormatter(log_formatter)
    logger.addHandler(file_handler)
    logger.info(f"File logging initialized at: {log_file}")


def log_execution_time(func):
    """
    Декоратор для замера времени выполнения функций физического ядра.

    Позволяет профилировать функции, выводя в лог (logger.info)
    время их выполнения в секундах.

    Parameters
    ----------
    func : Callable
        Оборачиваемая функция.

    Returns
    -------
    Callable
        Декорированная функция, возвращающая результат исходной.
    """

    @wraps(func)
    def wrapper(*args, **kwargs):
        start_time = time.perf_counter()
        result = func(*args, **kwargs)
        end_time = time.perf_counter()
        duration = end_time - start_time
        logger.info(f"Execution {func.__name__} took {duration:.4f}s")
        return result

    return wrapper
