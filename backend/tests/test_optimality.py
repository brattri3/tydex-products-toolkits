import numpy as np
import pytest

from backend.physics.engine import PolarizationEngine
from backend.physics.config import AppConfig
from backend.physics.stokes import jones_to_stokes, create_jones_vector
from backend.physics.analysis.metrics import get_state_at_wavelength

@pytest.mark.parametrize("priority", ["accuracy", "stability", "custom"])
def test_optimality_monochromatic(priority):
    """
    Тест проверяет оптимальность подобранных углов в монохроматическом режиме.
    Запускает оптимизацию и бутстрап анализ достижимости (10000 случайных точек).
    Затем подсчитывает, сколько случайных точек оказались ближе к целевой поляризации 
    в пространстве сферы Пуанкаре, чем точка, найденная оптимизатором.
    
    Начальная поляризация: эллиптичность 1, азимут 0
    Целевая поляризация: эллиптичность -1, азимут 0
    """
    config = AppConfig()
    engine = PolarizationEngine(config)
    
    az_in = 0.0
    ell_in = 1.0
    target_az = 0.0
    target_ell = -1.0
    
    # 5 длин волн в диапазоне от 120 до 180 мкм
    wavelengths = np.linspace(120, 180, 5)
    n_bootstrap_points = 10000
    
    # Целевой вектор Стокса
    target_jones = create_jones_vector(target_az, target_ell)
    target_stokes = jones_to_stokes(np.array([target_jones]))[0]
    target_s = target_stokes[1:]  # (S1, S2, S3)
    
    weights = {'ell': 1.0, 'az': 1.0, 'purity': 1.0} if priority == "custom" else None
    
    report = [f"=== Отчет по оптимальности (priority={priority}) ==="]
    report.append(f"Входная поляризация: азимут = {az_in}, эллиптичность = {ell_in}")
    report.append(f"Целевая поляризация: азимут = {target_az}, эллиптичность = {target_ell}")
    report.append("")
    report.append(f"{'Длина волны (мкм)':<20} | {'Точек лучше цели':<18} | {'Дист. (оптимизатор)':<22} | {'Мин. дист. (рандом)':<22}")
    report.append("-" * 90)
    
    total_failures = 0

    for wl in wavelengths:
        # 1. Запуск оптимизации
        result = engine.run_inverse_task(
            target_az=target_az,
            target_ell=target_ell,
            az_in=az_in,
            ell_in=ell_in,
            wl_start=float(wl),
            wl_end=float(wl),
            priority=priority,
            opt_mode="mono",
            with_bootstrap=False,
            weights=weights
        )
        
        # 2. Получение облака достижимости
        cloud_stokes = engine.calculate_reachability(
            az_in=az_in,
            ell_in=ell_in,
            wavelength_um=float(wl),
            n_samples=n_bootstrap_points
        )
        
        # 3. Получение Стокса для найденных оптимальных углов
        opt_jones = get_state_at_wavelength(result.angles, result.task, wl)
        opt_stokes_exact = jones_to_stokes(np.array([opt_jones]))[0]
        opt_s = opt_stokes_exact[1:]
        
        # 4. Вычисление расстояний в пространстве Стокса до цели
        dist_opt = float(np.linalg.norm(opt_s - target_s))
        
        cloud_s = cloud_stokes[:, 1:]
        dist_cloud = np.linalg.norm(cloud_s - target_s, axis=1)
        
        # 5. Проверка: сколько точек лучше оптимизированной?
        better_points = int(np.sum(dist_cloud < (dist_opt - 1e-4)))
        best_rnd_dist = float(np.min(dist_cloud))
        
        # Добавляем строку в отчет
        report.append(f"{wl:<20.2f} | {better_points:<18} | {dist_opt:<22.6f} | {best_rnd_dist:<22.6f}")

        if better_points > 0:
            total_failures += 1
            
    # Печатаем весь отчет перед завершением теста
    print("\n" + "\n".join(report))
    
    # 6. Утверждаем, что проблем не возникло
    if total_failures > 0:
        pytest.fail(f"Тест оптимальности не пройден на {total_failures} длин волн. См. отчет выше.")

