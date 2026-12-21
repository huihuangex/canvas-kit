/**
 * Function: 画布端口 → xyflow Handle 的 Vue 壳适配（最近端口算法复用 canvas-core）。
 * Integration: CanvasWorkbench 在 portMode='nearest' 时调用；项目只提供 Handle id 映射。
 * Tech: 对外类型保持本地声明，产物声明不反向依赖 core；运行时调用 core 纯函数。
 */
import {
    assignNearestPortHandles,
    resolvePortHandleIds as resolveCorePortHandleIds
} from '@huihuangex/canvas-core';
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
    return resolveCorePortHandleIds(overrides);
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
    return assignNearestPortHandles(edges, getRect, handleIds);
}