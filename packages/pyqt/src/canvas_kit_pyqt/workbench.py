"""Qt 画布公共壳：节点、边、缩放/平移、拖拽上报，不含业务菜单/持久化。

对应 Web 版 CanvasWorkbench：节点与连线由外部注入，交互只通过信号上报。
"""
from __future__ import annotations

from typing import Callable, Dict, Hashable, Iterable, List, Optional, Sequence, Tuple

from PyQt5.QtCore import QEvent, QPointF, Qt, pyqtSignal
from PyQt5.QtGui import QBrush, QColor, QFont, QPainter, QPainterPath, QPen
from PyQt5.QtWidgets import (
    QGraphicsEllipseItem,
    QGraphicsItem,
    QGraphicsPathItem,
    QGraphicsScene,
    QGraphicsSimpleTextItem,
    QGraphicsView,
    QVBoxLayout,
    QWidget,
)

from .ports import CanvasRect, CanvasPortEdgeRoute, route_canvas_port_edge
from .viewport import CanvasViewport, normalize_canvas_viewport
from .zoom import ZoomOptions, clamp_zoom, fit_zoom, step_zoom


class CanvasNodeItem(QGraphicsEllipseItem):
    """可拖拽的公共节点：场景内限位、文字标签、位置变化回调（供连线实时跟随）。"""

    def __init__(
        self,
        key: Hashable,
        label: str,
        x: float,
        y: float,
        *,
        radius: float = 6.0,
        color: Optional[QColor] = None,
        border_color: Optional[QColor] = None,
        label_color: Optional[QColor] = None,
        label_font: Optional[QFont] = None,
        label_pos: Tuple[float, float] = (8.0, -10.0),
        tooltip: Optional[str] = None,
        z_value: float = 1.0,
        parent: Optional[QGraphicsItem] = None,
    ) -> None:
        super().__init__(-radius, -radius, radius * 2, radius * 2, parent)
        self.key = key
        self.radius = float(radius)
        self._position_changed: Optional[Callable[["CanvasNodeItem"], None]] = None
        self.setPos(x, y)
        self.setBrush(QBrush(color or QColor(255, 60, 60)))
        self.setPen(QPen(border_color or QColor(255, 255, 255), 1))
        self.setFlag(QGraphicsItem.ItemIsMovable, True)
        self.setFlag(QGraphicsItem.ItemSendsGeometryChanges, True)
        self.setZValue(z_value)
        if tooltip:
            self.setToolTip(tooltip)
        self.label = QGraphicsSimpleTextItem(label, self)
        self.label.setFont(label_font or QFont("Microsoft YaHei", 8))
        self.label.setBrush(QBrush(label_color or QColor(255, 255, 200)))
        self.label.setPos(*label_pos)
        self.label.setZValue(2)

    def set_position_callback(
        self, callback: Optional[Callable[["CanvasNodeItem"], None]]
    ) -> None:
        self._position_changed = callback

    def scene_rect(self) -> CanvasRect:
        """节点外接矩形（用自身圆心 + 半径，不把文字标签算进端口锚点）。"""
        pos = self.pos()
        return CanvasRect(
            pos.x() - self.radius,
            pos.y() - self.radius,
            self.radius * 2,
            self.radius * 2,
        )

    def itemChange(self, change, value):
        if change == QGraphicsItem.ItemPositionChange and self.scene():
            rect = self.scene().sceneRect()
            x = max(rect.left(), min(value.x(), rect.right()))
            y = max(rect.top(), min(value.y(), rect.bottom()))
            return QPointF(x, y)
        if change == QGraphicsItem.ItemPositionHasChanged and self._position_changed:
            self._position_changed(self)
        return super().itemChange(change, value)


class CanvasEdgeItem(QGraphicsPathItem):
    """公共连线：按最近/固定端口 + straight/bezier 路由，节点移动时同步重算。"""

    def __init__(
        self,
        source: CanvasNodeItem,
        target: CanvasNodeItem,
        *,
        curve: str = "auto",
        port_mode: str = "nearest",
        bend: float = 0.0,
        source_port: Optional[str] = None,
        target_port: Optional[str] = None,
        pen: Optional[QPen] = None,
        z_value: float = 0.0,
    ) -> None:
        super().__init__()
        self.source = source
        self.target = target
        self.curve = curve
        self.port_mode = port_mode
        self.bend = float(bend)
        self.source_port = source_port
        self.target_port = target_port
        self.route: Optional[CanvasPortEdgeRoute] = None
        self.setPen(pen or QPen(QColor(120, 200, 255, 160), 2))
        self.setZValue(z_value)
        self.setAcceptedMouseButtons(Qt.NoButton)
        self.update_path()

    def _route(self) -> CanvasPortEdgeRoute:
        if self.port_mode == "fixed-lr":
            source_port = self.source_port or "right"
            target_port = self.target_port or "left"
        else:
            source_port = self.source_port
            target_port = self.target_port
        return route_canvas_port_edge(
            self.source.scene_rect(),
            self.target.scene_rect(),
            curve="straight" if self.curve == "straight" else "auto",
            bend=self.bend,
            source_port=source_port,
            target_port=target_port,
        )

    def update_path(self) -> None:
        route = self._route()
        self.route = route
        path = QPainterPath(QPointF(route.start.x, route.start.y))
        if self.curve == "straight":
            path.lineTo(route.end.x, route.end.y)
        else:
            path.cubicTo(
                QPointF(route.c1.x, route.c1.y),
                QPointF(route.c2.x, route.c2.y),
                QPointF(route.end.x, route.end.y),
            )
        self.setPath(path)


class CanvasGraphicsView(QGraphicsView):
    """只补齐 wheel 缩放 + resize 通知；拖拽平移仍走 ScrollHandDrag。"""

    def __init__(self, scene: QGraphicsScene, workbench: "CanvasWorkbench") -> None:
        super().__init__(scene, workbench)
        self._workbench = workbench
        self.setTransformationAnchor(QGraphicsView.AnchorUnderMouse)
        self.setResizeAnchor(QGraphicsView.AnchorViewCenter)

    def wheelEvent(self, ev):
        if self._workbench.wheel_zoom_enabled and ev.angleDelta().y():
            delta = ev.angleDelta().y()
            step = self._workbench.wheel_zoom_ratio
            self._workbench.zoom(step if delta > 0 else 1.0 / step, align=True)
            ev.accept()
            return
        super().wheelEvent(ev)

    def resizeEvent(self, ev):
        super().resizeEvent(ev)
        self._workbench._handle_view_resize()


class CanvasWorkbench(QWidget):
    """2D 画布公共壳：QGraphicsView + QGraphicsScene + 节点/边模型与交互信号。"""

    node_drop_requested = pyqtSignal(object, float, float)
    node_context_requested = pyqtSignal(object, object)
    blank_context_requested = pyqtSignal(float, float, object)
    zoom_changed = pyqtSignal(float)

    def __init__(
        self,
        width: float = 1024,
        height: float = 726,
        *,
        parent: Optional[QWidget] = None,
        min_zoom: float = 0.1,
        max_zoom: float = 4.0,
        default_zoom: float = 1.0,
        wheel_zoom: bool = True,
        wheel_zoom_ratio: float = 1.1,
        fit_on_resize: bool = True,
        edge_curve: str = "auto",
        edge_port_mode: str = "nearest",
        edge_bend: float = 0.0,
        edge_pen: Optional[QPen] = None,
    ) -> None:
        super().__init__(parent)
        self.zoom_options = ZoomOptions(min=min_zoom, max=max_zoom, default_zoom=default_zoom)
        self.wheel_zoom_enabled = bool(wheel_zoom)
        self.wheel_zoom_ratio = float(wheel_zoom_ratio)
        self.fit_on_resize = bool(fit_on_resize)
        self._edge_curve = edge_curve
        self._edge_port_mode = edge_port_mode
        self._edge_bend = float(edge_bend)
        self._edge_pen = edge_pen or QPen(QColor(120, 200, 255, 160), 2)

        self.nodes: Dict[Hashable, CanvasNodeItem] = {}
        self.edges: List[CanvasEdgeItem] = []
        self._edge_pairs: List[Tuple[Hashable, Hashable]] = []
        self._drag_snapshot: Dict[Hashable, Tuple[float, float]] = {}

        self.scene = QGraphicsScene(self)
        self.scene.setSceneRect(0, 0, float(width), float(height))
        self.view = CanvasGraphicsView(self.scene, self)
        self.view.setDragMode(QGraphicsView.ScrollHandDrag)
        self.view.setBackgroundBrush(QBrush(QColor(45, 45, 45)))
        self.view.setRenderHint(QPainter.Antialiasing, True)
        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.addWidget(self.view)
        self.view.viewport().installEventFilter(self)

    # ---------- 场景与视口 ----------
    def set_scene_size(self, width: float, height: float, *, fit: bool = False) -> None:
        self.scene.setSceneRect(0, 0, float(width), float(height))
        if fit:
            self.fit_view()

    def fit_view(self) -> None:
        vp = self.view.viewport()
        if vp.width() <= 0 or vp.height() <= 0:
            return
        rect = self.scene.sceneRect()
        zoom = fit_zoom(rect.width(), rect.height(), vp.width(), vp.height(), self.zoom_options)
        self.view.resetTransform()
        self.view.scale(zoom, zoom)
        self.view.centerOn(rect.center())
        self.zoom_changed.emit(zoom)

    def reset_zoom(self) -> None:
        """回到 100%（用于外部“100%”按钮）。"""
        self.set_zoom(self.zoom_options.default_zoom)

    def set_zoom(self, value: float) -> None:
        current = self.view.transform().m11()
        target = clamp_zoom(value, self.zoom_options)
        if current <= 0:
            return
        if abs(target - current) > 1e-9:
            self.view.scale(target / current, target / current)
            self.zoom_changed.emit(target)
        self.view.centerOn(self.scene.sceneRect().center())

    def zoom(self, factor: float, *, align: bool = False) -> None:
        """按比例缩放并受 min/max 约束；align=True 时按 5% 档位对齐（滚轮场景）。"""
        current = self.view.transform().m11()
        if current <= 0:
            return
        target = (
            step_zoom(current, factor, self.zoom_options)
            if align
            else clamp_zoom(current * factor, self.zoom_options)
        )
        if abs(target - current) > 1e-9:
            self.view.scale(target / current, target / current)
        self.zoom_changed.emit(target)

    def get_viewport(self) -> CanvasViewport:
        """当前视口：场景原点在视口中的位置 + 缩放倍率。"""
        origin = self.view.mapFromScene(QPointF(0, 0))
        return CanvasViewport(
            x=float(origin.x()),
            y=float(origin.y()),
            zoom=float(self.view.transform().m11()),
        )

    def set_viewport(self, viewport: object) -> bool:
        normalized = normalize_canvas_viewport(viewport)
        if normalized is None:
            return False
        zoom = clamp_zoom(normalized.zoom, self.zoom_options)
        self.view.resetTransform()
        self.view.scale(zoom, zoom)
        origin = self.view.mapFromScene(QPointF(0, 0))
        dx = normalized.x - origin.x()
        dy = normalized.y - origin.y()
        center_scene = self.view.mapToScene(self.view.viewport().rect().center())
        self.view.centerOn(
            QPointF(center_scene.x() - dx / zoom, center_scene.y() - dy / zoom)
        )
        self.zoom_changed.emit(zoom)
        return True

    def _handle_view_resize(self) -> None:
        if self.fit_on_resize:
            self.fit_view()

    # ---------- 节点与边 ----------
    def set_nodes(self, nodes: Iterable[CanvasNodeItem]) -> None:
        for old in list(self.nodes.values()):
            self.scene.removeItem(old)
        self.nodes.clear()
        for node in nodes:
            node.set_position_callback(self._on_node_position_changed)
            if node.scene() is not self.scene:
                self.scene.addItem(node)
            self.nodes[node.key] = node
        self.refresh_edges()

    def set_links(
        self,
        pairs: Sequence[Tuple[Hashable, Hashable]],
        *,
        curve: Optional[str] = None,
        port_mode: Optional[str] = None,
        bend: Optional[float] = None,
        pen: Optional[QPen] = None,
    ) -> None:
        if curve is not None:
            self._edge_curve = curve
        if port_mode is not None:
            self._edge_port_mode = port_mode
        if bend is not None:
            self._edge_bend = float(bend)
        if pen is not None:
            self._edge_pen = pen
        self._edge_pairs = [(a, b) for a, b in pairs]
        self.refresh_edges()

    def refresh_edges(self) -> None:
        for edge in self.edges:
            self.scene.removeItem(edge)
        self.edges.clear()
        for a, b in self._edge_pairs:
            source = self.nodes.get(a)
            target = self.nodes.get(b)
            if source is None or target is None:
                continue
            edge = CanvasEdgeItem(
                source,
                target,
                curve=self._edge_curve,
                port_mode=self._edge_port_mode,
                bend=self._edge_bend,
                pen=self._edge_pen,
            )
            self.scene.addItem(edge)
            self.edges.append(edge)

    def _on_node_position_changed(self, node: CanvasNodeItem) -> None:
        for edge in self.edges:
            if edge.source is node or edge.target is node:
                edge.update_path()

    def _find_node(self, item) -> Optional[CanvasNodeItem]:
        current = item
        while current is not None:
            if isinstance(current, CanvasNodeItem):
                return current
            current = current.parentItem()
        return None

    # ---------- 视口事件 ----------
    def _handle_view_event(self, ev) -> bool:
        """子类钩子：返回 True 表示事件已消费（如地形笔刷）。"""
        return False

    def eventFilter(self, obj, ev):
        if obj is self.view.viewport():
            if self._handle_view_event(ev):
                return True
            event_type = ev.type()
            if event_type == QEvent.MouseButtonPress and ev.button() == Qt.LeftButton:
                self._drag_snapshot = {
                    key: (node.x(), node.y()) for key, node in self.nodes.items()
                }
            elif event_type == QEvent.MouseButtonRelease and ev.button() == Qt.LeftButton:
                self._report_drops()
        return super().eventFilter(obj, ev)

    def _report_drops(self) -> None:
        for key, node in self.nodes.items():
            old = self._drag_snapshot.get(key)
            if old is None:
                continue
            if abs(old[0] - node.x()) > 0.5 or abs(old[1] - node.y()) > 0.5:
                self.node_drop_requested.emit(key, node.x(), node.y())
        self._drag_snapshot = {}
        self.refresh_edges()

    def contextMenuEvent(self, ev):
        pos = self.view.mapToScene(ev.pos())
        item = self.scene.itemAt(pos, self.view.transform())
        node = self._find_node(item)
        if node is not None:
            self.node_context_requested.emit(node.key, ev.globalPos())
        else:
            self.blank_context_requested.emit(pos.x(), pos.y(), ev.globalPos())