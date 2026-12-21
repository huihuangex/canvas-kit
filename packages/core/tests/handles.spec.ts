/**
 * Function: 核心层最近端口 Handle 分配回归测试。
 * Tech: vitest 纯函数测试，无 DOM 依赖。
 */
import { describe, expect, it } from 'vitest';
import { assignNearestPortHandles, resolvePortHandleIds, type HandleAssignableEdge } from '../src/handles';
import type { CanvasRect } from '../src/ports';

const rects: Record<string, CanvasRect> = {
    a: { x: 0, y: 0, width: 100, height: 60 },
    right: { x: 300, y: 0, width: 100, height: 60 },
    below: { x: 0, y: 240, width: 100, height: 60 }
};
const getRect = (id: string): CanvasRect | null => rects[id] ?? null;

describe('resolvePortHandleIds', () => {
    it('默认 t/r/b/l 并允许覆盖', () => {
        expect(resolvePortHandleIds()).toEqual({ top: 't', right: 'r', bottom: 'b', left: 'l' });
        expect(resolvePortHandleIds({ right: 'out' })).toEqual({ top: 't', right: 'out', bottom: 'b', left: 'l' });
    });
});

describe('assignNearestPortHandles', () => {
    it('按相对位置分配最近 Handle', () => {
        const edges: HandleAssignableEdge[] = [
            { id: 'e1', source: 'a', target: 'right' },
            { id: 'e2', source: 'a', target: 'below' }
        ];
        expect(assignNearestPortHandles(edges, getRect)).toEqual([
            { id: 'e1', source: 'a', target: 'right', sourceHandle: 'r', targetHandle: 'l' },
            { id: 'e2', source: 'a', target: 'below', sourceHandle: 'b', targetHandle: 't' }
        ]);
    });

    it('已正确挂接或无节点时保持原引用', () => {
        const ok: HandleAssignableEdge[] = [{ id: 'e1', source: 'a', target: 'right', sourceHandle: 'r', targetHandle: 'l' }];
        expect(assignNearestPortHandles(ok, getRect)).toBe(ok);
        const missing: HandleAssignableEdge[] = [{ id: 'e2', source: 'missing', target: 'right', sourceHandle: 'x', targetHandle: 'y' }];
        expect(assignNearestPortHandles(missing, getRect)).toBe(missing);
    });

    it('支持自定义 Handle id', () => {
        const edges: HandleAssignableEdge[] = [{ id: 'e1', source: 'a', target: 'right' }];
        expect(assignNearestPortHandles(edges, getRect, { right: 'out', left: 'in' })).toEqual([
            { id: 'e1', source: 'a', target: 'right', sourceHandle: 'out', targetHandle: 'in' }
        ]);
    });
});