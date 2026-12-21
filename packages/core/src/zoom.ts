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

const DEFAULT_MIN = 0.1;
const DEFAULT_MAX = 4;
const DEFAULT_ZOOM = 1;
const DEFAULT_PRECISION = 100;
const DEFAULT_STEP_ALIGNMENT = 0.05;

function resolveOptions(options: ZoomOptions = {}): Required<ZoomOptions> {
    const min = Number.isFinite(options.min) ? (options.min as number) : DEFAULT_MIN;
    const max = Number.isFinite(options.max) ? (options.max as number) : DEFAULT_MAX;
    const defaultZoom = Number.isFinite(options.defaultZoom) ? (options.defaultZoom as number) : DEFAULT_ZOOM;
    const precision = Number.isFinite(options.precision) && (options.precision as number) > 0
        ? (options.precision as number)
        : DEFAULT_PRECISION;
    return { min, max, defaultZoom, precision };
}

/** 收敛到 [min, max] 并按 precision 取整；非有限数回退默认比例 */
export function clampZoom(value: number, options: ZoomOptions = {}): number {
    const { min, max, defaultZoom, precision } = resolveOptions(options);
    if (!Number.isFinite(value)) return defaultZoom;
    const bounded = Math.min(max, Math.max(min, value));
    return Math.round(bounded * precision) / precision;
}

/** 持久化读取白名单：非 number 回退默认比例，数值统一 clamp */
export function sanitizeZoom(value: unknown, options: ZoomOptions = {}): number {
    return typeof value === 'number' ? clampZoom(value, options) : resolveOptions(options).defaultZoom;
}

/**
 * 按比例步进（滚轮常用 1.1 / 0.9）：保持 alignment 对齐（默认 5%），避免出现零碎比例。
 */
export function stepZoom(
    current: number,
    ratio: number,
    options: ZoomOptions & { alignment?: number } = {}
): number {
    const { alignment = DEFAULT_STEP_ALIGNMENT, ...zoomOptions } = options;
    const safeAlignment = Number.isFinite(alignment) && alignment > 0 ? alignment : DEFAULT_STEP_ALIGNMENT;
    const raw = current * ratio;
    const aligned = Math.round(raw / safeAlignment) * safeAlignment;
    return clampZoom(Number(aligned.toFixed(6)), zoomOptions);
}

/**
 * 适应视图比例：让整张画布落在可用区域内。
 * 默认只缩小不放大（上限为 defaultZoom），且受最小可读比例约束。
 */
export function fitZoom(
    contentWidth: number,
    contentHeight: number,
    availableWidth: number,
    availableHeight: number,
    options: FitZoomOptions = {}
): number {
    const { allowUpscale = false, ...zoomOptions } = options;
    const resolved = resolveOptions(zoomOptions);
    if (
        !Number.isFinite(contentWidth) || contentWidth <= 0 ||
        !Number.isFinite(contentHeight) || contentHeight <= 0 ||
        !Number.isFinite(availableWidth) || availableWidth <= 0 ||
        !Number.isFinite(availableHeight) || availableHeight <= 0
    ) {
        return resolved.defaultZoom;
    }
    const raw = Math.min(
        availableWidth / contentWidth,
        availableHeight / contentHeight,
        allowUpscale ? Number.POSITIVE_INFINITY : resolved.defaultZoom
    );
    return clampZoom(raw, zoomOptions);
}