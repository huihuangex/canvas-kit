/**
 * Function: 画布视口状态契约——xyflow 等引擎通用的 { x, y, zoom } 结构校验。
 * Integration: Vue / React 画布壳在恢复持久化视口时统一使用，避免各项目重复判断非法值。
 * Tech: 纯函数、无 DOM 依赖；zoom 必须为正有限数，x/y 必须为有限数。
 */

export interface CanvasViewport {
    x: number;
    y: number;
    zoom: number;
}

/** 判断未知值是否为合法画布视口 */
export function isCanvasViewport(value: unknown): value is CanvasViewport {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Record<string, unknown>;
    return (
        typeof candidate.x === 'number' && Number.isFinite(candidate.x) &&
        typeof candidate.y === 'number' && Number.isFinite(candidate.y) &&
        typeof candidate.zoom === 'number' && Number.isFinite(candidate.zoom) && candidate.zoom > 0
    );
}

/** 归一化为新对象；非法值返回 null（调用方据此决定 fitView 或回退默认视口） */
export function normalizeCanvasViewport(value: unknown): CanvasViewport | null {
    return isCanvasViewport(value) ? { x: value.x, y: value.y, zoom: value.zoom } : null;
}