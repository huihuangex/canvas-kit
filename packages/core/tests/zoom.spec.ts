/**
 * Function: 缩放纯函数回归测试——范围收敛、非法值回退、步进对齐、适应视图。
 * Tech: vitest 纯函数测试，无 DOM 依赖。
 */
import { describe, expect, it } from 'vitest';
import { clampZoom, fitZoom, sanitizeZoom, stepZoom } from '../src/zoom';

const mindMapOptions = { min: 0.6, max: 1.8, defaultZoom: 1 };

describe('clampZoom / sanitizeZoom', () => {
    it('使用调用方范围并按 1% 取整，非法值回退默认比例', () => {
        expect(clampZoom(0.2, mindMapOptions)).toBe(0.6);
        expect(clampZoom(3, mindMapOptions)).toBe(1.8);
        expect(clampZoom(1.234, mindMapOptions)).toBe(1.23);
        expect(clampZoom(Number.NaN, mindMapOptions)).toBe(1);
        expect(clampZoom(Number.POSITIVE_INFINITY, mindMapOptions)).toBe(1);
        expect(sanitizeZoom('1.2', mindMapOptions)).toBe(1);
        expect(sanitizeZoom(null, mindMapOptions)).toBe(1);
        expect(sanitizeZoom(1.2, mindMapOptions)).toBe(1.2);
    });

    it('默认范围为 0.1~4', () => {
        expect(clampZoom(0.01)).toBe(0.1);
        expect(clampZoom(10)).toBe(4);
    });
});

describe('stepZoom', () => {
    it('按比例步进并保持 5% 对齐，边界处停止', () => {
        expect(stepZoom(1, 1.1, mindMapOptions)).toBe(1.1);
        expect(stepZoom(1, 0.9, mindMapOptions)).toBe(0.9);
        expect(stepZoom(1.1, 1.1, mindMapOptions)).toBe(1.2);
        expect(stepZoom(0.6, 0.9, mindMapOptions)).toBe(0.6);
        expect(stepZoom(1.8, 1.1, mindMapOptions)).toBe(1.8);
    });

    it('支持自定义对齐步长', () => {
        expect(stepZoom(1, 1.1, { ...mindMapOptions, alignment: 0.1 })).toBe(1.1);
        expect(stepZoom(1.05, 1.1, { ...mindMapOptions, alignment: 0.1 })).toBe(1.2);
    });
});

describe('fitZoom', () => {
    it('默认只缩小不放大，并受最小比例约束', () => {
        expect(fitZoom(1000, 500, 300, 300, mindMapOptions)).toBe(0.6);
        expect(fitZoom(1000, 500, 600, 600, mindMapOptions)).toBe(0.6);
        expect(fitZoom(1000, 500, 800, 600, mindMapOptions)).toBe(0.8);
        expect(fitZoom(200, 100, 800, 600, mindMapOptions)).toBe(1);
    });

    it('尺寸缺失时回退默认比例', () => {
        expect(fitZoom(0, 0, 800, 600, mindMapOptions)).toBe(1);
        expect(fitZoom(1000, 500, 0, 600, mindMapOptions)).toBe(1);
    });

    it('allowUpscale=true 时允许放大到范围上限内', () => {
        expect(fitZoom(200, 100, 800, 600, { ...mindMapOptions, allowUpscale: true })).toBe(1.8);
    });
});