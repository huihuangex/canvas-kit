import '@xyflow/vue/style.css';
import { ConnectionMode } from '@xyflow/vue';
import type { Connection, Edge, EdgeMouseEvent, Node, NodeDragEvent, NodeMouseEvent, VueFlowInstance } from '@xyflow/vue';
import type { CanvasViewport } from './types';
import { type PortHandleIds } from './handles';
export type CanvasPortMode = 'nearest' | 'fixed-lr' | 'semantic';
type __VLS_Props = {
    nodes: Node[];
    edges: Edge[];
    /** 端口策略：nearest=四边就近挂接；fixed-lr / semantic 由项目自己维护 handle */
    portMode?: CanvasPortMode;
    /** Handle id 覆盖；默认 top=t / right=r / bottom=b / left=l */
    portHandleIds?: Partial<PortHandleIds>;
    /** 引擎尚未量到节点尺寸时的兜底宽高（用于连线挂接） */
    fallbackNodeSize?: {
        width: number;
        height: number;
    };
    connectionMode?: ConnectionMode;
    connectionRadius?: number;
    deleteKeyCode?: string | string[] | null;
    showBackground?: boolean;
    backgroundVariant?: 'dots' | 'lines' | 'cross';
    backgroundGap?: number;
    showMiniMap?: boolean;
    showControls?: boolean;
    controlsPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
    /** 无持久化视口时初始化 fitView 参数 */
    fitViewOptions?: {
        padding?: number;
        maxZoom?: number;
    };
    /** 无持久化视口时是否自动 fitView */
    autoFitOnInit?: boolean;
    /** 读取上次保存的视口（返回 null/undefined 则走 fitView） */
    loadViewport?: () => CanvasViewport | null | undefined;
    /** 视口变化结束后回调（程序化恢复期间不会触发） */
    saveViewport?: (viewport: CanvasViewport) => void;
    /** 透传给 Background 的额外属性（color / size / lineWidth 等） */
    backgroundProps?: Record<string, unknown>;
    /** 透传给 Controls 的额外属性（showInteractive 等） */
    controlsProps?: Record<string, unknown>;
    /** 透传给 MiniMap 的额外属性（width / height / pannable 等） */
    minimapProps?: Record<string, unknown>;
};
/** 端口模式为 nearest 时，把每条边重新挂到最近连接点；无变化不触发更新 */
declare function reassignNearestHandles(): void;
/** 供外部调用：当前画布实例与常用视口操作 */
declare function fitView(options?: {
    padding?: number;
    maxZoom?: number;
}): Promise<boolean>;
declare function setViewport(viewport: CanvasViewport): Promise<boolean>;
declare function getViewport(): CanvasViewport | null;
declare const __VLS_template: () => {
    __VLS_Slots: {
        [x: string]: ((props: any) => any) | undefined;
    } & {
        overlay?: (props: {}) => any;
    };
};
type __VLS_Slots = ReturnType<typeof __VLS_template>['__VLS_Slots'];
declare const __VLS_base: import("vue").DefineComponent<__VLS_Props, {
    reassignNearestHandles: typeof reassignNearestHandles;
    fitView: typeof fitView;
    setViewport: typeof setViewport;
    getViewport: typeof getViewport;
    getInstance: () => VueFlowInstance | null;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    connect: (connection: Connection) => any;
    init: (instance: VueFlowInstance) => any;
    "update:nodes": (nodes: Node[]) => any;
    "update:edges": (edges: Edge[]) => any;
    "node-drag": (event: NodeDragEvent<Node<Record<string, unknown>, string | undefined>>) => any;
    "node-drag-stop": (event: NodeDragEvent<Node<Record<string, unknown>, string | undefined>>) => any;
    "node-click": (event: NodeMouseEvent<Node<Record<string, unknown>, string | undefined>>) => any;
    "pane-click": (event: MouseEvent) => any;
    "edge-click": (event: EdgeMouseEvent<Edge<Record<string, unknown>, string>>) => any;
    "viewport-change-end": (viewport: CanvasViewport) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    onConnect?: ((connection: Connection) => any) | undefined;
    onInit?: ((instance: VueFlowInstance) => any) | undefined;
    "onUpdate:nodes"?: ((nodes: Node[]) => any) | undefined;
    "onUpdate:edges"?: ((edges: Edge[]) => any) | undefined;
    "onNode-drag"?: ((event: NodeDragEvent<Node<Record<string, unknown>, string | undefined>>) => any) | undefined;
    "onNode-drag-stop"?: ((event: NodeDragEvent<Node<Record<string, unknown>, string | undefined>>) => any) | undefined;
    "onNode-click"?: ((event: NodeMouseEvent<Node<Record<string, unknown>, string | undefined>>) => any) | undefined;
    "onPane-click"?: ((event: MouseEvent) => any) | undefined;
    "onEdge-click"?: ((event: EdgeMouseEvent<Edge<Record<string, unknown>, string>>) => any) | undefined;
    "onViewport-change-end"?: ((viewport: CanvasViewport) => any) | undefined;
}>, {
    portMode: CanvasPortMode;
    portHandleIds: Partial<PortHandleIds>;
    fallbackNodeSize: {
        width: number;
        height: number;
    };
    connectionMode: ConnectionMode;
    connectionRadius: number;
    deleteKeyCode: string | string[] | null;
    showBackground: boolean;
    backgroundVariant: "dots" | "lines" | "cross";
    backgroundGap: number;
    showMiniMap: boolean;
    showControls: boolean;
    controlsPosition: "top-left" | "top-right" | "bottom-left" | "bottom-right";
    fitViewOptions: {
        padding?: number;
        maxZoom?: number;
    };
    autoFitOnInit: boolean;
    loadViewport: () => CanvasViewport | null | undefined;
    saveViewport: (viewport: CanvasViewport) => void;
    backgroundProps: Record<string, unknown>;
    controlsProps: Record<string, unknown>;
    minimapProps: Record<string, unknown>;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const __VLS_export: __VLS_WithSlots<typeof __VLS_base, __VLS_Slots>;
declare const _default: typeof __VLS_export;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
//# sourceMappingURL=CanvasWorkbench.vue.d.ts.map