/**
 * Function: React 统一画布壳——封装 @xyflow/react 视口恢复/持久化、节点/边受控事件透传、
 *           最近端口 Handle 自动挂接、公共背景/控件/小地图与统一容器布局。
 * Integration: 项目内多画布通过本组件接入；业务组件只维护 nodes/edges 与业务事件，
 *              不直接重复实现视口防回写、控件默认值或端口分配。
 * Tech: React 18 + @xyflow/react 13；端口算法复用 @huihuangex/canvas-core（打包进本包产物）。
 */
import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    type ComponentProps,
    type CSSProperties,
    type ReactElement,
    type ReactNode,
    type Ref
} from 'react';
import {
    Background,
    BackgroundVariant,
    ConnectionMode,
    Controls,
    EdgeChangeset,
    MiniMap,
    ReactFlow,
    ReactFlowProvider,
    type Edge,
    type Node,
    type ReactFlowInstance,
    type ReactFlowProps
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './style.css';
import { normalizeCanvasViewport } from '@huihuangex/canvas-core';
import { assignNearestEdgeHandles, type PortHandleIds } from './handles';
import type { CanvasRect, CanvasViewport } from './types';

export type CanvasPortMode = 'nearest' | 'fixed-lr' | 'semantic';

export interface CanvasWorkbenchHandle {
    /** 重新按节点位置分配最近端口 Handle（无变化不触发 onEdgesChange） */
    reassignNearestHandles: () => void;
    fitView: (options?: { padding?: number; maxZoom?: number }) => Promise<boolean>;
    setViewport: (viewport: CanvasViewport) => Promise<boolean>;
    getViewport: () => CanvasViewport | null;
    getInstance: () => ReactFlowInstance<never, never> | null;
}

export interface CanvasWorkbenchProps<NodeType extends Node = Node, EdgeType extends Edge = Edge>
    extends Omit<ReactFlowProps<NodeType, EdgeType>, 'children' | 'nodes' | 'edges' | 'className' | 'style'> {
    nodes: NodeType[];
    edges: EdgeType[];
    className?: string;
    style?: CSSProperties;
    children?: ReactNode;
    /** 端口策略：nearest=四边就近挂接；fixed-lr / semantic 由项目自己维护 handle */
    portMode?: CanvasPortMode;
    portHandleIds?: Partial<PortHandleIds>;
    /** 引擎尚未量到节点尺寸时的兜底宽高（用于连线挂接） */
    fallbackNodeSize?: { width: number; height: number };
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

const DEFAULT_FALLBACK_SIZE = { width: 160, height: 48 };
const DEFAULT_FIT_VIEW_OPTIONS = { padding: 0.25, maxZoom: 1.2 };

type InnerProps<NodeType extends Node, EdgeType extends Edge> = CanvasWorkbenchProps<NodeType, EdgeType> & {
    forwardedRef: Ref<CanvasWorkbenchHandle>;
};

function CanvasWorkbenchInner<NodeType extends Node, EdgeType extends Edge>(
    props: InnerProps<NodeType, EdgeType>
): ReactElement {
    const {
        nodes,
        edges,
        className,
        style,
        children,
        portMode = 'nearest',
        portHandleIds,
        fallbackNodeSize = DEFAULT_FALLBACK_SIZE,
        autoFitOnInit = true,
        loadViewport,
        saveViewport,
        onViewportChangeEnd,
        showBackground = true,
        backgroundProps,
        showControls = true,
        controlsProps,
        showMiniMap = true,
        minimapProps,
        fitView,
        fitViewOptions,
        onInit,
        onMoveEnd,
        onNodeDrag,
        onNodeDragStop,
        connectionMode = ConnectionMode.Loose,
        connectionRadius = 28,
        deleteKeyCode = null,
        forwardedRef,
        ...rest
    } = props;

    const instanceRef = useRef<ReactFlowInstance<NodeType, EdgeType> | null>(null);
    const restoringViewportRef = useRef(true);
    const savedViewport = useMemo(() => normalizeCanvasViewport(loadViewport?.()), [loadViewport]);

    const effectiveFitViewOptions = fitViewOptions ?? DEFAULT_FIT_VIEW_OPTIONS;

    /** 从引擎读取节点矩形：优先实测尺寸/绝对位置，未就绪时退回模型位置和兜底尺寸 */
    const getNodeRect = useCallback(
        (nodeId: string): CanvasRect | null => {
            const internal = instanceRef.current?.getInternalNode(nodeId);
            const node = internal?.internals.userNode ?? nodes.find((item) => item.id === nodeId);
            if (!node) return null;
            const position = internal ? internal.internals.positionAbsolute : (node.position ?? { x: 0, y: 0 });
            const width = internal?.measured.width ?? fallbackNodeSize.width;
            const height = internal?.measured.height ?? fallbackNodeSize.height;
            return { x: position.x, y: position.y, width, height };
        },
        [nodes, fallbackNodeSize.width, fallbackNodeSize.height]
    );

    /** 端口模式为 nearest 时，把每条边重新挂到最近连接点；通过受控 onEdgesChange 的 replace 变更提交 */
    const reassignNearestHandles = useCallback(() => {
        if (portMode !== 'nearest' || typeof rest.onEdgesChange !== 'function') return;
        const next = assignNearestEdgeHandles(edges, getNodeRect, portHandleIds);
        if (next === edges) return;
        const previous = new Map(edges.map((edge) => [edge.id, edge]));
        const changes = new EdgeChangeset<EdgeType>(
            next
                .filter((edge) => edge !== previous.get(edge.id))
                .map((edge) => ({ id: edge.id, type: 'replace' as const, item: edge }))
        );
        if (!changes.isEmpty()) rest.onEdgesChange(changes);
    }, [portMode, edges, getNodeRect, portHandleIds, rest.onEdgesChange]);

    // 新边进入或节点变化后触发一次挂接；无变化不发出变更，避免受控循环
    useEffect(() => {
        reassignNearestHandles();
    }, [nodes, edges, reassignNearestHandles]);

    const handleInit = useCallback(
        (instance: ReactFlowInstance<NodeType, EdgeType>) => {
            instanceRef.current = instance;
            onInit?.(instance);
            // 初始 fitView / 恢复视口也会触发 moveEnd，延迟一帧后再允许持久化
            const release = () => {
                restoringViewportRef.current = false;
            };
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => requestAnimationFrame(release));
            } else {
                setTimeout(release, 0);
            }
        },
        [onInit]
    );

    const handleMoveEnd: NonNullable<ReactFlowProps<NodeType, EdgeType>['onMoveEnd']> = useCallback(
        (event, viewport) => {
            if (!restoringViewportRef.current) {
                const normalized = normalizeCanvasViewport(viewport);
                if (normalized) {
                    saveViewport?.(normalized);
                    onViewportChangeEnd?.(normalized);
                }
            }
            onMoveEnd?.(event, viewport);
        },
        [saveViewport, onViewportChangeEnd, onMoveEnd]
    );

    const handleNodeDrag: NonNullable<ReactFlowProps<NodeType, EdgeType>['onNodeDrag']> = useCallback(
        (event, node, draggedNodes) => {
            reassignNearestHandles();
            onNodeDrag?.(event, node, draggedNodes);
        },
        [reassignNearestHandles, onNodeDrag]
    );

    const handleNodeDragStop: NonNullable<ReactFlowProps<NodeType, EdgeType>['onNodeDragStop']> = useCallback(
        (event, node, draggedNodes) => {
            reassignNearestHandles();
            onNodeDragStop?.(event, node, draggedNodes);
        },
        [reassignNearestHandles, onNodeDragStop]
    );

    useImperativeHandle(
        forwardedRef,
        () => ({
            reassignNearestHandles,
            fitView: (options) =>
                instanceRef.current?.fitView(options as never) ?? Promise.resolve(false),
            setViewport: (viewport) =>
                instanceRef.current?.setViewport({ ...viewport }) ?? Promise.resolve(false),
            getViewport: () => normalizeCanvasViewport(instanceRef.current?.getViewport()),
            getInstance: () => instanceRef.current as unknown as ReactFlowInstance<never, never> | null
        }),
        [reassignNearestHandles]
    );

    return (
        <div className={['canvas-workbench', className].filter(Boolean).join(' ')} style={style}>
            <ReactFlow
                {...rest}
                nodes={nodes}
                edges={edges}
                connectionMode={connectionMode}
                connectionRadius={connectionRadius}
                deleteKeyCode={deleteKeyCode}
                defaultViewport={savedViewport ?? undefined}
                fitView={savedViewport ? false : (fitView ?? autoFitOnInit)}
                fitViewOptions={effectiveFitViewOptions}
                onInit={handleInit}
                onMoveEnd={handleMoveEnd}
                onNodeDrag={handleNodeDrag}
                onNodeDragStop={handleNodeDragStop}
            >
                {showBackground && <Background variant={BackgroundVariant.Dots} gap={18} {...backgroundProps} />}
                {showControls && <Controls {...controlsProps} />}
                {showMiniMap && <MiniMap pannable zoomable {...minimapProps} />}
                {children}
            </ReactFlow>
        </div>
    );
}

const CanvasWorkbenchComponent = forwardRef<CanvasWorkbenchHandle, CanvasWorkbenchProps>(
    function CanvasWorkbench(props, ref) {
        return (
            <ReactFlowProvider>
                <CanvasWorkbenchInner {...props} forwardedRef={ref} />
            </ReactFlowProvider>
        );
    }
);

/** 泛型函数组件导出：保留消费端自定义 Node/Edge 类型，避免宽类型节点数据被拒绝 */
export const CanvasWorkbench = CanvasWorkbenchComponent as unknown as <
    NodeType extends Node = Node,
    EdgeType extends Edge = Edge
>(
    props: CanvasWorkbenchProps<NodeType, EdgeType> & { ref?: Ref<CanvasWorkbenchHandle> }
) => ReactElement;

export default CanvasWorkbench;