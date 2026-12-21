"""画布公共连线层：节点四边连接点（上/右/下/左）最近挂接与贝塞尔曲线生成。

与 canvas-kit/core/ports.ts 保持同一算法与字段口径；纯 Python，无 Qt 依赖。
矩形坐标统一为左上角 x/y + width/height。
"""
from __future__ import annotations

from dataclasses import dataclass
import math
from typing import Dict, Literal, Optional

CanvasPort = Literal["top", "right", "bottom", "left"]
CurveKind = Literal["auto", "straight"]


@dataclass(frozen=True)
class CanvasPoint:
    x: float
    y: float


@dataclass(frozen=True)
class CanvasRect:
    x: float
    y: float
    width: float
    height: float


@dataclass(frozen=True)
class CanvasPortAnchor:
    port: str
    x: float
    y: float
    nx: float
    ny: float


@dataclass(frozen=True)
class CanvasPortEdgeRoute:
    source_port: str
    target_port: str
    start: CanvasPoint
    end: CanvasPoint
    c1: CanvasPoint
    c2: CanvasPoint
    mid: CanvasPoint
    vertical: bool
    path: str


def _round_js(value: float, digits: int = 2) -> float:
    """按 JS Math.round 的口径取整（避免 Python 银行家舍入与 -0.0）。"""
    if not math.isfinite(value):
        return value
    factor = 10 ** digits
    rounded = math.floor(value * factor + 0.5) / factor
    return 0.0 if rounded == 0 else rounded


def _fmt_num(value: float) -> str:
    rounded = _round_js(value)
    if not math.isfinite(rounded):
        return str(rounded)
    if float(rounded).is_integer():
        return str(int(rounded))
    return f"{rounded:.2f}".rstrip("0").rstrip(".")


def rect_from_center(center: CanvasPoint, width: float, height: float) -> CanvasRect:
    """中心点 + 宽高 → 左上角矩形。"""
    return CanvasRect(center.x - width / 2, center.y - height / 2, width, height)


def rect_center(rect: CanvasRect) -> CanvasPoint:
    return CanvasPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)


def nearest_canvas_ports(from_rect: CanvasRect, to_rect: CanvasRect) -> Dict[str, str]:
    """就近选择连接点：横向差占优走左右，纵向差占优走上下。"""
    source_center = rect_center(from_rect)
    target_center = rect_center(to_rect)
    dx = target_center.x - source_center.x
    dy = target_center.y - source_center.y
    if abs(dx) >= abs(dy):
        return (
            {"source_port": "right", "target_port": "left"}
            if dx >= 0
            else {"source_port": "left", "target_port": "right"}
        )
    return (
        {"source_port": "bottom", "target_port": "top"}
        if dy >= 0
        else {"source_port": "top", "target_port": "bottom"}
    )


def canvas_port_anchor(rect: CanvasRect, port: str) -> CanvasPortAnchor:
    """连接边中点锚点与外法线。"""
    if port == "top":
        return CanvasPortAnchor("top", rect.x + rect.width / 2, rect.y, 0.0, -1.0)
    if port == "right":
        return CanvasPortAnchor("right", rect.x + rect.width, rect.y + rect.height / 2, 1.0, 0.0)
    if port == "bottom":
        return CanvasPortAnchor("bottom", rect.x + rect.width / 2, rect.y + rect.height, 0.0, 1.0)
    return CanvasPortAnchor("left", rect.x, rect.y + rect.height / 2, -1.0, 0.0)


def cubic_point_at(
    start: CanvasPoint,
    c1: CanvasPoint,
    c2: CanvasPoint,
    end: CanvasPoint,
    t: float = 0.5,
) -> CanvasPoint:
    """三次贝塞尔在任意 t 处的点（默认 t=0.5 中点）。"""
    mt = 1 - t
    a = mt * mt * mt
    b = 3 * mt * mt * t
    c = 3 * mt * t * t
    d = t * t * t
    return CanvasPoint(
        a * start.x + b * c1.x + c * c2.x + d * end.x,
        a * start.y + b * c1.y + c * c2.y + d * end.y,
    )


def route_canvas_port_edge(
    from_rect: CanvasRect,
    to_rect: CanvasRect,
    *,
    curve: CurveKind = "auto",
    curve_factor: float = 0.4,
    curve_min: float = 16.0,
    curve_max: float = 96.0,
    bend: float = 0.0,
    source_port: Optional[str] = None,
    target_port: Optional[str] = None,
) -> CanvasPortEdgeRoute:
    """按最近或固定连接点生成边路径（straight 为直线，auto 为外法线贝塞尔）。"""
    nearest = nearest_canvas_ports(from_rect, to_rect)
    src_port = source_port or nearest["source_port"]
    dst_port = target_port or nearest["target_port"]
    start = canvas_port_anchor(from_rect, src_port)
    end = canvas_port_anchor(to_rect, dst_port)

    chord_x = end.x - start.x
    chord_y = end.y - start.y
    distance = math.hypot(chord_x, chord_y)
    straight = curve == "straight"
    bend_length = 0.0 if straight else max(curve_min, min(curve_max, distance * curve_factor))

    c1 = CanvasPoint(start.x + start.nx * bend_length, start.y + start.ny * bend_length)
    c2 = CanvasPoint(end.x + end.nx * bend_length, end.y + end.ny * bend_length)

    if bend:
        ux, uy = chord_x, chord_y
        length = math.hypot(ux, uy)
        if length < 1e-6:
            from_center = rect_center(from_rect)
            to_center = rect_center(to_rect)
            ux = to_center.x - from_center.x
            uy = to_center.y - from_center.y
            length = math.hypot(ux, uy) or 1.0
        px = -uy / length
        py = ux / length
        c1 = CanvasPoint(c1.x + px * bend, c1.y + py * bend)
        c2 = CanvasPoint(c2.x + px * bend, c2.y + py * bend)

    mid = cubic_point_at(start, c1, c2, end)
    vertical = src_port in ("top", "bottom") and dst_port in ("top", "bottom")
    path = (
        f"M {_fmt_num(start.x)} {_fmt_num(start.y)} "
        f"C {_fmt_num(c1.x)} {_fmt_num(c1.y)}, "
        f"{_fmt_num(c2.x)} {_fmt_num(c2.y)}, "
        f"{_fmt_num(end.x)} {_fmt_num(end.y)}"
    )
    return CanvasPortEdgeRoute(
        source_port=src_port,
        target_port=dst_port,
        start=start,
        end=end,
        c1=c1,
        c2=c2,
        mid=mid,
        vertical=vertical,
        path=path,
    )


def port_edge_arrow_path(
    route: CanvasPortEdgeRoute,
    *,
    length: float = 9.0,
    half_width: float = 3.0,
) -> str:
    """边末端箭头三角形路径：按终点切线方向回退，避免依赖全局 marker id。"""
    dx = route.end.x - route.c2.x
    dy = route.end.y - route.c2.y
    distance = math.hypot(dx, dy)
    if distance < 1e-6:
        dx = route.end.x - route.start.x
        dy = route.end.y - route.start.y
        distance = math.hypot(dx, dy)
    if distance < 1e-6:
        return ""
    ux = dx / distance
    uy = dy / distance
    base_x = route.end.x - ux * length
    base_y = route.end.y - uy * length
    px = -uy * half_width
    py = ux * half_width
    return (
        f"M {_fmt_num(route.end.x)} {_fmt_num(route.end.y)} "
        f"L {_fmt_num(base_x + px)} {_fmt_num(base_y + py)} "
        f"L {_fmt_num(base_x - px)} {_fmt_num(base_y - py)} Z"
    )


def port_edge_label_point(
    route: CanvasPortEdgeRoute,
    *,
    vertical_offset_x: float = 38.0,
    vertical_offset_y: float = 3.0,
    horizontal_offset_y: float = -10.0,
) -> CanvasPoint:
    """边标签位置：纵向边放曲线右侧，横向/斜向边放中点上侧。"""
    if route.vertical:
        return CanvasPoint(
            route.mid.x + vertical_offset_x,
            route.mid.y + vertical_offset_y,
        )
    return CanvasPoint(route.mid.x, route.mid.y + horizontal_offset_y)