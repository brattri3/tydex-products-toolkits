import os
import re
import glob
import numpy as np
from scipy.optimize import minimize
import matplotlib.pyplot as plt

class TDSSignalProcessor:
    """ Утилита для обработки сигналов во временной области (TD) и перевода в частотную (FD) """
    @staticmethod
    def load_td_file(filepath):
        # Предполагаем стандартный 2-колоночный формат: время (ps), амплитуда
        data = np.loadtxt(filepath)
        time_ps, e_field = data[:, 0], data[:, 1]
        return time_ps, e_field

    @staticmethod
    def compute_spectrum(time_ps, e_field):
        dt = np.mean(np.diff(time_ps))
        freqs_THz = np.fft.rfftfreq(len(time_ps), d=dt)
        spectrum = np.fft.rfft(e_field)
        return freqs_THz, spectrum

class MuellerAttenuatorModel:
    """ 
    Физическая модель аттенюатора на базе матриц Мюллера.
    Работает с вектором Стокса S = [I, Q, U, V], описывает любую поляризацию (в т.ч. частично поляризованный свет).
    """
    def __init__(self, Tp=1.0, Ts=0.0):
        self.Tp = Tp # Максимальное пропускание по интенсивности (параллельно оси)
        self.Ts = Ts # Минимальное пропускание по интенсивности (перпендикулярно оси, утечка)

    def _polarizer_matrix(self):
        m00 = (self.Tp + self.Ts) / 2
        m01 = (self.Tp - self.Ts) / 2
        m22 = np.sqrt(self.Tp * self.Ts)
        return np.array([
            [m00, m01, 0, 0],
            [m01, m00, 0, 0],
            [0, 0, m22, 0],
            [0, 0, 0, m22]
        ])

    def rotation_matrix(self, theta_deg):
        th = np.deg2rad(theta_deg * 2) # Угол удваивается для вектора Стокса!
        c_th, s_th = np.cos(th), np.sin(th)
        R = np.eye(4)
        R[1,1] = c_th
        R[1,2] = s_th
        R[2,1] = -s_th
        R[2,2] = c_th
        return R

    def rotated_polarizer(self, theta_deg):
        R_inv = self.rotation_matrix(-theta_deg)
        R = self.rotation_matrix(theta_deg)
        M = self._polarizer_matrix()
        return R_inv @ M @ R

    def forward(self, S_in, alpha1, alpha2):
        """ Прямая задача: рассчитывает выходной Вектор Стокса """
        M1 = self.rotated_polarizer(alpha1)
        M2 = self.rotated_polarizer(alpha2)
        S_out = M2 @ M1 @ S_in
        return S_out

    def inverse(self, S_in, target_intensity, target_azimuth):
        """ 
        Обратная задача: подбор углов для достижения target_intensity с заданным target_azimuth (азимутом поляризации).
        Так как выходная поляризация жестко задается последним поляризатором, то alpha2 = target_azimuth.
        Остается подобрать alpha1.
        """
        I_in = S_in[0]
        alpha2 = target_azimuth
        
        def error_func(angle):
            alpha1 = angle[0]
            S_out = self.forward(S_in, alpha1, alpha2)
            I_out = S_out[0]
            # Ошибка по необходимому пропусканию (target_intensity - это коэффициент от 0 до 1)
            return (I_out / I_in - target_intensity)**2

        # Ищем минимум с начального угла 45 градусов
        res = minimize(error_func, x0=[45.0], bounds=[(-90, 90)])
        if res.success:
            return res.x[0], alpha2
        else:
            raise ValueError("Не удалось разрешить обратную задачу. Ослабление вне доступного диапазона.")

class THzAttenuatorCalibrator:
    def __init__(self, data_folder):
        self.data_folder = data_folder
        self.dark_spectrum = None
        self.bg_spectra = {}
        self.sample_spectra = {} # Формат: angle -> spectrum
        self.freqs = None
        
    def parse_and_process(self):
        """ Парсинг имен файлов и FFT преобразование """
        # Ищем файл dark (непрозрачная преграда)
        dark_files = glob.glob(os.path.join(self.data_folder, '*dark*.txt'))
        if dark_files:
            t, e = TDSSignalProcessor.load_td_file(dark_files[0])
            self.freqs, self.dark_spectrum = TDSSignalProcessor.compute_spectrum(t, e)
        else:
            self.dark_spectrum = 0 # Без учета шума, если нет dark

        # Ищем BG файлы по маске "bg1.txt", "bg2.txt" и т.д.
        bg_files = glob.glob(os.path.join(self.data_folder, 'bg*.txt'))
        for f in bg_files:
            name = os.path.basename(f)
            bg_id = re.search(r'bg(\d+)', name).group(1)
            t, e = TDSSignalProcessor.load_td_file(f)
            _, spec = TDSSignalProcessor.compute_spectrum(t, e)
            self.bg_spectra[bg_id] = spec

        # Ищем файли измерений, паттерн угла и bg, напр., "0_bg1.txt", "-90_bg3.txt"
        sample_files = glob.glob(os.path.join(self.data_folder, '*_bg*.txt'))
        
        # Регулярное выражение для извлечения (Угол) и (ID BG)
        pattern = re.compile(r'(-?\d+\.?\d*)_bg(\d+)')
        
        for f in sample_files:
            name = os.path.basename(f)
            match = pattern.search(name)
            if not match: continue
            
            angle_str, bg_id = match.groups()
            angle = float(angle_str)
            
            t, e = TDSSignalProcessor.load_td_file(f)
            _, spec = TDSSignalProcessor.compute_spectrum(t, e)
            
            bg_spec = self.bg_spectra.get(bg_id)
            if bg_spec is None:
                print(f"Внимание: не найден {bg_id} для файла {f}")
                continue
                
            # Расчет пропускания по мощности/интенсивности = |E_sample - E_dark|^2 / |E_bg - E_dark|^2 
            T_power = np.abs(spec - self.dark_spectrum)**2 / np.abs(bg_spec - self.dark_spectrum)**2
            self.sample_spectra[angle] = T_power

    def extract_calibration_curve(self, freq_target, freq_bandwidth=0.1):
        """ Вытаскивает калибровочную кривую T(angle) для заданного частотного окна (в ТГц) """
        mask = (self.freqs >= freq_target - freq_bandwidth/2) & (self.freqs <= freq_target + freq_bandwidth/2)
        
        angles = []
        transmissions = []
        for angle, T_power_array in sorted(self.sample_spectra.items()):
            mean_T = np.mean(T_power_array[mask])
            angles.append(angle)
            transmissions.append(mean_T)
            
        return np.array(angles), np.array(transmissions)
        
    def fit_physical_parameters(self, angles, transmissions):
        """ Аппроксимация для получения Tp и Ts (intrinsic params решеток) """
        # Идеальная функция для линейно поляризованного света на входе,
        # P1 вращается, P2 фиксирован. T(theta) = Tp^2 * np.cos(theta)^2 + Ts^2 * np.sin(theta)^2 (упрощенно)
        # Для Мюллеровской модели мы можем просто собрать оптимизатор прямой задачи
        
        S_in = np.array([1, 1, 0, 0]) # Предполагаем идеал. гор. линейную поляризацию при калибровке (от TDS)
        
        def error_params(params):
            Tp, Ts = params[0], params[1]
            if Tp < 0 or Ts < 0 or Ts > Tp: return np.inf
            
            model = MuellerAttenuatorModel(Tp=Tp, Ts=Ts)
            err = 0
            for i, a1 in enumerate(angles):
                S_out = model.forward(S_in, alpha1=a1, alpha2=0) # В установке Tydex второй обычно в нуле
                I_out = S_out[0]
                err += (I_out - transmissions[i])**2
            return err
            
        # Tp по идее должно быть sqrt(max_transmission), Ts = sqrt(min_transmission)
        # потому что T_overall ~ Tp * Tp, если оба стоят соосно (alpha1=0, alpha2=0)
        p0 = [np.sqrt(np.max(transmissions)), np.sqrt(np.min(transmissions))]
        res = minimize(error_params, x0=p0, method='Nelder-Mead')
        
        return res.x[0], res.x[1]

# --- Пример запуска скрипта ---
if __name__ == "__main__":
    # 1. Пусть у нас есть папка 'data_tds' с файлами
    folder_path = "data_tds" 
    
    # Мы пропускаем реальное исполнение, так как папки нет, но оставляем шаблон для пользователя:
    if os.path.exists(folder_path):
        calibrator = THzAttenuatorCalibrator(folder_path)
        calibrator.parse_and_process()
        
        # Получаем данные на частоте 1.0 ТГц (с учетом полосы 0.2 ТГц)
        angles, T_exp = calibrator.extract_calibration_curve(freq_target=1.0, freq_bandwidth=0.2)
        
        # Аппроксимируем параметры поляризаторов по нашим калибровочным TDS данным
        Tp_extracted, Ts_extracted = calibrator.fit_physical_parameters(angles, T_exp)
        print(f"Экстрагированные параметры: Пропускание Tp={Tp_extracted:.4f}, Утечка Ts={Ts_extracted:.6f}")
        
        model = MuellerAttenuatorModel(Tp=Tp_extracted, Ts=Ts_extracted)
    else:
        print(f"Папка {folder_path} не найдена. Демонстрируем работу на моковых параметрах.")
        # Моделируем, как будто мы уже извлекли параметры
        Tp_extracted, Ts_extracted = 0.9, 0.01 
        model = MuellerAttenuatorModel(Tp=Tp_extracted, Ts=Ts_extracted)


    # ==========================
    # РЕШЕНИЕ ПОЛЬЗОВАТЕЛЬСКИХ ЗАДАЧ НА БАЗЕ МОДЕЛИ
    # ==========================
    
    # A. ВХОД ДЕПОЛЯРИЗОВАН (Unpolarized / Depolarized)
    S_unpol = np.array([1.0, 0, 0, 0]) 
    
    # Пользователь хочет: 
    # Ослабление (Пропускание) = 0.2 (20% интенсивности)
    # Выходная поляризация = Линейная под углом 30 градусов
    target_T = 0.2 
    target_azimuth = 30.0 
    
    a1, a2 = model.inverse(S_unpol, target_intensity=target_T, target_azimuth=target_azimuth)
    
    print("\n--- Задача (Вход: Деполяризованный свет) ---")
    print(f"Цель: T={target_T}, Азимут={target_azimuth}°")
    print(f"Рассчитанные углы: Угол P1 = {a1:.2f}°, Угол P2 = {a2:.2f}°")
    
    # Проверка прямой задачей:
    S_check = model.forward(S_unpol, a1, a2)
    print(f"Проверка: Фактическое T = {S_check[0]:.4f}, S_out = {np.round(S_check,4)}")
    
    # B. ВХОД ЧАСТИЧНО ПОЛЯРИЗОВАН / ЭЛЛИПТИЧНЫЙ 
    # (Например: интенсивность 1, горизонтальная линейная компонента 0.5, круговая 0.5)
    S_elliptical = np.array([1.0, 0.5, 0, 0.5])
    
    a1_el, a2_el = model.inverse(S_elliptical, target_intensity=0.1, target_azimuth=-45.0)
    print("\n--- Задача (Вход: Эллиптический частично поляризованный свет) ---")
    print(f"Цель: T=0.1, Азимут=-45°")
    print(f"Рассчитанные углы: Угол P1 = {a1_el:.2f}°, Угол P2 = {a2_el:.2f}°")
