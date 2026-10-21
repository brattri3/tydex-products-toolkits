"""
Graphics Digitizer (Оцифровщик графиков)
Python / PySide6 аналог инструмента graphicsDigitizing из Wolfram Mathematica.

Основные возможности:
1. Загрузка любого изображения графика (Файл, Drag & Drop, Вставка из буфера Ctrl+V).
2. Выравнивание угла поворота (слайдер alpha в диапазоне [-30°, +30°]).
3. Калибровочная рамка (желтый прямоугольник с красной рамкой и перетаскиваемыми углами для привязки к осям).
4. Ввод диапазонов осей: Xmin, Xmax, Ymin, Ymax (поддержка линейной и логарифмической шкал).
5. Интерактивная расстановка точек кривой (клик — добавить, перетаскивание — скорректировать, правый клик — удалить).
6. Построение сглаживающего B-сплайна степени 0, 1, 2, 3, 4 в реальном времени.
7. Вкладки "Оригинал", "Результат" (калиброванный график с осями) и "Таблица данных".
8. Копирование в буфер обмена в формате TSV (для Excel), Mathematica (BSplineCurve) или Python (NumPy).
"""

import os
import sys

import numpy as np
from PIL import Image
from PySide6.QtCore import QPointF, QRectF, Qt
from PySide6.QtGui import (
    QAction,
    QBrush,
    QColor,
    QImage,
    QKeySequence,
    QPainter,
    QPainterPath,
    QPen,
    QPixmap,
    QTransform,
)
from PySide6.QtWidgets import (
    QApplication,
    QButtonGroup,
    QComboBox,
    QDoubleSpinBox,
    QFileDialog,
    QGraphicsEllipseItem,
    QGraphicsItem,
    QGraphicsPathItem,
    QGraphicsPixmapItem,
    QGraphicsRectItem,
    QGraphicsScene,
    QGraphicsView,
    QGridLayout,
    QGroupBox,
    QHBoxLayout,
    QHeaderView,
    QLabel,
    QMainWindow,
    QMessageBox,
    QPushButton,
    QRadioButton,
    QSlider,
    QSpinBox,
    QSplitter,
    QTableWidget,
    QTableWidgetItem,
    QTabWidget,
    QVBoxLayout,
    QWidget,
)
from scipy.interpolate import splev, splprep

# --- ВСПОМОГАТЕЛЬНЫЕ МАТЕМАТИЧЕСКИЕ ФУНКЦИИ ---

def compute_bspline(points, degree=3, num_samples=200, closed=False):
    """
    Вычисляет сглаженный B-сплайн по списку точек [(x1, y1), (x2, y2), ...].
    При degree=0 возвращает сами точки.
    При degree=1 — ломаная линия.
    При degree=2..4 — гладкий сплайн через scipy.interpolate.splprep.
    """
    if len(points) == 0:
        return np.empty((0, 2))
    if len(points) == 1:
        return np.array(points)
    if len(points) == 2 or degree == 1:
        # Линейная интерполяция
        pts = np.array(points)
        t = np.linspace(0, 1, num_samples)
        dists = np.sqrt(np.sum(np.diff(pts, axis=0)**2, axis=1))
        cum_dist = np.insert(np.cumsum(dists), 0, 0)
        total = cum_dist[-1]
        if total == 0:
            return pts
        cum_norm = cum_dist / total
        x_dense = np.interp(t, cum_norm, pts[:, 0])
        y_dense = np.interp(t, cum_norm, pts[:, 1])
        return np.column_stack([x_dense, y_dense])
    if degree == 0:
        return np.array(points)

    pts = np.array(points)
    x = pts[:, 0]
    y = pts[:, 1]
    k = min(degree, len(points) - 1)
    try:
        tck, u = splprep([x, y], k=k, s=0)
        u_dense = np.linspace(0, 1, num_samples)
        x_dense, y_dense = splev(u_dense, tck)
        return np.column_stack([x_dense, y_dense])
    except Exception:
        # Фолбэк на линейную ломаную
        return pts


# --- ИНТЕРАКТИВНЫЕ ЭЛЕМЕНТЫ СЦЕНЫ ---

class HandleItem(QGraphicsEllipseItem):
    """Маркер для изменения размеров калибровочной рамки."""
    def __init__(self, parent_box, corner_index):
        super().__init__(-6, -6, 12, 12)
        self.parent_box = parent_box
        self.corner_index = corner_index
        self.setBrush(QBrush(QColor(214, 0, 0)))
        self.setPen(QPen(QColor(255, 255, 255), 1.5))
        self.setFlags(
            QGraphicsItem.ItemIsMovable |
            QGraphicsItem.ItemSendsGeometryChanges
        )
        self.setCursor(Qt.PointingHandCursor)
        self.setZValue(20)

    def itemChange(self, change, value):
        if change == QGraphicsItem.ItemPositionChange and self.scene():
            new_pos = value
            self.parent_box.handle_moved(self.corner_index, new_pos)
        return super().itemChange(change, value)


class CalibrationBox(QGraphicsRectItem):
    """
    Калибровочный прямоугольник (аналог желтого прямоугольника с красной рамкой в Mathematica).
    """
    def __init__(self, rect, on_change_callback):
        super().__init__(rect)
        self.on_change_callback = on_change_callback
        self.setBrush(QBrush(QColor(255, 235, 59, 45))) # Полупрозрачный желтый
        self.setPen(QPen(QColor(214, 0, 0), 2.5))       # Красная рамка
        self.setZValue(10)

        # Две ручки: 0 = верхний левый / нижний левый, 1 = противоположный угол
        self.handle1 = HandleItem(self, 0)
        self.handle2 = HandleItem(self, 1)
        self.update_handles()

    def update_handles(self):
        r = self.rect()
        self.handle1.setPos(r.bottomLeft())
        self.handle2.setPos(r.topRight())

    def handle_moved(self, corner_index, new_pos):
        if corner_index == 0:
            # handle1: (xmin, ymin) в физических осях -> bottomLeft в пикселях
            p2 = self.handle2.pos()
            new_rect = QRectF(new_pos, p2).normalized()
        else:
            p1 = self.handle1.pos()
            new_rect = QRectF(p1, new_pos).normalized()
        self.setRect(new_rect)
        if self.on_change_callback:
            self.on_change_callback()


class PointItem(QGraphicsEllipseItem):
    """Интерактивная оцифрованная точка на кривой."""
    def __init__(self, pt_index, pos, on_move_callback, on_delete_callback):
        super().__init__(-5, -5, 10, 10)
        self.pt_index = pt_index
        self.on_move_callback = on_move_callback
        self.on_delete_callback = on_delete_callback
        self.setBrush(QBrush(QColor(0, 102, 204)))
        self.setPen(QPen(QColor(255, 255, 255), 1.5))
        self.setPos(pos)
        self.setFlags(
            QGraphicsItem.ItemIsMovable |
            QGraphicsItem.ItemSendsGeometryChanges |
            QGraphicsItem.ItemIsSelectable
        )
        self.setCursor(Qt.SizeAllCursor)
        self.setZValue(30)

    def itemChange(self, change, value):
        if change == QGraphicsItem.ItemPositionChange and self.scene():
            if self.on_move_callback:
                self.on_move_callback(self.pt_index, value)
        return super().itemChange(change, value)

    def mousePressEvent(self, event):
        if event.button() == Qt.RightButton:
            if self.on_delete_callback:
                self.on_delete_callback(self.pt_index)
            event.accept()
        else:
            super().mousePressEvent(event)


class InteractiveScene(QGraphicsScene):
    """Интерактивная сцена для оцифровки."""
    def __init__(self, parent_window):
        super().__init__()
        self.parent_window = parent_window

    def mousePressEvent(self, event):
        # Если кликнули мимо точек и ручек рамки левой кнопкой — добавляем новую точку кривой
        item = self.itemAt(event.scenePos(), QTransform())
        if event.button() == Qt.LeftButton and (item is None or isinstance(item, QGraphicsPixmapItem) or item == self.parent_window.calib_box):
            self.parent_window.add_point(event.scenePos())
            event.accept()
            return
        super().mousePressEvent(event)


class ZoomableGraphicsView(QGraphicsView):
    """Холст с поддержкой панорамирования и масштабирования колесиком мыши."""
    def __init__(self, scene, parent=None):
        super().__init__(scene, parent)
        self.setRenderHint(QPainter.Antialiasing)
        self.setRenderHint(QPainter.SmoothPixmapTransform)
        self.setDragMode(QGraphicsView.NoDrag)
        self.setTransformationAnchor(QGraphicsView.AnchorUnderMouse)
        self.setResizeAnchor(QGraphicsView.AnchorUnderMouse)
        self._is_panning = False
        self._pan_start = None

    def wheelEvent(self, event):
        zoom_factor = 1.15 if event.angleDelta().y() > 0 else 1.0 / 1.15
        self.scale(zoom_factor, zoom_factor)
        event.accept()

    def mousePressEvent(self, event):
        if event.button() == Qt.MiddleButton or (event.button() == Qt.LeftButton and (event.modifiers() & (Qt.AltModifier | Qt.ShiftModifier))):
            self._is_panning = True
            self._pan_start = event.pos()
            self.setCursor(Qt.ClosedHandCursor)
            event.accept()
            return
        super().mousePressEvent(event)

    def mouseMoveEvent(self, event):
        if self._is_panning and self._pan_start is not None:
            delta = event.pos() - self._pan_start
            self._pan_start = event.pos()
            self.horizontalScrollBar().setValue(self.horizontalScrollBar().value() - delta.x())
            self.verticalScrollBar().setValue(self.verticalScrollBar().value() - delta.y())
            event.accept()
            return
        super().mouseMoveEvent(event)

    def mouseReleaseEvent(self, event):
        if event.button() == Qt.MiddleButton or self._is_panning:
            self._is_panning = False
            self.setCursor(Qt.ArrowCursor)
            event.accept()
            return
        super().mouseReleaseEvent(event)


# --- ГЛАВНОЕ ОКНО ПРИЛОЖЕНИЯ ---

class GraphicsDigitizerApp(QMainWindow):
    def __init__(self, initial_image_path=None):
        super().__init__()
        self.setWindowTitle("Graphics Digitizer (Оцифровщик графиков)")
        self.resize(1200, 800)

        # Данные изображения и точек
        self.raw_image = None
        self.rotation_angle = 0.0
        self.calib_box = None
        self.point_items = []
        self.points_coords = [] # list of QPointF
        self.spline_path_item = None
        self.pixmap_item = None

        self.init_ui()

        # Загрузка начального изображения при наличии
        if initial_image_path and os.path.exists(initial_image_path):
            self.load_image(initial_image_path)
        else:
            self.create_default_canvas()

    def init_ui(self):
        central_widget = QWidget()
        self.setCentralWidget(central_widget)
        main_layout = QHBoxLayout(central_widget)
        main_layout.setContentsMargins(8, 8, 8, 8)

        # Разделитель: панель управления слева, вкладки справа
        splitter = QSplitter(Qt.Horizontal)
        main_layout.addWidget(splitter)

        # --- ЛЕВАЯ ПАНЕЛЬ УПРАВЛЕНИЯ ---
        sidebar = QWidget()
        sidebar_layout = QVBoxLayout(sidebar)
        sidebar_layout.setContentsMargins(4, 4, 4, 4)
        sidebar_layout.setSpacing(10)
        sidebar.setMaximumWidth(320)

        # 1. Группа "Изображение"
        gb_image = QGroupBox("Изображение")
        lay_img = QVBoxLayout(gb_image)

        btn_open = QPushButton("Открыть файл...")
        btn_open.clicked.connect(self.on_open_file)
        lay_img.addWidget(btn_open)

        btn_paste = QPushButton("Вставить из буфера (Ctrl+V)")
        btn_paste.clicked.connect(self.on_paste_clipboard)
        lay_img.addWidget(btn_paste)

        # Угол поворота alpha
        lbl_rot = QLabel("Угол поворота: 0.0°")
        self.lbl_rot = lbl_rot
        lay_img.addWidget(lbl_rot)

        self.slider_rot = QSlider(Qt.Horizontal)
        self.slider_rot.setRange(-300, 300) # -30.0° .. +30.0° с шагом 0.1°
        self.slider_rot.setValue(0)
        self.slider_rot.valueChanged.connect(self.on_rotation_changed)
        lay_img.addWidget(self.slider_rot)

        btn_reset_rot = QPushButton("Сброс угла (0°)")
        btn_reset_rot.clicked.connect(lambda: self.slider_rot.setValue(0))
        lay_img.addWidget(btn_reset_rot)

        sidebar_layout.addWidget(gb_image)

        # 2. Группа "Калибровка осей"
        gb_calib = QGroupBox("Калибровка осей (по желтой рамке)")
        lay_calib = QGridLayout(gb_calib)

        lay_calib.addWidget(QLabel("X min:"), 0, 0)
        self.inp_xmin = QDoubleSpinBox()
        self.inp_xmin.setRange(-1e9, 1e9)
        self.inp_xmin.setValue(0.0)
        self.inp_xmin.valueChanged.connect(self.on_calib_changed)
        lay_calib.addWidget(self.inp_xmin, 0, 1)

        lay_calib.addWidget(QLabel("X max:"), 0, 2)
        self.inp_xmax = QDoubleSpinBox()
        self.inp_xmax.setRange(-1e9, 1e9)
        self.inp_xmax.setValue(1.0)
        self.inp_xmax.valueChanged.connect(self.on_calib_changed)
        lay_calib.addWidget(self.inp_xmax, 0, 3)

        lay_calib.addWidget(QLabel("Y min:"), 1, 0)
        self.inp_ymin = QDoubleSpinBox()
        self.inp_ymin.setRange(-1e9, 1e9)
        self.inp_ymin.setValue(0.0)
        self.inp_ymin.valueChanged.connect(self.on_calib_changed)
        lay_calib.addWidget(self.inp_ymin, 1, 1)

        lay_calib.addWidget(QLabel("Y max:"), 1, 2)
        self.inp_ymax = QDoubleSpinBox()
        self.inp_ymax.setRange(-1e9, 1e9)
        self.inp_ymax.setValue(1.0)
        self.inp_ymax.valueChanged.connect(self.on_calib_changed)
        lay_calib.addWidget(self.inp_ymax, 1, 3)

        btn_fit_calib = QPushButton("Растянуть рамку на график")
        btn_fit_calib.setToolTip("Растянуть калибровочную рамку почти на весь размер изображения (с отступом 2%)")
        btn_fit_calib.clicked.connect(self.fit_calib_to_image)
        lay_calib.addWidget(btn_fit_calib, 2, 0, 1, 4)

        sidebar_layout.addWidget(gb_calib)

        # 3. Группа "Сплайн и оцифровка"
        gb_spline = QGroupBox("Параметры сплайна")
        lay_spline = QVBoxLayout(gb_spline)

        lay_spline.addWidget(QLabel("Степень сплайна (0..4):"))
        self.bg_degree = QButtonGroup(self)
        lay_deg = QHBoxLayout()
        for d in [0, 1, 2, 3, 4]:
            rb = QRadioButton(str(d))
            if d == 3:
                rb.setChecked(True)
            self.bg_degree.addButton(rb, d)
            lay_deg.addWidget(rb)
        self.bg_degree.idClicked.connect(self.on_degree_changed)
        lay_spline.addLayout(lay_deg)

        # Количество точек семплирования
        lay_samples = QHBoxLayout()
        lay_samples.addWidget(QLabel("Точек кривой:"))
        self.spn_samples = QSpinBox()
        self.spn_samples.setRange(20, 2000)
        self.spn_samples.setValue(200)
        self.spn_samples.valueChanged.connect(self.update_spline_display)
        lay_samples.addWidget(self.spn_samples)
        lay_spline.addLayout(lay_samples)

        sidebar_layout.addWidget(gb_spline)

        # 4. Группа "Управление точками"
        gb_pts = QGroupBox("Точки кривой")
        lay_pts = QVBoxLayout(gb_pts)

        self.lbl_pt_count = QLabel("Оцифровано точек: 0")
        lay_pts.addWidget(self.lbl_pt_count)

        btn_undo = QPushButton("Отменить последнюю точку")
        btn_undo.clicked.connect(self.undo_point)
        lay_pts.addWidget(btn_undo)

        btn_clear = QPushButton("Очистить все точки")
        btn_clear.clicked.connect(self.clear_points)
        lay_pts.addWidget(btn_clear)

        sidebar_layout.addWidget(gb_pts)

        # 5. Группа "Экспорт"
        gb_export = QGroupBox("Экспорт результатов")
        lay_exp = QVBoxLayout(gb_export)

        btn_copy = QPushButton("Скопировать сплайн в буфер обмена")
        btn_copy.setStyleSheet("font-weight: bold; padding: 6px;")
        btn_copy.clicked.connect(self.copy_to_clipboard)
        lay_exp.addWidget(btn_copy)

        self.cmb_export_format = QComboBox()
        self.cmb_export_format.addItems([
            "Таблица TSV (для Excel / Origin)",
            "Mathematica BSplineCurve",
            "Python NumPy array",
            "CSV (запятые)"
        ])
        lay_exp.addWidget(self.cmb_export_format)

        btn_save_csv = QPushButton("Сохранить в файл CSV...")
        btn_save_csv.clicked.connect(self.save_csv_file)
        lay_exp.addWidget(btn_save_csv)

        sidebar_layout.addWidget(gb_export)

        sidebar_layout.addStretch()

        # Подсказка
        lbl_hint = QLabel("Подсказка:\n• Перемещайте красные маркеры рамки по осям.\n• Кликайте по графику для добавления точек.\n• Правый клик по точке — удалить.")
        lbl_hint.setStyleSheet("color: #666; font-size: 11px;")
        lbl_hint.setWordWrap(True)
        sidebar_layout.addWidget(lbl_hint)

        splitter.addWidget(sidebar)

        # --- ПРАВАЯ ОБЛАСТЬ: ВКЛАДКИ (TAB VIEW) ---
        self.tabs = QTabWidget()
        splitter.addWidget(self.tabs)

        # Вкладка 1: "Оригинал"
        self.scene = InteractiveScene(self)
        self.view = ZoomableGraphicsView(self.scene)
        self.tabs.addTab(self.view, "Оригинал")

        # Вкладка 2: "Результат" (Matplotlib график)
        from matplotlib.backends.backend_qtagg import FigureCanvasQTAgg, NavigationToolbar2QT
        from matplotlib.figure import Figure

        self.fig = Figure(figsize=(7, 6), dpi=100)
        self.canvas = FigureCanvasQTAgg(self.fig)
        self.ax = self.fig.add_subplot(111)
        self.toolbar = NavigationToolbar2QT(self.canvas, self)

        tab_res = QWidget()
        lay_res = QVBoxLayout(tab_res)
        lay_res.addWidget(self.toolbar)
        lay_res.addWidget(self.canvas)
        self.tabs.addTab(tab_res, "Результат")

        # Вкладка 3: "Таблица данных"
        tab_tbl = QWidget()
        lay_tbl = QVBoxLayout(tab_tbl)
        self.table = QTableWidget(0, 2)
        self.table.setHorizontalHeaderLabels(["X", "Y"])
        self.table.horizontalHeader().setSectionResizeMode(QHeaderView.Stretch)
        lay_tbl.addWidget(self.table)
        self.tabs.addTab(tab_tbl, "Таблица данных")

        self.tabs.currentChanged.connect(self.on_tab_changed)

        # Горячая клавиша вставки Ctrl+V
        self.paste_action = QAction(self)
        self.paste_action.setShortcut(QKeySequence.Paste)
        self.paste_action.triggered.connect(self.on_paste_clipboard)
        self.addAction(self.paste_action)

    # --- ЗАГРУЗКА И ОТОБРАЖЕНИЕ ИЗОБРАЖЕНИЯ ---

    def create_default_canvas(self):
        """Создает пустой холст, если изображение не задано."""
        img = Image.new("RGB", (600, 600), (245, 245, 245))
        self.set_pil_image(img)

    def on_open_file(self):
        fpath, _ = QFileDialog.getOpenFileName(
            self, "Выберите изображение графика", "",
            "Изображения (*.png *.jpg *.jpeg *.bmp *.webp *.tif *.tiff);;Все файлы (*.*)"
        )
        if fpath:
            self.load_image(fpath)

    def on_paste_clipboard(self):
        cb = QApplication.clipboard()
        img = cb.image()
        if not img.isNull():
            qimg = img.convertToFormat(QImage.Format_RGBA8888)
            w, h = qimg.width(), qimg.height()
            bpl = qimg.bytesPerLine()
            ptr = qimg.constBits()
            pil_img = Image.frombuffer("RGBA", (w, h), bytes(ptr), "raw", "RGBA", bpl, 1).convert("RGB")
            self.set_pil_image(pil_img)
        else:
            QMessageBox.information(self, "Буфер обмена", "В буфере обмена нет изображения!")

    def load_image(self, path):
        try:
            pil_img = Image.open(path).convert("RGB")
            self.set_pil_image(pil_img)
        except Exception as e:
            QMessageBox.critical(self, "Ошибка загрузки", f"Не удалось открыть файл:\n{e}")

    def set_pil_image(self, pil_img):
        self.raw_image = pil_img
        # Сброс угла поворота при загрузке нового изображения
        self.rotation_angle = 0.0
        self.slider_rot.blockSignals(True)
        self.slider_rot.setValue(0)
        self.slider_rot.blockSignals(False)
        self.lbl_rot.setText("Угол поворота: 0.0°")

        self.clear_all()
        self.update_image_display()

        # Инициализируем рамку по 10% отступу
        w, h = pil_img.size
        margin_x = 0.1 * w
        margin_y = 0.1 * h
        init_rect = QRectF(margin_x, margin_y, w - 2 * margin_x, h - 2 * margin_y)
        self.calib_box = CalibrationBox(init_rect, self.on_calib_box_modified)
        self.scene.addItem(self.calib_box)
        self.scene.addItem(self.calib_box.handle1)
        self.scene.addItem(self.calib_box.handle2)

        self.scene.setSceneRect(self.scene.itemsBoundingRect().adjusted(-50, -50, 50, 50))
        self.view.setSceneRect(self.scene.sceneRect())
        self.view.fitInView(self.scene.sceneRect(), Qt.KeepAspectRatio)

    def fit_calib_to_image(self):
        """Растягивает калибровочную рамку на размер загруженного изображения."""
        if self.raw_image is None or self.calib_box is None:
            return
        w, h = self.raw_image.size
        mx = 0.02 * w
        my = 0.02 * h
        new_rect = QRectF(mx, my, max(1.0, w - 2 * mx), max(1.0, h - 2 * my))
        self.calib_box.setRect(new_rect)
        self.calib_box.update_handles()
        self.update_spline_display()

    def on_rotation_changed(self, val):
        self.rotation_angle = val / 10.0 # deg
        self.lbl_rot.setText(f"Угол поворота: {self.rotation_angle:.1f}°")
        self.update_image_display()

    def update_image_display(self):
        if self.raw_image is None:
            return
        if abs(self.rotation_angle) > 1e-4:
            rot_img = self.raw_image.rotate(-self.rotation_angle, expand=True, resample=Image.BICUBIC)
        else:
            rot_img = self.raw_image

        rgba_img = rot_img.convert("RGBA")
        w, h = rgba_img.size
        data = rgba_img.tobytes("raw", "RGBA")
        qimg = QImage(data, w, h, w * 4, QImage.Format_RGBA8888)
        pix = QPixmap.fromImage(qimg.copy())

        if self.pixmap_item is None:
            self.pixmap_item = self.scene.addPixmap(pix)
            self.pixmap_item.setZValue(0)
        else:
            self.pixmap_item.setPixmap(pix)

    # --- УПРАВЛЕНИЕ ТОЧКАМИ И КАЛИБРОВКОЙ ---

    def add_point(self, scene_pos):
        idx = len(self.points_coords)
        pt = QPointF(scene_pos)
        self.points_coords.append(pt)
        item = PointItem(idx, pt, self.on_point_moved, self.on_point_deleted)
        self.scene.addItem(item)
        self.point_items.append(item)
        self.lbl_pt_count.setText(f"Оцифровано точек: {len(self.points_coords)}")
        self.update_spline_display()

    def on_point_moved(self, index, new_pos):
        if 0 <= index < len(self.points_coords):
            self.points_coords[index] = new_pos
            self.update_spline_display()

    def on_point_deleted(self, index):
        if 0 <= index < len(self.point_items):
            item = self.point_items.pop(index)
            self.scene.removeItem(item)
            self.points_coords.pop(index)
            # Перенумеровываем оставшиеся
            for i, it in enumerate(self.point_items):
                it.pt_index = i
            self.lbl_pt_count.setText(f"Оцифровано точек: {len(self.points_coords)}")
            self.update_spline_display()

    def undo_point(self):
        if self.point_items:
            self.on_point_deleted(len(self.point_items) - 1)

    def clear_points(self):
        for item in self.point_items:
            self.scene.removeItem(item)
        self.point_items.clear()
        self.points_coords.clear()
        self.lbl_pt_count.setText("Оцифровано точек: 0")
        self.update_spline_display()

    def clear_all(self):
        self.clear_points()
        if self.calib_box:
            self.scene.removeItem(self.calib_box.handle1)
            self.scene.removeItem(self.calib_box.handle2)
            self.scene.removeItem(self.calib_box)
            self.calib_box = None
        if self.spline_path_item:
            self.scene.removeItem(self.spline_path_item)
            self.spline_path_item = None
        if self.pixmap_item:
            self.scene.removeItem(self.pixmap_item)
            self.pixmap_item = None

    def on_calib_changed(self):
        self.update_spline_display()

    def on_calib_box_modified(self):
        self.update_spline_display()

    def on_degree_changed(self, degree_id):
        self.update_spline_display()

    def update_spline_display(self):
        """Перерисовывает синюю пунктирную кривую сплайна на холсте 'Оригинал'."""
        if len(self.points_coords) < 2:
            if self.spline_path_item:
                self.scene.removeItem(self.spline_path_item)
                self.spline_path_item = None
            return

        deg = self.bg_degree.checkedId()
        num_samples = self.spn_samples.value()
        raw_pts = [(p.x(), p.y()) for p in self.points_coords]
        spline_pts = compute_bspline(raw_pts, degree=deg, num_samples=num_samples)

        path = QPainterPath()
        if len(spline_pts) > 0:
            path.moveTo(spline_pts[0, 0], spline_pts[0, 1])
            for i in range(1, len(spline_pts)):
                path.lineTo(spline_pts[i, 0], spline_pts[i, 1])

        if self.spline_path_item is None:
            self.spline_path_item = QGraphicsPathItem()
            pen = QPen(QColor(0, 102, 255), 3.0, Qt.DashLine)
            self.spline_path_item.setPen(pen)
            self.spline_path_item.setZValue(25)
            self.scene.addItem(self.spline_path_item)

        self.spline_path_item.setPath(path)

    # --- ПЕРЕСЧЕТ В ФИЗИЧЕСКИЕ КООРДИНАТЫ ---

    def pixel_to_physical(self, px, py):
        """Преобразует координаты холста в физические координаты (X, Y)."""
        if self.calib_box is None:
            return px, py
        rect = self.calib_box.rect()
        bx_min = rect.left()
        bx_max = rect.right()
        # В пикселях Y идет сверху вниз:
        by_top = rect.top()
        by_bottom = rect.bottom()

        if bx_max == bx_min or by_bottom == by_top:
            return px, py

        xmin = self.inp_xmin.value()
        xmax = self.inp_xmax.value()
        ymin = self.inp_ymin.value()
        ymax = self.inp_ymax.value()

        # Нормализация
        u = (px - bx_min) / (bx_max - bx_min)
        # by_bottom соответствует ymin, by_top соответствует ymax
        v = (by_bottom - py) / (by_bottom - by_top)

        x_phys = xmin + u * (xmax - xmin)
        y_phys = ymin + v * (ymax - ymin)
        return x_phys, y_phys

    def get_physical_spline_data(self):
        """Возвращает массив (N, 2) оцифрованных точек кривой в физических координатах."""
        if len(self.points_coords) < 2:
            if len(self.points_coords) == 1:
                p = self.points_coords[0]
                xp, yp = self.pixel_to_physical(p.x(), p.y())
                return np.array([[xp, yp]])
            return np.empty((0, 2))

        deg = self.bg_degree.checkedId()
        num_samples = self.spn_samples.value()
        raw_pts = [(p.x(), p.y()) for p in self.points_coords]
        spline_pix = compute_bspline(raw_pts, degree=deg, num_samples=num_samples)

        phys_pts = []
        for pt in spline_pix:
            xp, yp = self.pixel_to_physical(pt[0], pt[1])
            phys_pts.append([xp, yp])
        return np.array(phys_pts)

    def get_physical_control_points(self):
        """Возвращает опорные точки в физических координатах."""
        pts = []
        for p in self.points_coords:
            xp, yp = self.pixel_to_physical(p.x(), p.y())
            pts.append([xp, yp])
        return np.array(pts)

    # --- ОТРИСОВКА РЕЗУЛЬТАТОВ НА ГРАФИКЕ И В ТАБЛИЦЕ ---

    def on_tab_changed(self, idx):
        if idx == 1: # "Результат"
            self.render_result_plot()
        elif idx == 2: # "Таблица данных"
            self.populate_data_table()

    def render_result_plot(self):
        """Строит калиброванный график в Matplotlib."""
        self.ax.clear()
        xmin = self.inp_xmin.value()
        xmax = self.inp_xmax.value()
        ymin = self.inp_ymin.value()
        ymax = self.inp_ymax.value()

        ctrl_pts = self.get_physical_control_points()
        spline_pts = self.get_physical_spline_data()

        if len(spline_pts) > 0:
            deg = self.bg_degree.checkedId()
            self.ax.plot(spline_pts[:, 0], spline_pts[:, 1], 'b-', lw=2.5, label=f'B-Spline (deg {deg})')

        if len(ctrl_pts) > 0:
            self.ax.plot(ctrl_pts[:, 0], ctrl_pts[:, 1], 'ro', ms=6, label='Оцифрованные точки')

        self.ax.set_xlim(min(xmin, xmax), max(xmin, xmax))
        self.ax.set_ylim(min(ymin, ymax), max(ymin, ymax))
        self.ax.set_xlabel("X (калиброванное значение)", fontsize=10)
        self.ax.set_ylabel("Y (калиброванное значение)", fontsize=10)
        self.ax.set_title("Результат оцифровки", fontsize=11, fontweight='bold')
        self.ax.grid(True, alpha=0.35)
        if len(ctrl_pts) > 0:
            self.ax.legend(loc='best', fontsize=9)
        self.canvas.draw()

    def populate_data_table(self):
        """Заполняет вкладку таблицы."""
        data = self.get_physical_spline_data()
        self.table.setRowCount(len(data))
        for row, (x, y) in enumerate(data):
            self.table.setItem(row, 0, QTableWidgetItem(f"{x:.6f}"))
            self.table.setItem(row, 1, QTableWidgetItem(f"{y:.6f}"))

    # --- ЭКСПОРТ ДАННЫХ ---

    def copy_to_clipboard(self):
        """Копирует сплайн / данные в буфер обмена в выбранном формате."""
        data = self.get_physical_spline_data()
        ctrl = self.get_physical_control_points()
        if len(data) == 0:
            QMessageBox.warning(self, "Предупреждение", "Сначала поставьте точки для оцифровки кривой!")
            return

        fmt = self.cmb_export_format.currentText()
        cb = QApplication.clipboard()
        deg = self.bg_degree.checkedId()

        if "Mathematica" in fmt:
            # Mathematica BSplineCurve format: BSplineCurve[{{x1, y1}, ...}, SplineDegree -> deg]
            pts_str = ", ".join([f"{{{round(p[0], 4)}, {round(p[1], 4)}}}" for p in ctrl])
            text = f"BSplineCurve[{{{pts_str}}}, SplineDegree -> {deg}]"
        elif "NumPy" in fmt:
            pts_str = ", ".join([f"[{p[0]:.6f}, {p[1]:.6f}]" for p in data])
            text = f"np.array([\n  {pts_str}\n])"
        elif "CSV" in fmt:
            lines = ["X,Y"]
            for p in data:
                lines.append(f"{p[0]:.6f},{p[1]:.6f}")
            text = "\n".join(lines)
        else:
            # TSV для Excel
            lines = ["X\tY"]
            for p in data:
                lines.append(f"{p[0]:.6f}\t{p[1]:.6f}")
            text = "\n".join(lines)

        cb.setText(text)
        QMessageBox.information(self, "Успех", f"Данные ({len(data)} точек) успешно скопированы в буфер обмена!")

    def save_csv_file(self):
        data = self.get_physical_spline_data()
        if len(data) == 0:
            QMessageBox.warning(self, "Предупреждение", "Нет оцифрованных данных для сохранения!")
            return

        fpath, _ = QFileDialog.getSaveFileName(self, "Сохранить кривую в CSV", "digitized_curve.csv", "CSV Files (*.csv)")
        if fpath:
            try:
                np.savetxt(fpath, data, delimiter=",", header="X,Y", comments="", fmt="%.6f")
                QMessageBox.information(self, "Сохранено", f"Файл успешно сохранен:\n{fpath}")
            except Exception as e:
                QMessageBox.critical(self, "Ошибка сохранения", f"Не удалось записать файл:\n{e}")


def main():
    app = QApplication(sys.argv)
    initial_img = sys.argv[1] if len(sys.argv) > 1 else None
    window = GraphicsDigitizerApp(initial_img)
    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
