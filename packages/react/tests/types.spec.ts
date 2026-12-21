/**
 * Function: 校验 canvas-react 对外结构类型与 canvas-core 保持一致，避免两处类型漂移。
 * Tech: 纯类型断言，无运行时逻辑。
 */
import { describe, expect, it } from 'vitest';
import type {
    CanvasPort as CorePort,
    CanvasRect as CoreRect,
    CanvasViewport as CoreViewport
} from '@huihuangex/canvas-core';
import type { CanvasPort, CanvasRect, CanvasViewport } from '../src/types';

type AssertSame<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;

const sameRect: AssertSame<CanvasRect, CoreRect> = true;
const sameViewport: AssertSame<CanvasViewport, CoreViewport> = true;
const samePort: AssertSame<CanvasPort, CorePort> = true;

describe('canvas-react 公共类型', () => {
    it('与 canvas-core 结构一致', () => {
        expect([sameRect, sameViewport, samePort]).toEqual([true, true, true]);
    });
});