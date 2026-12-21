<script setup lang="ts">
/**
 * Function: Vue 3 统一画布壳——封装 @xyflow/vue 视口、缩放、节点/边双向同步、最近端口挂接、
 *           视口恢复/持久化防回写与公共控件；业务面板只传节点/边、插槽和业务事件。
 * Integration: 项目内多画布只能通过本组件（或其项目内薄包装）接入；禁止面板直接 import VueFlow 重写视口逻辑。
 *              关系网为第一个消费者；后续项目通过 nodeTypes/persistence 扩展点接入。
 * Tech: Vue 3 <script setup> + @xyflow/vue 2.x；端口算法来自 @huihuangex/canvas-core。
 */
import { computed, nextTick, shallowRef, useAttrs, useSlots, watch } from 'vue';
import '@xyflow/vue/style.css';
import { Background, ConnectionMode, Controls, MiniMap, VueFlow } from '@xyflow/vue';
import type {
    Connection,
    Edge,
    EdgeMouseEvent,
    Node,
    NodeDragEvent,
    NodeMouseEvent,
    Viewport,
    VueFlowInstance
} from '@xyflow/vue';
import { normalizeCanvasViewport } from '@huihuangex/canvas-core';
import type { CanvasRect, CanvasViewport } from './types';
import { assignNearestEdgeHandles, type PortHandleIds } from './handles';

export type CanvasPortMode = 'nearest' | 'fixed-lr' | 'semantic';

const props = withDefaults(defineProps<{
    nodes: Node[];
    edges: Edge[];
    /** 端口策略：nearest=四边就近挂接；fixed-lr / semantic 由项目自己维护 handle */
    portMode?: CanvasPortMode;
    /** Handle id 覆盖；默认 top=t / right=r / bottom=b / left=l */
    portHandleIds?: Partial<PortHandleIds>;
    /** 引擎尚未量到节点尺寸时的兜底宽高（用于连线挂接） */
    fallbackNodeSize?: { width: number; height: number };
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
    fitViewOptions?: { padding?: number; maxZoom?: number };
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
}>(), {
    portMode: 'nearest',
    portHandleIds: undefined,
    fallbackNodeSize: () => ({ width: 160, height: 48 }),
    connectionMode: ConnectionMode.Loose,
    connectionRadius: 28,
    deleteKeyCode: null,
    showBackground: true,
    backgroundVariant: 'dots',
    backgroundGap: 18,
    showMiniMap: true,
    showControls: true,
    controlsPosition: 'bottom-left',
    fitViewOptions: () => ({ padding: 0.25, maxZoom: 1.2 }),
    autoFitOnInit: true,
    loadViewport: undefined,
    saveViewport: undefined,
    backgroundProps: () => ({}),
    controlsProps: () => ({}),
    minimapProps: () => ({})
});

// 组件没有声明为 props/emits 的 VueFlow 配置与事件（如 min-zoom、node-double-click、pane-context-menu）
// 统一透传给内部 VueFlow；class/style 仍留在画布壳根节点，避免影响布局选择器。
defineOptions({ inheritAttrs: false });
const attrs = useAttrs();
const flowAttrs = computed(() => {
    const { class: _class, style: _style, ...rest } = attrs;
    return rest;
});

const emit = defineEmits<{
    'update:nodes': [nodes: Node[]];
    'update:edges': [edges: Edge[]];
    'init': [instance: VueFlowInstance];
    'node-drag': [event: NodeDragEvent];
    'node-drag-stop': [event: NodeDragEvent];
    'node-click': [event: NodeMouseEvent];
    'pane-click': [event: MouseEvent];
    'connect': [connection: Connection];
    'edge-click': [event: EdgeMouseEvent];
    'viewport-change-end': [viewport: CanvasViewport];
}>();

const slots = useSlots();
const flowInstance = shallowRef<VueFlowInstance | null>(null);
/** 程序化恢复视口期间抑制 saveViewport/事件，避免把恢复动作当作用户操作写回 */
let restoringViewport = false;

const modelNodes = computed({
    get: () => props.nodes,
    set: (value: Node[]) => emit('update:nodes', value)
});

const modelEdges = computed({
    get: () => props.edges,
    set: (value: Edge[]) => emit('update:edges', value)
});

/** 只把 node- 与 edge- 开头的插槽透传给 VueFlow；overlay 由外层画布壳自己渲染 */
const forwardedSlots = computed(() => {
    const result: Record<string, unknown> = {};
    for (const name of Object.keys(slots)) {
        if (name.startsWith('node-') || name.startsWith('edge-')) result[name] = slots[name];
    }
    return result;
});

/** 从画布实例读取节点矩形：优先实测尺寸/绝对位置，未就绪时退回模型位置和兜底尺寸 */
function getNodeRect(nodeId: string): CanvasRect | null {
    const internal = flowInstance.value?.getInternalNode(nodeId);
    const node = internal?.internals.userNode ?? props.nodes.find((item) => item.id === nodeId);
    if (!node) return null;
    const position = internal ? internal.internals.positionAbsolute : (node.position ?? { x: 0, y: 0 });
    const width = internal?.measured.width ?? props.fallbackNodeSize.width;
    const height = internal?.measured.height ?? props.fallbackNodeSize.height;
    return { x: position.x, y: position.y, width, height };
}

/** 端口模式为 nearest 时，把每条边重新挂到最近连接点；无变化不触发更新 */
function reassignNearestHandles(): void {
    if (props.portMode !== 'nearest') return;
    const next = assignNearestEdgeHandles(props.edges, getNodeRect, props.portHandleIds);
    if (next !== props.edges) emit('update:edges', next);
}

watch(
    () => [props.nodes, props.edges],
    () => reassignNearestHandles(),
    { immediate: true }
);

async function restoreViewport(instance: VueFlowInstance): Promise<void> {
    const saved = normalizeCanvasViewport(props.loadViewport?.());
    restoringViewport = true;
    try {
        if (saved) {
            await instance.setViewport({ ...saved });
        } else if (props.autoFitOnInit) {
            await instance.fitView(props.fitViewOptions);
        }
    } finally {
        await nextTick();
        restoringViewport = false;
    }
}

function onInit(instance: VueFlowInstance): void {
    flowInstance.value = instance;
    emit('init', instance);
    void nextTick(() => restoreViewport(instance));
}

function onNodeDrag(event: NodeDragEvent): void {
    reassignNearestHandles();
    emit('node-drag', event);
}

function onNodeDragStop(event: NodeDragEvent): void {
    reassignNearestHandles();
    emit('node-drag-stop', event);
}

function onViewportChangeEnd(viewport: Viewport): void {
    if (restoringViewport) return;
    const normalized = normalizeCanvasViewport(viewport);
    if (!normalized) return;
    props.saveViewport?.(normalized);
    emit('viewport-change-end', normalized);
}

/** 供外部调用：当前画布实例与常用视口操作 */
function fitView(options?: { padding?: number; maxZoom?: number }): Promise<boolean> {
    return flowInstance.value?.fitView(options ?? props.fitViewOptions) ?? Promise.resolve(false);
}

function setViewport(viewport: CanvasViewport): Promise<boolean> {
    return flowInstance.value?.setViewport({ ...viewport }) ?? Promise.resolve(false);
}

function getViewport(): CanvasViewport | null {
    const current = flowInstance.value?.getViewport?.();
    return current ? normalizeCanvasViewport(current) : null;
}

defineExpose({
    reassignNearestHandles,
    fitView,
    setViewport,
    getViewport,
    getInstance: (): VueFlowInstance | null => flowInstance.value
});
</script>

<template>
    <div class="canvas-workbench" :class="attrs.class" :style="attrs.style">
        <VueFlow
            v-model:nodes="modelNodes"
            v-model:edges="modelEdges"
            v-bind="flowAttrs"
            :delete-key-code="props.deleteKeyCode"
            :connection-mode="props.connectionMode"
            :connection-radius="props.connectionRadius"
            @init="onInit"
            @node-drag="onNodeDrag"
            @node-drag-stop="onNodeDragStop"
            @node-click="(event) => emit('node-click', event)"
            @pane-click="(event) => emit('pane-click', event)"
            @connect="(connection) => emit('connect', connection)"
            @edge-click="(event) => emit('edge-click', event)"
            @viewport-change-end="onViewportChangeEnd"
        >
            <Background
                v-if="props.showBackground"
                :variant="props.backgroundVariant"
                :gap="props.backgroundGap"
                v-bind="props.backgroundProps"
            />
            <MiniMap v-if="props.showMiniMap" pannable zoomable v-bind="props.minimapProps" />
            <Controls
                v-if="props.showControls"
                :position="props.controlsPosition"
                v-bind="props.controlsProps"
            />
            <template v-for="(_, name) in forwardedSlots" :key="name" #[name]="slotProps">
                <slot :name="name" v-bind="slotProps ?? {}" />
            </template>
        </VueFlow>
        <slot name="overlay" />
    </div>
</template>

<style scoped>
/* 画布壳占满父弹性容器；业务项目只需要提供外层高度约束 */
.canvas-workbench {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
}

.canvas-workbench :deep(.vue-flow) {
    flex: 1;
    width: 100%;
    height: 100%;
    min-height: 0;
}
</style>