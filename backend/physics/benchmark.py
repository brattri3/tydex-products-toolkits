import time
import numpy as np
from typing import Dict, Any
from backend.physics.engine import PolarizationEngine
from backend.physics.config import AppConfig

def benchmark_engine():
    """
    Бенчмарк производительности физического ядра (Мульти-агентный подход).
    
    Роли: 
    - Physics Expert (Алгоритмы)
    - QA Tester (Метрики)
    - Architect (Интеграция)

    Выполняет прогон прямой и обратной задачи для измерения среднего времени 
    и оценки совместимости с режимом реального времени (>20 FPS).
    """
    # 1. Инициализация (Architect)
    config = AppConfig()  # Базовый конфиг
    engine = PolarizationEngine(config)
    
    print("--- TYDEX Polarization Core Benchmark ---")
    print(f"NumPy Version: {np.__version__}")
    
    # 2. Прямая задача (Forward Task) - Physics Expert
    # Это чистая векторизация, должна быть очень быстрой (<10ms)
    print("\n[1] Прямая задача (Forward Task):")
    angles = np.array([45.0, 22.5, 90.0, 10.0])
    
    start_time = time.perf_counter()
    iterations = 100
    for _ in range(iterations):
        engine.run_direct_task(
            angles_deg=angles,
            az_in=0, ell_in=0,
            wl_start=160, wl_end=200,
            opt_mode="achromatic"
        )
    end_time = time.perf_counter()
    
    avg_forward = (end_time - start_time) / iterations * 1000
    print(f"  - Среднее время (achromatic, 100 pts): {avg_forward:.2f} ms")
    print(f"  - Пропускная способность: {iterations / (end_time - start_time):.1f} ops/sec")

    # 3. Обратная задача (Inverse Task) - Physics Expert & QA
    # Здесь используется дифференциальная эволюция (Differential Evolution)
    # Это тяжелая операция, зависит от CPU ядер.
    print("\n[2] Обратная задача (Inverse Task):")
    
    start_time = time.perf_counter()
    engine.run_inverse_task(
        target_az=45.0, target_ell=0.0,
        az_in=0, ell_in=0,
        wl_start=160, wl_end=200,
        opt_mode="achromatic",
        priority="stability"
    )
    end_time = time.perf_counter()
    
    print(f"  - Время подбора углов (Global Opt): {end_time - start_time:.3f} sec")

    # 4. Проверка Real-time готовности (QA Tester)
    # Для real-time нам нужно < 50ms на кадр (20 FPS)
    is_rt_ready = avg_forward < 50.0
    status = "PASSED" if is_rt_ready else "FAILED"
    print(f"\n[3] QA Status (Real-time compatibility < 50ms): {status}")

if __name__ == "__main__":
    benchmark_engine()
