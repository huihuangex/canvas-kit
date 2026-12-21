/**
 * Function: 画布缩放的纯计算——缩放范围收敛、非法值回退、按比例步进、适应视图。
 * Integration: 各业务画布统一调用本模块，可传入自己的范围常量；禁止在面板内重写 clamp/step/fit 逻辑。
 * Tech: 纯函数、无 DOM 依赖；缩放值按 precision 取整（默认 1%），步进按 alignment 对齐（默认 5%）。
 */
export interface ZoomOptions {
    /** 最小缩放比例 */
    min?: number;
    /** 最大缩放比例 */
    max?: number;
    /** 默认/复位比例；非法值回退到它 */
    defaultZoom?: number;
    /** 取整精度：100 = 1% 精度 */
    precision?: number;
}
export interface FitZoomOptions extends ZoomOptions {
    /** 内容小于可视区时是否允许放大，默认 false（只缩小不放大） */
    allowUpscale?: boolean;
}
/** 收敛到 [min, max] 并按 precision 取整；非有限数回退默认比例 */
export declare function clampZoom(value: number, options?: ZoomOptions): number;
/** 持久化读取白名单：非 number 回退默认比例，数值统一 clamp */
export declare function sanitizeZoom(value: unknown, options?: ZoomOptions): number;
/**
 * 按比例步进（滚轮常用 1.1 / 0.9）：保持 alignment 对齐（默认 5%），避免出现零碎比例。
 */
export declare function stepZoom(current: number, ratio: number, options?: ZoomOptions & {
    alignment?: number;
}): number;
/**
 * 适应视图比例：让整张画布落在可用区域内。
 * 默认只缩小不放大（上限为 defaultZoom），且受最小可读比例约束。
 */
export declare function fitZoom(contentWidth: number, contentHeight: number, availableWidth: number, availableHeight: number, options?: FitZoomOptions): number;
//# sourceMappingURL=zoom.d.ts.map