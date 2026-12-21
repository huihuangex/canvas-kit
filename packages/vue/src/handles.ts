/**
 * Function: 画布端口 → xyflow Handle 的公共映射与最近端口自动挂接。
 * Integration: CanvasWorkbench 在 portMode='nearest' 时调用；Vue/React 壳共用语义，项目只提供 Handle id 映射。
 * Tech: 纯函数、无 DOM 依赖；getRect 由画布壳提供（可读取引擎内部实测尺寸或节点兜底尺寸）。
 */
import { nearestCanvasPorts } from '@huihuangex/canvas-core';
import type { CanvasPort, CanvasRect } from './types';

export type PortHandleIds = Record<CanvasPort, string>;

/** xyflow 四边 Handle 默认 id（t/r/b/l），与关系网 PersonNode 现有约定一致 */
export const DEFAULT_PORT_HANDLE_IDS: PortHandleIds = {
    top: 't',
    right: 'r',
    bottom: 'b',
    left: 'l'
};

export interface HandleAssignableEdge {
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
}

export function resolvePortHandleIds(overrides?: Partial<PortHandleIds>): PortHandleIds {
    return { ...DEFAULT_PORT_HANDLE_IDS, ...overrides };
}

/**
 * 根据节点矩形重新分配每条边的最近连接点 Handle。
 * 没有变化时返回原数组引用，避免触发 VueFlow 重渲染或循环更新。
 */
export function assignNearestEdgeHandles<T extends HandleAssignableEdge>(
    edges: T[],
    getRect: (nodeId: string) => CanvasRect | null,
    handleIds?: Partial<PortHandleIds>
): T[] {
    const ids = resolvePortHandleIds(handleIds);
    let changed = false;
    const next = edges.map((edge) => {
        const sourceRect = getRect(edge.source);
        const targetRect = getRect(edge.target);
        if (!sourceRect || !targetRect) return edge;
        const { sourcePort, targetPort } = nearestCanvasPorts(sourceRect, targetRect);
        const sourceHandle = ids[sourcePort];
        const targetHandle = ids[targetPort];
        if (edge.sourceHandle === sourceHandle && edge.targetHandle === targetHandle) return edge;
        changed = true;
        return { ...edge, sourceHandle, targetHandle };
    });
    return changed ? next : edges;
}