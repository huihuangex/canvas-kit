/**
 * Function: Vue 画布壳端口挂接回归测试——最近 Handle 分配、无变化保持原引用、自定义 Handle id。
 * Tech: vitest 纯函数测试，无 DOM 依赖。
 */
import { describe, expect, it } from 'vitest';
import type { CanvasRect } from '@huihuangex/canvas-core';
import { assignNearestEdgeHandles, resolvePortHandleIds } from '../src/handles';

const rects: Record<string, CanvasRect> = {
    a: { x: 0, y: 0, width: 100, height: 60 },
    right: { x: 300, y: 0, width: 100, height: 60 },
    below: { x: 0, y: 240, width: 100, height: 60 }
};

const getRect = (id: string): CanvasRect | null => rects[id] ?? null;

describe('resolvePortHandleIds', () => {
    it('默认使用 t/r/b/l，并允许项目覆盖部分 id', () => {
        expect(resolvePortHandleIds()).toEqual({ top: 't', right: 'r', bottom: 'b', left: 'l' });
        expect(resolvePortHandleIds({ right: 'out', left: 'in' })).toEqual({
            top: 't',
            right: 'out',
            bottom: 'b',
            left: 'in'
        });
    });
});

describe('assignNearestEdgeHandles', () => {
    it('按节点相对方向分配最近 Handle', () => {
        const edges = [
            { id: 'e1', source: 'a', target: 'right' },
            { id: 'e2', source: 'a', target: 'below' }
        ];
        expect(assignNearestEdgeHandles(edges, getRect)).toEqual([
            { id: 'e1', source: 'a', target: 'right', sourceHandle: 'r', targetHandle: 'l' },
            { id: 'e2', source: 'a', target: 'below', sourceHandle: 'b', targetHandle: 't' }
        ]);
    });

    it('所有边已挂在正确 Handle 时返回原数组引用', () => {
        const edges = [
            { id: 'e1', source: 'a', target: 'right', sourceHandle: 'r', targetHandle: 'l' }
        ];
        expect(assignNearestEdgeHandles(edges, getRect)).toBe(edges);
    });

    it('节点不存在时保持原边不动，避免破坏数据', () => {
        const edges = [{ id: 'e1', source: 'missing', target: 'right', sourceHandle: 'x', targetHandle: 'y' }];
        expect(assignNearestEdgeHandles(edges, getRect)).toBe(edges);
    });

    it('支持项目自定义 Handle id 映射', () => {
        const edges = [{ id: 'e1', source: 'a', target: 'right' }];
        expect(assignNearestEdgeHandles(edges, getRect, { right: 'out', left: 'in' })).toEqual([
            { id: 'e1', source: 'a', target: 'right', sourceHandle: 'out', targetHandle: 'in' }
        ]);
    });
});