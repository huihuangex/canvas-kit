/**
 * Function: 视口状态校验回归测试——有限数检查、zoom 必须为正、归一化副本。
 * Tech: vitest 纯函数测试，无 DOM 依赖。
 */
import { describe, expect, it } from 'vitest';
import { isCanvasViewport, normalizeCanvasViewport } from '../src/viewport';

describe('CanvasViewport 校验', () => {
    it('接受有限数且 zoom > 0 的视口', () => {
        const viewport = { x: 12, y: -34, zoom: 0.9 };
        expect(isCanvasViewport(viewport)).toBe(true);
        expect(normalizeCanvasViewport(viewport)).toEqual(viewport);
        expect(normalizeCanvasViewport(viewport)).not.toBe(viewport);
    });

    it('拒绝缺失字段、非有限数与非正视口缩放', () => {
        expect(isCanvasViewport(null)).toBe(false);
        expect(isCanvasViewport({ x: 1, y: 2 })).toBe(false);
        expect(isCanvasViewport({ x: 1, y: 2, zoom: 0 })).toBe(false);
        expect(isCanvasViewport({ x: 1, y: 2, zoom: -1 })).toBe(false);
        expect(isCanvasViewport({ x: Number.NaN, y: 2, zoom: 1 })).toBe(false);
        expect(isCanvasViewport({ x: '1', y: 2, zoom: 1 })).toBe(false);
        expect(normalizeCanvasViewport({ x: 1, y: 2, zoom: Number.POSITIVE_INFINITY })).toBeNull();
    });
});