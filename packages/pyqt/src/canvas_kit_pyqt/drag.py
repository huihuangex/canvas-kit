"""画布节点拖拽公共纯函数：屏幕位移换算内容坐标位移与拖拽阈值判定。

与 canvas-kit/core/drag.ts 口径一致；scale 非正/非法按 1 处理。
"""
from __future__ import annotations

from dataclasses import dataclass
import math


@dataclass(frozen=True)
class PointerPosition:
    x: float
    y: float


@dataclass(frozen=True)
class DragDelta:
    dx: float
    dy: float


def drag_delta(start: PointerPosition, current: PointerPosition, scale: float = 1.0) -> DragDelta:
    safe_scale = scale if isinstance(scale, (int, float)) and math.isfinite(scale) and scale > 0 else 1.0
    return DragDelta((current.x - start.x) / safe_scale, (current.y - start.y) / safe_scale)


def has_reached_drag_threshold(
    start: PointerPosition,
    current: PointerPosition,
    threshold: float = 4.0,
) -> bool:
    distance = math.hypot(current.x - start.x, current.y - start.y)
    return distance >= threshold