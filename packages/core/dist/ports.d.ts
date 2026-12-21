/**
 * Function: 画布公共连线层——节点四边连接点（上/右/下/左）最近挂接与贝塞尔曲线生成。
 * Integration: 业务画布通过 canvas-kit 使用本模块；Vue/React 壳只负责把节点矩形与端口规则接入引擎，
 *              不重复实现最近端口判定。矩形坐标统一为左上角 x/y + width/height。
 * Tech: 纯函数、无 DOM 依赖。最近边规则：|dx| >= |dy| 走左右边，否则走上下边；
 *       曲线控制点沿连接边外法线伸出，bend 用于双向弧线对称错开。
 */
export type CanvasPort = 'top' | 'right' | 'bottom' | 'left';
export interface CanvasPoint {
    x: number;
    y: number;
}
/** 节点矩形（左上角坐标） */
export interface CanvasRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface CanvasPortAnchor extends CanvasPoint {
    port: CanvasPort;
    /** 连接边外法线（决定曲线离边方向） */
    nx: number;
    ny: number;
}
export interface RouteCanvasPortEdgeOptions {
    /** 曲线类型：auto = 按外法线贝塞尔；straight = 直线端口连接（树状图用） */
    curve?: 'auto' | 'straight';
    /** 控制点伸出长度 = clamp(两端距离 × factor, min, max) */
    curveFactor?: number;
    curveMin?: number;
    curveMax?: number;
    /** 沿起终点连线的法线方向额外偏移控制点，用于双向关系弧线左右/上下错开 */
    bend?: number;
    /** 固定起点端口（如思维导图始终右→左）；未传按最近端口自动选择 */
    sourcePort?: CanvasPort;
    /** 固定终点端口（如思维导图始终右→左）；未传按最近端口自动选择 */
    targetPort?: CanvasPort;
}
export interface CanvasPortEdgeRoute {
    sourcePort: CanvasPort;
    targetPort: CanvasPort;
    start: CanvasPoint;
    end: CanvasPoint;
    c1: CanvasPoint;
    c2: CanvasPoint;
    /** 三次贝塞尔中点（t=0.5），用于放边标签 */
    mid: CanvasPoint;
    /** 是否上下连接边（纵向边），供标签避让与样式判断 */
    vertical: boolean;
    /** SVG path 的 d 属性 */
    path: string;
}
/** 中心点 + 宽高 → 左上角矩形 */
export declare function rectFromCenter(center: CanvasPoint, width: number, height: number): CanvasRect;
/** 节点矩形中心 */
export declare function rectCenter(rect: CanvasRect): CanvasPoint;
/**
 * 就近选择连接点：按两节点中心连线方向，横向差占优走左右（右→左 / 左→右），
 * 纵向差占优走上下（下→上 / 上→下）。节点被拖动后重新调用即可实时换边。
 */
export declare function nearestCanvasPorts(from: CanvasRect, to: CanvasRect): {
    sourcePort: CanvasPort;
    targetPort: CanvasPort;
};
/** 连接边中点锚点与外法线 */
export declare function canvasPortAnchor(rect: CanvasRect, port: CanvasPort): CanvasPortAnchor;
/** 三次贝塞尔在任意 t 处的点（默认 t=0.5 中点） */
export declare function cubicPointAt(start: CanvasPoint, c1: CanvasPoint, c2: CanvasPoint, end: CanvasPoint, t?: number): CanvasPoint;
/**
 * 生成一条按最近连接点挂接的边路径（起点、终点都在节点对应边的中点）。
 * - 默认按两侧外法线生成贝塞尔曲线；
 * - curve='straight' 生成直线连接（树状图用）；
 * - bend 沿弦法线平移两个控制点，双向边分别反向调用即得到对称两条弧线。
 */
export declare function routeCanvasPortEdge(from: CanvasRect, to: CanvasRect, options?: RouteCanvasPortEdgeOptions): CanvasPortEdgeRoute;
/**
 * 边末端箭头三角形的 SVG path：按曲线终点切线方向回退绘制，避免依赖全局 marker id（多画布共存不冲突）。
 * 返回 `M tip L base+p L base-p Z`，tip 即 route.end。
 */
export declare function portEdgeArrowPath(route: CanvasPortEdgeRoute, options?: {
    length?: number;
    halfWidth?: number;
}): string;
/** 边标签位置：纵向边放曲线右侧避让线条，横向/斜向边放中点上侧 */
export declare function portEdgeLabelPoint(route: CanvasPortEdgeRoute, options?: {
    verticalOffsetX?: number;
    horizontalOffsetY?: number;
    verticalOffsetY?: number;
}): CanvasPoint;
//# sourceMappingURL=ports.d.ts.map