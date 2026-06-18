import json
import logging
from dataclasses import dataclass, field, asdict, fields
from pathlib import Path
from typing import Self

# Настройка логгера
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).parent
CONFIG_FILE = BASE_DIR / "user_settings.json"
LOCALES_DIR = BASE_DIR / "locales"


@dataclass
class OptimizationWeights:
    """Веса функций потерь для оптимизатора."""
    ellipticity: float = 1.0
    azimuth: float = 1.0
    purity: float = 1.0
    retardation: float = 0.0


@dataclass
class BootstrapConfig:
    """Параметры статистического анализа Монте-Карло."""
    n_iterations: int = 200
    angle_error_deg: float = 0.5
    n_sparse_wavelengths: int = 50


@dataclass
class SolverSettings:
    """Настройки алгоритма дифференциальной эволюции."""
    workers: int = -1
    popsize: int = 20
    tol: float = 1e-3
    polish: bool = True
    seed: int | None = 42


@dataclass
class UISettings:
    """Константы интерфейса и выбор режима отображения графиков."""
    compact_threshold_px: int = 1000
    resize_debounce_px: int = 50
    js_sync_interval_ms: int = 1000
    js_sync_threshold_px: int = 5
    plot_display_mode: str = "auto"
    base_padding_px: int = 8  # Базовый шаг (все отступы кратны 8)
    container_border_radius: int = 4  # Скругление углов
    ui_density: str = "medium"  # "compact", "medium", "spacious"


@dataclass
class QualityThresholds:
    """Пороги оценки качества результатов (Good, Bad)."""
    rms_good: float = 0.005
    rms_bad: float = 0.020

    bw_good: float = 90.0
    bw_bad: float = 70.0

    stab_good: float = 0.005
    stab_bad: float = 0.015

    pur_good: float = 0.010
    pur_bad: float = 0.050

@dataclass
class APISettings:
    """Настройки API сервера."""
    request_timeout_s: int = 120
    health_check_interval_s: int = 30
    max_concurrent_requests: int = 5

@dataclass
class AppConfig:
    """
    Глобальная конфигурация приложения.
    Хранит настройки физики, интерфейса и текущее состояние.
    """
    # --- ЛОКАЛИЗАЦИЯ ---
    language: str = "en"

    # --- ЖЕЛЕЗО ---
    thicknesses_um: list[float] = field(default_factory=lambda: [1229.0, 1229.0, 1229.0])

    # --- ДИАПАЗОНЫ ---
    default_opt_wl_start: float = 160.0
    default_opt_wl_end: float = 170.0
    default_opt_wl_points: int = 15
    default_plot_wl_start: float = 80.0
    default_plot_wl_end: float = 300.0
    default_plot_wl_points: int = 250

    # --- ПАРАМЕТРЫ АНАЛИЗА ---
    bandwidth_threshold: float = 0.05
    target_az_dev: float = 0.5  # Допустимое отклонение азимута ±deg
    target_ell_dev: float = 0.05 # Допустимое отклонение эллиптичности ±
    show_bootstrap_on_run: bool = True
    angle_precision_decimals: int = 3

    # --- СТРУКТУРЫ ---
    bootstrap: BootstrapConfig = field(default_factory=BootstrapConfig)
    solver: SolverSettings = field(default_factory=SolverSettings)
    ui: UISettings = field(default_factory=UISettings)
    api: APISettings = field(default_factory=APISettings)

    # Пресеты весов
    weights_accuracy: OptimizationWeights = field(
        default_factory=lambda: OptimizationWeights(ellipticity=1.0, azimuth=1.0, purity=0.01)
    )
    weights_stability: OptimizationWeights = field(
        default_factory=lambda: OptimizationWeights(ellipticity=0.4, azimuth=0.4, purity=1.0)
    )
    weights_custom: OptimizationWeights = field(
        default_factory=lambda: OptimizationWeights(ellipticity=1.0, azimuth=1.0, purity=1.0)
    )

    # --- СОСТОЯНИЕ (Persistence) ---
    input_az_in: float = 0.0
    input_ell_in: float = 0.0
    input_target_az: float = 0.0
    input_target_ell: float = 1.0
    input_opt_mode: str = "achromatic"
    input_priority: str = "stability"
    last_angles: list[float] = field(default_factory=lambda: [15.0, 15.0, 15.0])

    # --- ПОРОГИ ДЛЯ МЕТРИК ---
    thresholds: QualityThresholds = field(default_factory=QualityThresholds)

    # Внутренние кэши (не сохраняются в JSON)
    _ui_cache: dict[str, str] = field(default_factory=dict, init=False, repr=False)
    _help_cache: str = field(default="", init=False, repr=False)

    def __post_init__(self):
        if not self.thicknesses_um:
            raise ValueError("Thicknesses list cannot be empty.")
        if any(t <= 0 for t in self.thicknesses_um):
            raise ValueError("All thicknesses must be positive values.")
        self.load_locales()

    def load_locales(self) -> None:
        """
        Загружает тексты интерфейса и справку из файлов локализации.
        
        Считывает JSON локализацию интерфейса и Markdown справку 
        из папки `locales/<language>/`. При возникновении ошибки 
        чтения записывает сообщение в конфигурационный логгер.
        """
        lang_path = LOCALES_DIR / self.language
        ui_file = lang_path / "ui.json"

        if ui_file.exists():
            try:
                self._ui_cache = json.loads(ui_file.read_text(encoding="utf-8"))
            except Exception as e:
                logger.error(f"Failed to load UI locales: {e}")

        help_file = lang_path / "help.md"
        if help_file.exists():
            self._help_cache = help_file.read_text(encoding="utf-8")

    def set_language(self, lang: str) -> None:
        """
        Смена языка приложения с немедленной полным обновлением кэша переводов букв/текстов.

        Parameters
        ----------
        lang : str
            Код нового языка ('en', 'ru', 'zh' и т.д.).
        """
        if lang in ["en", "ru", "zh"]:
            self.language = lang
            self.load_locales()
            logger.info(f"Language changed to: {lang}")

    def get_text(self, key: str) -> str:
        """
        Возвращает текстовое значение ключа из загруженной локализации интерфейса.

        Parameters
        ----------
        key : str
            Ключ текстовой строки для поиска в словаре.

        Returns
        -------
        str
            Локализованная текстовая строка. Если ключ не найден, вернет `[key]`.
        """
        return self._ui_cache.get(key, f"[{key}]")

    def get_weights(self, priority: str = "stability") -> OptimizationWeights:
        """
        Возвращает оптимизационные веса по заданному уровню приоритета.

        Parameters
        ----------
        priority : str, optional
            Имя предустановки приоритетов ("accuracy", "stability" или "custom"). 
            По умолчанию "stability".

        Returns
        -------
        OptimizationWeights
            Объект весов целевой функции, извлеченный из параметров (конфига).
        """
        return {
            "accuracy": self.weights_accuracy,
            "stability": self.weights_stability
        }.get(priority, self.weights_custom)

    def save_to_file(self) -> None:
        """
        Сериализует текущее состояние конфигурации и сохраняет его в файл JSON.

        Приватные свойства (начинающиеся с "_") игнорируются при сериализации.
        В случае ошибки ввода-вывода (IO) сообщение записывается в лог.
        """
        try:
            data = asdict(self)
            # Удаляем приватные поля кэша
            for key in list(data.keys()):
                if key.startswith('_'):
                    data.pop(key)

            CONFIG_FILE.write_text(
                json.dumps(data, indent=4, ensure_ascii=False),
                encoding="utf-8"
            )
        except Exception as e:
            logger.error(f"Save config failed: {e}")

    @classmethod
    def load_from_file(cls) -> "AppConfig":
        """
        Фабричный метод, загружает и десериализует конфигурацию AppConfig из файла.

        Если конфигурационный JSON файл не существует, возвращается
        конфигурация по умолчанию.

        Returns
        -------
        AppConfig
            Загруженная или дефолтная конфигурация приложения.
        """
        config = cls()
        if not CONFIG_FILE.exists():
            return config

        try:
            data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            for f in fields(cls):
                if f.name in data and not f.name.startswith('_'):
                    val = data[f.name]

                    # Специальная обработка вложенных объектов
                    if f.name == "bootstrap":
                        config.bootstrap = BootstrapConfig(**val)
                    elif f.name == "solver":
                        config.solver = SolverSettings(**val)
                    elif f.name == "ui":
                        config.ui = UISettings(**val)
                    elif f.name == "api":
                        config.api = APISettings(**val)
                    elif f.name == "thresholds":  # <--- ДОБАВЛЕНО
                        config.thresholds = QualityThresholds(**val)
                    elif "weights_" in f.name:
                        setattr(config, f.name, OptimizationWeights(**val))
                    else:
                        setattr(config, f.name, val)

            config.load_locales()
        except Exception as e:
            logger.warning(f"Load config failed: {e}")

        return config

    def reset_to_defaults(self) -> None:
        """
        Сбрасывает все конфигурационные параметры до заводских (по умолчанию)
        и автоматически сохраняет изменения в файл.
        """
        default_config = AppConfig()
        for f in fields(self):
            if not f.name.startswith('_'):
                setattr(self, f.name, getattr(default_config, f.name))
        self.save_to_file()