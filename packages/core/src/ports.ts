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

function round(value: number): number {
    return Math.round(value * 100) / 100;
}

/** 中心点 + 宽高 → 左上角矩形 */
export function rectFromCenter(center: CanvasPoint, width: number, height: number): CanvasRect {
    return { x: center.x - width / 2, y: center.y - height / 2, width, height };
}

/** 节点矩形中心 */
export function rectCenter(rect: CanvasRect): CanvasPoint {
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

/**
 * 就近选择连接点：按两节点中心连线方向，横向差占优走左右（右→左 / 左→右），
 * 纵向差占优走上下（下→上 / 上→下）。节点被拖动后重新调用即可实时换边。
 */
export function nearestCanvasPorts(
    from: CanvasRect,
    to: CanvasRect
): { sourcePort: CanvasPort; targetPort: CanvasPort } {
    const sourceCenter = rectCenter(from);
    const targetCenter = rectCenter(to);
    const dx = targetCenter.x - sourceCenter.x;
    const dy = targetCenter.y - sourceCenter.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
        return dx >= 0
            ? { sourcePort: 'right', targetPort: 'left' }
            : { sourcePort: 'left', targetPort: 'right' };
    }
    return dy >= 0
        ? { sourcePort: 'bottom', targetPort: 'top' }
        : { sourcePort: 'top', targetPort: 'bottom' };
}

/** 连接边中点锚点与外法线 */
export function canvasPortAnchor(rect: CanvasRect, port: CanvasPort): CanvasPortAnchor {
    switch (port) {
        case 'top':
            return { port, x: rect.x + rect.width / 2, y: rect.y, nx: 0, ny: -1 };
        case 'right':
            return { port, x: rect.x + rect.width, y: rect.y + rect.height / 2, nx: 1, ny: 0 };
        case 'bottom':
            return { port, x: rect.x + rect.width / 2, y: rect.y + rect.height, nx: 0, ny: 1 };
        case 'left':
        default:
            return { port, x: rect.x, y: rect.y + rect.height / 2, nx: -1, ny: 0 };
    }
}

/** 三次贝塞尔在任意 t 处的点（默认 t=0.5 中点） */
export function cubicPointAt(
    start: CanvasPoint,
    c1: CanvasPoint,
    c2: CanvasPoint,
    end: CanvasPoint,
    t = 0.5
): CanvasPoint {
    const mt = 1 - t;
    const a = mt * mt * mt;
    const b = 3 * mt * mt * t;
    const c = 3 * mt * t * t;
    const d = t * t * t;
    return {
        x: a * start.x + b * c1.x + c * c2.x + d * end.x,
        y: a * start.y + b * c1.y + c * c2.y + d * end.y
    };
}

/**
 * 生成一条按最近连接点挂接的边路径（起点、终点都在节点对应边的中点）。
 * - 默认按两侧外法线生成贝塞尔曲线；
 * - curve='straight' 生成直线连接（树状图用）；
 * - bend 沿弦法线平移两个控制点，双向边分别反向调用即得到对称两条弧线。
 */
export function routeCanvasPortEdge(
    from: CanvasRect,
    to: CanvasRect,
    options: RouteCanvasPortEdgeOptions = {}
): CanvasPortEdgeRoute {
    const nearest = nearestCanvasPorts(from, to);
    const sourcePort = options.sourcePort ?? nearest.sourcePort;
    const targetPort = options.targetPort ?? nearest.targetPort;
    const start = canvasPortAnchor(from, sourcePort);
    const end = canvasPortAnchor(to, targetPort);

    const chordX = end.x - start.x;
    const chordY = end.y - start.y;
    const distance = Math.hypot(chordX, chordY);
    const straight = options.curve === 'straight';
    const curveFactor = options.curveFactor ?? 0.4;
    const curve = straight
        ? 0
        : Math.max(options.curveMin ?? 16, Math.min(options.curveMax ?? 96, distance * curveFactor));

    let c1: CanvasPoint = { x: start.x + start.nx * curve, y: start.y + start.ny * curve };
    let c2: CanvasPoint = { x: end.x + end.nx * curve, y: end.y + end.ny * curve };

    const bend = options.bend ?? 0;
    if (bend !== 0) {
        // 弦方向接近 0 时退回节点中心方向，保证法线仍有定义
        let ux = chordX;
        let uy = chordY;
        let len = Math.hypot(ux, uy);
        if (len < 1e-6) {
            const fromCenter = rectCenter(from);
            const toCenter = rectCenter(to);
            ux = toCenter.x - fromCenter.x;
            uy = toCenter.y - fromCenter.y;
            len = Math.hypot(ux, uy) || 1;
        }
        const px = -uy / len;
        const py = ux / len;
        c1 = { x: c1.x + px * bend, y: c1.y + py * bend };
        c2 = { x: c2.x + px * bend, y: c2.y + py * bend };
    }

    const mid = cubicPointAt(start, c1, c2, end);
    const vertical =
        (sourcePort === 'top' || sourcePort === 'bottom') &&
        (targetPort === 'top' || targetPort === 'bottom');
    const path = `M ${round(start.x)} ${round(start.y)} C ${round(c1.x)} ${round(c1.y)}, ${round(c2.x)} ${round(c2.y)}, ${round(end.x)} ${round(end.y)}`;

    return {
        sourcePort,
        targetPort,
        start: { x: start.x, y: start.y },
        end: { x: end.x, y: end.y },
        c1,
        c2,
        mid,
        vertical,
        path
    };
}

/**
 * 边末端箭头三角形的 SVG path：按曲线终点切线方向回退绘制，避免依赖全局 marker id（多画布共存不冲突）。
 * 返回 `M tip L base+p L base-p Z`，tip 即 route.end。
 */
export function portEdgeArrowPath(
    route: CanvasPortEdgeRoute,
    options: { length?: number; halfWidth?: number } = {}
): string {
    const length = options.length ?? 9;
    const halfWidth = options.halfWidth ?? 3;
    let dx = route.end.x - route.c2.x;
    let dy = route.end.y - route.c2.y;
    let len = Math.hypot(dx, dy);
    if (len < 1e-6) {
        dx = route.end.x - route.start.x;
        dy = route.end.y - route.start.y;
        len = Math.hypot(dx, dy);
    }
    if (len < 1e-6) return '';
    const ux = dx / len;
    const uy = dy / len;
    const baseX = route.end.x - ux * length;
    const baseY = route.end.y - uy * length;
    const px = -uy * halfWidth;
    const py = ux * halfWidth;
    const fmt = (value: number): number => Math.round(value * 100) / 100;
    return `M ${fmt(route.end.x)} ${fmt(route.end.y)} L ${fmt(baseX + px)} ${fmt(baseY + py)} L ${fmt(baseX - px)} ${fmt(baseY - py)} Z`;
}

/** 边标签位置：纵向边放曲线右侧避让线条，横向/斜向边放中点上侧 */
export function portEdgeLabelPoint(
    route: CanvasPortEdgeRoute,
    options: { verticalOffsetX?: number; horizontalOffsetY?: number; verticalOffsetY?: number } = {}
): CanvasPoint {
    return route.vertical
        ? { x: route.mid.x + (options.verticalOffsetX ?? 38), y: route.mid.y + (options.verticalOffsetY ?? 3) }
        : { x: route.mid.x, y: route.mid.y + (options.horizontalOffsetY ?? -10) };
}