"""画布缩放公共纯函数：范围收敛、非法值回退、按比例步进、适应视图。

与 canvas-kit/core/zoom.ts 参数与默认值一致。
"""
from __future__ import annotations

from dataclasses import dataclass
import math

DEFAULT_MIN = 0.1
DEFAULT_MAX = 4.0
DEFAULT_ZOOM = 1.0
DEFAULT_PRECISION = 100.0
DEFAULT_STEP_ALIGNMENT = 0.05


@dataclass(frozen=True)
class ZoomOptions:
    min: float = DEFAULT_MIN
    max: float = DEFAULT_MAX
    default_zoom: float = DEFAULT_ZOOM
    precision: float = DEFAULT_PRECISION


def _finite_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def _resolve_options(options: ZoomOptions | None) -> ZoomOptions:
    if options is None:
        return ZoomOptions()
    min_zoom = float(options.min) if _finite_number(options.min) else DEFAULT_MIN
    max_zoom = float(options.max) if _finite_number(options.max) else DEFAULT_MAX
    default_zoom = float(options.default_zoom) if _finite_number(options.default_zoom) else DEFAULT_ZOOM
    precision = float(options.precision) if _finite_number(options.precision) and options.precision > 0 else DEFAULT_PRECISION
    return ZoomOptions(min=min_zoom, max=max_zoom, default_zoom=default_zoom, precision=precision)


def clamp_zoom(value: float, options: ZoomOptions | None = None) -> float:
    resolved = _resolve_options(options)
    if not _finite_number(value):
        return resolved.default_zoom
    bounded = min(resolved.max, max(resolved.min, float(value)))
    return math.floor(bounded * resolved.precision + 0.5) / resolved.precision


def sanitize_zoom(value: object, options: ZoomOptions | None = None) -> float:
    resolved = _resolve_options(options)
    return clamp_zoom(float(value), resolved) if _finite_number(value) else resolved.default_zoom


def step_zoom(
    current: float,
    ratio: float,
    options: ZoomOptions | None = None,
    *,
    alignment: float = DEFAULT_STEP_ALIGNMENT,
) -> float:
    """按比例步进并保持 alignment 对齐（默认 5%）。"""
    if not _finite_number(alignment) or alignment <= 0:
        alignment = DEFAULT_STEP_ALIGNMENT
    raw = current * ratio
    aligned = round(raw / alignment) * alignment
    # 对齐后按 5% 档位取整到 6 位，避免浮点尾差
    return clamp_zoom(float(f"{aligned:.6f}"), options)


def fit_zoom(
    content_width: float,
    content_height: float,
    available_width: float,
    available_height: float,
    options: ZoomOptions | None = None,
    *,
    allow_upscale: bool = False,
) -> float:
    """让整张画布落在可用区域内；默认只缩小不放大（上限 default_zoom）。"""
    resolved = _resolve_options(options)
    values = (content_width, content_height, available_width, available_height)
    if any(not _finite_number(item) or item <= 0 for item in values):
        return resolved.default_zoom
    raw = min(
        available_width / content_width,
        available_height / content_height,
        math.inf if allow_upscale else resolved.default_zoom,
    )
    return clamp_zoom(raw, resolved)