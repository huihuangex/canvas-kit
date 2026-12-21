/**
 * Function: 端口与连线几何回归测试——四边最近连接点、路径生成、双向弧线、标签位置。
 * Tech: vitest 纯函数测试，无 DOM 依赖。
 */
import { describe, expect, it } from 'vitest';
import {
    canvasPortAnchor,
    cubicPointAt,
    nearestCanvasPorts,
    portEdgeArrowPath,
    portEdgeLabelPoint,
    rectCenter,
    rectFromCenter,
    routeCanvasPortEdge
} from '../src/ports';

const rect = (x: number, y: number, width = 100, height = 60) => ({ x, y, width, height });

describe('nearestCanvasPorts 四边最近连接点', () => {
    const base = rect(0, 0);

    it('目标在右侧 → 源右 / 目标左；目标在左侧则相反', () => {
        expect(nearestCanvasPorts(base, rect(300, 10))).toEqual({ sourcePort: 'right', targetPort: 'left' });
        expect(nearestCanvasPorts(rect(300, 10), base)).toEqual({ sourcePort: 'left', targetPort: 'right' });
    });

    it('目标在下方 → 源下 / 目标上；目标在上方则相反', () => {
        expect(nearestCanvasPorts(base, rect(20, 240))).toEqual({ sourcePort: 'bottom', targetPort: 'top' });
        expect(nearestCanvasPorts(rect(20, 240), base)).toEqual({ sourcePort: 'top', targetPort: 'bottom' });
    });

    it('横向差占优走左右，纵向差占优走上下（|=| 归横向）', () => {
        expect(nearestCanvasPorts(base, rect(150, 100))).toEqual({ sourcePort: 'right', targetPort: 'left' });
        expect(nearestCanvasPorts(base, rect(100, 150))).toEqual({ sourcePort: 'bottom', targetPort: 'top' });
    });
});

describe('routeCanvasPortEdge 公共路径生成', () => {
    it('横向相邻：端点落在右/左边中点并生成贝塞尔曲线', () => {
        const from = rect(0, 0);
        const to = rect(300, 20);
        const route = routeCanvasPortEdge(from, to);
        expect(route.sourcePort).toBe('right');
        expect(route.targetPort).toBe('left');
        expect(route.start).toEqual({ x: 100, y: 30 });
        expect(route.end).toEqual({ x: 300, y: 50 });
        expect(route.vertical).toBe(false);
        expect(route.path.startsWith('M 100 30 C ')).toBe(true);
        expect(route.path.endsWith(', 300 50')).toBe(true);
        expect(route.c1.x).toBeGreaterThan(route.start.x);
        expect(route.c2.x).toBeLessThan(route.end.x);
    });

    it('纵向相邻：端点落在下/上边中点并标记 vertical', () => {
        const route = routeCanvasPortEdge(rect(0, 0), rect(20, 220));
        expect(route.sourcePort).toBe('bottom');
        expect(route.targetPort).toBe('top');
        expect(route.start).toEqual({ x: 50, y: 60 });
        expect(route.end).toEqual({ x: 70, y: 220 });
        expect(route.vertical).toBe(true);
        expect(route.path.startsWith('M 50 60 C ')).toBe(true);
    });

    it('curve=straight 时控制点贴在两端（直线端口连接）', () => {
        const route = routeCanvasPortEdge(rect(0, 0), rect(20, 220), { curve: 'straight' });
        expect(route.c1).toEqual(route.start);
        expect(route.c2).toEqual(route.end);
        expect(route.path).toBe('M 50 60 C 50 60, 70 220, 70 220');
    });

    it('固定端口优先于最近端口：纵向远距离父子节点可强制右→左', () => {
        const from = rect(0, 0);
        const to = rect(200, 400);
        expect(nearestCanvasPorts(from, to)).toEqual({ sourcePort: 'bottom', targetPort: 'top' });
        const route = routeCanvasPortEdge(from, to, { sourcePort: 'right', targetPort: 'left' });
        expect(route.sourcePort).toBe('right');
        expect(route.targetPort).toBe('left');
        expect(route.start).toEqual({ x: 100, y: 30 });
        expect(route.end).toEqual({ x: 200, y: 430 });
        expect(route.vertical).toBe(false);
    });

    it('双向边同一 bend 反向调用得到弦两侧对称弧线', () => {
        const from = rect(0, 0);
        const to = rect(300, 0);
        const forward = routeCanvasPortEdge(from, to, { bend: 26 });
        const backward = routeCanvasPortEdge(to, from, { bend: 26 });
        const chordMidY = 30;
        expect(forward.mid.y - chordMidY).toBeCloseTo(-(backward.mid.y - chordMidY), 5);
        expect(forward.mid.y).not.toBeCloseTo(backward.mid.y, 1);
    });

    it('标签位置：纵向边放曲线右侧，横向边放曲线上方', () => {
        const vertical = routeCanvasPortEdge(rect(0, 0), rect(0, 220));
        const horizontal = routeCanvasPortEdge(rect(0, 0), rect(300, 0));
        expect(portEdgeLabelPoint(vertical).x).toBeGreaterThan(vertical.mid.x);
        expect(portEdgeLabelPoint(horizontal).y).toBeLessThan(horizontal.mid.y);
        expect(portEdgeLabelPoint(horizontal, { horizontalOffsetY: -6 }).y).toBeCloseTo(horizontal.mid.y - 6, 5);
    });

    it('portEdgeArrowPath：箭头尖端落在终点，退化为零长度边时返回空串', () => {
        const route = routeCanvasPortEdge(rect(0, 0), rect(300, 0));
        const arrow = portEdgeArrowPath(route);
        expect(arrow).toMatch(/^M [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+ L [-\d.]+ [-\d.]+ Z$/);
        expect(arrow.startsWith(`M ${route.end.x} ${route.end.y} L`)).toBe(true);
        expect(portEdgeArrowPath({ ...route, start: { x: 1, y: 1 }, end: { x: 1, y: 1 }, c2: { x: 1, y: 1 } })).toBe('');
    });
});

describe('矩形/中心点与贝塞尔取样工具', () => {
    it('rectFromCenter / rectCenter 互逆；canvasPortAnchor 四条边中点正确', () => {
        const center = { x: 200, y: 150 };
        const box = rectFromCenter(center, 100, 60);
        expect(box).toEqual({ x: 150, y: 120, width: 100, height: 60 });
        expect(rectCenter(box)).toEqual(center);
        expect(canvasPortAnchor(box, 'top')).toMatchObject({ x: 200, y: 120, nx: 0, ny: -1 });
        expect(canvasPortAnchor(box, 'right')).toMatchObject({ x: 250, y: 150, nx: 1, ny: 0 });
        expect(canvasPortAnchor(box, 'bottom')).toMatchObject({ x: 200, y: 180, nx: 0, ny: 1 });
        expect(canvasPortAnchor(box, 'left')).toMatchObject({ x: 150, y: 150, nx: -1, ny: 0 });
    });

    it('cubicPointAt t=0/0.5/1 落在起点/中点/终点', () => {
        const start = { x: 0, y: 0 };
        const c1 = { x: 10, y: 0 };
        const c2 = { x: 20, y: 0 };
        const end = { x: 30, y: 0 };
        expect(cubicPointAt(start, c1, c2, end, 0)).toEqual(start);
        expect(cubicPointAt(start, c1, c2, end, 0.5)).toEqual({ x: 15, y: 0 });
        expect(cubicPointAt(start, c1, c2, end, 1)).toEqual(end);
    });
});