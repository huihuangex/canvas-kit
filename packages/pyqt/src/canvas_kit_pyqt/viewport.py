"""画布视口状态契约：{x, y, zoom} 校验与归一化。

与 canvas-kit/core/viewport.ts 口径一致；非法值返回 None，由画布壳决定 fit 或默认视口。
"""
from __future__ import annotations

from dataclasses import dataclass
import math
from typing import Mapping, Optional


@dataclass(frozen=True)
class CanvasViewport:
    x: float
    y: float
    zoom: float


def _finite_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def is_canvas_viewport(value: object) -> bool:
    if isinstance(value, CanvasViewport):
        return _finite_number(value.x) and _finite_number(value.y) and _finite_number(value.zoom) and value.zoom > 0
    if not isinstance(value, Mapping):
        return False
    return (
        _finite_number(value.get("x"))
        and _finite_number(value.get("y"))
        and _finite_number(value.get("zoom"))
        and float(value.get("zoom")) > 0
    )


def normalize_canvas_viewport(value: object) -> Optional[CanvasViewport]:
    if isinstance(value, CanvasViewport):
        if is_canvas_viewport(value):
            return CanvasViewport(float(value.x), float(value.y), float(value.zoom))
        return None
    if not isinstance(value, Mapping) or not is_canvas_viewport(value):
        return None
    return CanvasViewport(float(value["x"]), float(value["y"]), float(value["zoom"]))