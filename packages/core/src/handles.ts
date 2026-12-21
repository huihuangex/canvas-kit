/**
 * Function: 画布边 → 最近连接点 Handle 的通用分配逻辑（框架无关）。
 * Integration: Vue / React 画布壳通过各自 handles.ts 薄包装调用，避免在框架包里重复实现最近端口规则。
 * Tech: 纯函数、无 DOM 依赖；Handle id 可由项目覆盖，没有变化的边保持原引用。
 */
import { nearestCanvasPorts, type CanvasPort, type CanvasRect } from './ports.js';

export type PortHandleIds = Record<CanvasPort, string>;

/** 默认四边 Handle id，与关系网 PersonNode 现有约定一致 */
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
 * 没有变化时返回原数组引用，避免触发引擎重渲染或循环更新。
 */
export function assignNearestPortHandles<T extends HandleAssignableEdge>(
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