import type { CanvasPort, CanvasRect } from './types';
export type PortHandleIds = Record<CanvasPort, string>;
/** xyflow 四边 Handle 默认 id（t/r/b/l），与关系网 PersonNode 现有约定一致 */
export declare const DEFAULT_PORT_HANDLE_IDS: PortHandleIds;
export interface HandleAssignableEdge {
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
}
export declare function resolvePortHandleIds(overrides?: Partial<PortHandleIds>): PortHandleIds;
/**
 * 根据节点矩形重新分配每条边的最近连接点 Handle。
 * 没有变化时返回原数组引用，避免触发 VueFlow 重渲染或循环更新。
 */
export declare function assignNearestEdgeHandles<T extends HandleAssignableEdge>(edges: T[], getRect: (nodeId: string) => CanvasRect | null, handleIds?: Partial<PortHandleIds>): T[];
//# sourceMappingURL=handles.d.ts.map