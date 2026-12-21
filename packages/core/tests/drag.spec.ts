/**
 * Function: 拖拽纯函数回归测试——按画布 scale 换算位移与拖拽阈值判定。
 * Tech: vitest 纯函数测试，无 DOM 依赖。
 */
import { describe, expect, it } from 'vitest';
import { dragDelta, hasReachedDragThreshold } from '../src/drag';

describe('dragDelta', () => {
    it('按画布 scale 把屏幕位移换算为内容坐标位移', () => {
        expect(dragDelta({ clientX: 100, clientY: 100 }, { clientX: 140, clientY: 80 }, 2)).toEqual({ dx: 20, dy: -10 });
    });

    it('scale 非法或非正数时按 1 处理', () => {
        expect(dragDelta({ clientX: 0, clientY: 0 }, { clientX: 10, clientY: 5 }, 0)).toEqual({ dx: 10, dy: 5 });
        expect(dragDelta({ clientX: 0, clientY: 0 }, { clientX: 10, clientY: 5 }, Number.NaN)).toEqual({ dx: 10, dy: 5 });
    });
});

describe('hasReachedDragThreshold', () => {
    it('位移达到阈值才算拖拽（默认 4px）', () => {
        const start = { clientX: 0, clientY: 0 };
        expect(hasReachedDragThreshold(start, { clientX: 3, clientY: 0 })).toBe(false);
        expect(hasReachedDragThreshold(start, { clientX: 4, clientY: 0 })).toBe(true);
        expect(hasReachedDragThreshold(start, { clientX: 3, clientY: 4 })).toBe(true);
        expect(hasReachedDragThreshold(start, { clientX: 5, clientY: 5 }, 10)).toBe(false);
    });
});