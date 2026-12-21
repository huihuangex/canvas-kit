/**
 * Function: React 画布壳对外的公共结构类型，保持与 @huihuangex/canvas-core 结构一致。
 * Integration: canvas-react 以自包含产物分发，公共声明不直接依赖 core 包；
 *              运行时仍复用 core 的纯函数，测试中做结构兼容断言。
 * Tech: 纯类型、无运行时依赖。
 */
export type CanvasPort = 'top' | 'right' | 'bottom' | 'left';
/** 节点矩形（左上角 x/y + 宽高） */
export interface CanvasRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** xyflow 等引擎通用的视口 { x, y, zoom } */
export interface CanvasViewport {
    x: number;
    y: number;
    zoom: number;
}
//# sourceMappingURL=types.d.ts.map