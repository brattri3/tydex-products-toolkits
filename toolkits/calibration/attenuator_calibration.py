import numpy as np
from scipy.optimize import minimize


class THzAttenuator:
    def __init__(self, tp_spectrum=1.0, ts_spectrum=0.0):
        """
        Класс для моделирования ТГц аттенюатора на базе двух сеточных поляризаторов.
        tp_spectrum - пропускание параллельно осям пропускания решетки
        ts_spectrum - пропускание перпендикулярно (утечка, extinction)
        """
        self.tp = tp_spectrum
        self.ts = ts_spectrum

    def jones_matrix(self, theta_deg):
        """Матрица Джонса неидеального поляризатора под углом theta"""
        th = np.deg2rad(theta_deg)
        c, s = np.cos(th), np.sin(th)
        R = np.array(
            [
                [c, -s],  # Матрица поворота
                [s, c],
            ]
        )
        R_inv = np.array([[c, s], [-s, c]])
        J = np.array([[self.tp, 0], [0, self.ts]])
        return R @ J @ R_inv

    def propagate(self, E_in, alpha1_deg, alpha2_deg):
        """Распространение поля E_in через два поляризатора"""
        E_in = np.asarray(E_in, dtype=complex)
        J1 = self.jones_matrix(alpha1_deg)
        J2 = self.jones_matrix(alpha2_deg)
        return J2 @ J1 @ E_in

    def calculate_angles(self, E_in, target_transmission, output_angle=0.0):
        """
        Рассчитываем угол первого поляризатора, если второй зафиксирован на output_angle.
        target_transmission - требуемое амплитудное пропускание системы (от 0 до 1).
        """
        E_in = np.asarray(E_in, dtype=complex)
        target_amp = np.linalg.norm(E_in) * target_transmission

        def objective(alpha1):
            E_out = self.propagate(E_in, alpha1[0], output_angle)
            out_amp = np.linalg.norm(E_out)
            return (out_amp - target_amp) ** 2

        res = minimize(objective, x0=[45.0], bounds=[(0, 90)])
        if res.success:
            return res.x[0], output_angle
        else:
            raise ValueError("Оптимизация не сошлась. Возможно, задано нереализуемое ослабление.")


if __name__ == "__main__":
    # Пример использования
    attenuator = THzAttenuator(tp_spectrum=0.95, ts_spectrum=0.01)  # Реалистичные параметры решетки

    # Сценарий 1: Горизонтально поляризованный свет на входе
    E_in_horiz = np.array([1.0, 0.0])

    # Хотим ослабить амплитуду в 2 раза (T=0.5) с сохранением горизонтальной поляризации на выходе
    a1, a2 = attenuator.calculate_angles(E_in_horiz, target_transmission=0.5, output_angle=0.0)
    print("--- Сценарий 1: Горизонтальный вход ---")
    print(f"Для ослабления в 2 раза: Угол 1-го = {a1:.2f}°, Угол 2-го = {a2:.2f}°")

    # Сценарий 2: Эллиптически поляризованный свет на входе (например, после неидеального источника)
    # Ex = 1.0, Ey = 0.5 * exp(i * pi/4)
    E_in_elliptical = np.array([1.0, 0.5 * np.exp(1j * np.pi / 4)])

    try:
        a1_el, a2_el = attenuator.calculate_angles(
            E_in_elliptical, target_transmission=0.5, output_angle=0.0
        )
        print("\n--- Сценарий 2: Эллиптический вход ---")
        print(
            f"Для ослабления амплитуды в 2 раза: Угол 1-го = {a1_el:.2f}°, Угол 2-го = {a2_el:.2f}°"
        )
    except ValueError as e:
        print("Ошибка:", e)
