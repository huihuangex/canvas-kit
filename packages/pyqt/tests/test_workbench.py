"""PyQt 画布壳单测：节点限位、边端口、节点移动跟随、缩放/视口。"""
import pytest
from PyQt5.QtCore import QPointF
from PyQt5.QtWidgets import QGraphicsScene

from canvas_kit_pyqt import CanvasNodeItem, CanvasWorkbench


def _node(key, x, y):
    return CanvasNodeItem(key, str(key), x, y, radius=6)


def test_workbench_nodes_edges_and_dynamic_route(qtbot):
    wb = CanvasWorkbench(400, 300, edge_curve="straight", fit_on_resize=False)
    qtbot.addWidget(wb)
    a = _node(1, 50, 100)
    b = _node(2, 250, 100)
    wb.set_nodes([a, b])
    wb.set_links([(1, 2)])
    assert len(wb.edges) == 1
    edge = wb.edges[0]
    assert edge.route.source_port == "right"
    assert edge.route.target_port == "left"
    assert edge.route.start.x == 56
    assert edge.route.end.x == 244
    b.setPos(50, 260)
    assert edge.route.source_port == "bottom"
    assert edge.route.target_port == "top"
    assert edge.route.end.y == 254
    assert edge.route.start.y == 106


def test_workbench_fixed_lr_route(qtbot):
    wb = CanvasWorkbench(400, 300, edge_port_mode="fixed-lr", edge_curve="auto")
    qtbot.addWidget(wb)
    a = _node("a", 50, 50)
    b = _node("b", 60, 220)
    wb.set_nodes([a, b])
    wb.set_links([(a.key, b.key)])
    edge = wb.edges[0]
    assert edge.route.source_port == "right"
    assert edge.route.target_port == "left"


def test_workbench_node_clamped_to_scene(qtbot):
    wb = CanvasWorkbench(200, 150)
    qtbot.addWidget(wb)
    scene = QGraphicsScene()
    node = _node(1, 0, 0)
    scene.setSceneRect(0, 0, 200, 150)
    scene.addItem(node)
    node.setPos(500, -20)
    assert node.x() == 200
    assert node.y() == 0


def test_workbench_zoom_and_viewport(qtbot):
    wb = CanvasWorkbench(400, 300, fit_on_resize=False)
    qtbot.addWidget(wb)
    wb.resize(200, 150)
    wb.show()
    wb.fit_view()
    before = wb.view.transform().m11()
    wb.zoom(2.0)
    assert wb.view.transform().m11() > before
    wb.set_zoom(100)
    assert wb.view.transform().m11() == pytest.approx(4.0)
    wb.reset_zoom()
    assert wb.view.transform().m11() == pytest.approx(1.0)
    ok = wb.set_viewport({"x": -30, "y": -20, "zoom": 1.0})
    assert ok
    vp = wb.get_viewport()
    assert abs(vp.x + 30) <= 2
    assert abs(vp.y + 20) <= 2
    assert vp.zoom == pytest.approx(1.0)
    assert not wb.set_viewport({"x": 1, "y": 2, "zoom": 0})