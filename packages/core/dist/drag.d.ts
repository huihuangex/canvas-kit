/**
 * Function: 画布节点拖拽的纯计算——屏幕位移按当前缩放换算为内容坐标位移，以及拖拽阈值判定。
 * Integration: 画布壳与业务拖拽模块共用；事件捕获、点击去抖等 DOM 交互留在壳或业务层。
 * Tech: 纯函数、无 DOM 依赖；scale 非正数/非法时按 1 处理。
 */
export interface PointerPosition {
    clientX: number;
    clientY: number;
}
export interface DragDelta {
    dx: number;
    dy: number;
}
/** 屏幕指针位移 → 内容坐标位移（除以当前画布 scale） */
export declare function dragDelta(start: PointerPosition, current: PointerPosition, scale?: number): DragDelta;
/** 指针移动距离是否已达到拖拽阈值（达到即视为拖拽，用于区分点击与拖动） */
export declare function hasReachedDragThreshold(start: PointerPosition, current: PointerPosition, threshold?: number): boolean;
//# sourceMappingURL=drag.d.ts.map