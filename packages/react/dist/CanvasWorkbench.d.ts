/**
 * Function: React 统一画布壳——封装 @xyflow/react 视口恢复/持久化、节点/边受控事件透传、
 *           最近端口 Handle 自动挂接、公共背景/控件/小地图与统一容器布局。
 * Integration: 项目内多画布通过本组件接入；业务组件只维护 nodes/edges 与业务事件，
 *              不直接重复实现视口防回写、控件默认值或端口分配。
 * Tech: React 18 + @xyflow/react 13；端口算法复用 @huihuangex/canvas-core（打包进本包产物）。
 */
import { type ComponentProps, type CSSProperties, type ReactElement, type ReactNode, type Ref } from 'react';
import { Background, Controls, MiniMap, type Edge, type Node, type ReactFlowInstance, type ReactFlowProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './style.css';
import { type PortHandleIds } from './handles';
import type { CanvasViewport } from './types';
export type CanvasPortMode = 'nearest' | 'fixed-lr' | 'semantic';
export interface CanvasWorkbenchHandle {
    /** 重新按节点位置分配最近端口 Handle（无变化不触发 onEdgesChange） */
    reassignNearestHandles: () => void;
    fitView: (options?: {
        padding?: number;
        maxZoom?: number;
    }) => Promise<boolean>;
    setViewport: (viewport: CanvasViewport) => Promise<boolean>;
    getViewport: () => CanvasViewport | null;
    getInstance: () => ReactFlowInstance<never, never> | null;
}
export interface CanvasWorkbenchProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> extends Omit<ReactFlowProps<NodeType, EdgeType>, 'children' | 'nodes' | 'edges' | 'className' | 'style'> {
    nodes: NodeType[];
    edges: EdgeType[];
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
    /** 端口策略：nearest=四边就近挂接；fixed-lr / semantic 由项目自己维护 handle */
    portMode?: CanvasPortMode;
    portHandleIds?: Partial<PortHandleIds>;
    /** 引擎尚未量到节点尺寸时的兜底宽高（用于连线挂接） */
    fallbackNodeSize?: {
        width: number;
        height: number;
    };
    /** 无持久化视口时是否自动 fitView */
    autoFitOnInit?: boolean;
    /** 读取上次保存的视口（返回 null/undefined 则按 autoFitOnInit 决定是否 fitView） */
    loadViewport?: () => CanvasViewport | null | undefined;
    /** 视口变化结束后回调（程序化恢复期间不会触发） */
    saveViewport?: (viewport: CanvasViewport) => void;
    /** 视口变化结束后回调（与 saveViewport 独立，可用于业务监听） */
    onViewportChangeEnd?: (viewport: CanvasViewport) => void;
    showBackground?: boolean;
    backgroundProps?: ComponentProps<typeof Background>;
    showControls?: boolean;
    controlsProps?: ComponentProps<typeof Controls>;
    showMiniMap?: boolean;
    minimapProps?: ComponentProps<typeof MiniMap>;
}
/** 泛型函数组件导出：保留消费端自定义 Node/Edge 类型，避免宽类型节点数据被拒绝 */
export declare const CanvasWorkbench: <NodeType extends Node = Node, EdgeType extends Edge = Edge>(props: CanvasWorkbenchProps<NodeType, EdgeType> & {
    ref?: Ref<CanvasWorkbenchHandle>;
}) => ReactElement;
export default CanvasWorkbench;
//# sourceMappingURL=CanvasWorkbench.d.ts.map