"""PyQt 画布公共层纯逻辑单测：与 canvas-kit/core 同口径。"""
import math

import pytest

from canvas_kit_pyqt import (
    CanvasPoint,
    CanvasRect,
    CanvasViewport,
    ZoomOptions,
    canvas_port_anchor,
    clamp_zoom,
    cubic_point_at,
    drag_delta,
    fit_zoom,
    has_reached_drag_threshold,
    is_canvas_viewport,
    nearest_canvas_ports,
    normalize_canvas_viewport,
    port_edge_arrow_path,
    port_edge_label_point,
    rect_center,
    rect_from_center,
    route_canvas_port_edge,
    sanitize_zoom,
    step_zoom,
)


def test_nearest_ports_pick_by_dominant_axis():
    left = CanvasRect(0, 44, 220, 20)
    right = CanvasRect(280, 38, 220, 20)
    assert nearest_canvas_ports(left, right) == {"source_port": "right", "target_port": "left"}
    assert nearest_canvas_ports(right, left) == {"source_port": "left", "target_port": "right"}
    top = CanvasRect(190, 0, 40, 20)
    bottom = CanvasRect(190, 300, 40, 20)
    assert nearest_canvas_ports(top, bottom) == {"source_port": "bottom", "target_port": "top"}


def test_port_anchor_and_route_straight_fixed_ports():
    a = CanvasRect(0, 0, 20, 20)
    b = CanvasRect(100, 0, 20, 20)
    assert canvas_port_anchor(a, "right").x == 20
    assert canvas_port_anchor(a, "right").ny == 0
    route = route_canvas_port_edge(a, b, curve="straight", source_port="right", target_port="left")
    assert (route.start.x, route.start.y) == (20, 10)
    assert (route.end.x, route.end.y) == (100, 10)
    assert route.path == "M 20 10 C 20 10, 100 10, 100 10"


def test_route_vertical_bend_and_label():
    a = CanvasRect(0, 0, 20, 20)
    b = CanvasRect(0, 300, 20, 20)
    route = route_canvas_port_edge(a, b, bend=8)
    assert route.source_port == "bottom"
    assert route.target_port == "top"
    assert route.vertical is True
    assert port_edge_label_point(route).x > route.mid.x
    arrow = port_edge_arrow_path(route)
    assert arrow.startswith("M 10 300")


def test_route_cubic_midpoint_matches_formula():
    start = CanvasPoint(0, 0)
    c1 = CanvasPoint(0, 10)
    c2 = CanvasPoint(10, 10)
    end = CanvasPoint(10, 0)
    mid = cubic_point_at(start, c1, c2, end)
    assert math.isclose(mid.x, 5)
    assert math.isclose(mid.y, 7.5)


def test_zoom_helpers():
    opts = ZoomOptions(min=0.1, max=4, default_zoom=1, precision=100)
    assert clamp_zoom(0.01, opts) == 0.1
    assert clamp_zoom(9, opts) == 4
    assert sanitize_zoom("bad", opts) == 1
    assert sanitize_zoom(True, opts) == 1
    assert step_zoom(1.0, 1.1, opts) == 1.1
    assert fit_zoom(1000, 500, 400, 300, opts) == 0.4
    assert fit_zoom(100, 100, 400, 300, opts) == 1.0
    assert fit_zoom(100, 100, 400, 300, opts, allow_upscale=True) == 3.0


def test_viewport_and_drag_helpers():
    assert normalize_canvas_viewport({"x": 1, "y": 2, "zoom": 1.5}) == CanvasViewport(1, 2, 1.5)
    assert normalize_canvas_viewport({"x": 1, "y": 2, "zoom": 0}) is None
    assert normalize_canvas_viewport({"x": True, "y": 2, "zoom": 1}) is None
    assert not is_canvas_viewport(None)
    delta = drag_delta(CanvasPoint(0, 0), CanvasPoint(20, 30), 2.0)
    assert (delta.dx, delta.dy) == (10, 15)
    assert has_reached_drag_threshold(CanvasPoint(0, 0), CanvasPoint(3, 4), 5)
    assert not has_reached_drag_threshold(CanvasPoint(0, 0), CanvasPoint(3, 3), 5)


def test_rect_from_center():
    rect = rect_from_center(CanvasPoint(50, 50), 20, 10)
    assert rect == CanvasRect(40, 45, 20, 10)
    assert rect_center(rect) == CanvasPoint(50, 50)