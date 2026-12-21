/**
 * 入口显式带 .js 扩展名：dist 产物由 Node/Vitest 以 ESM 直接加载时才能解析相对模块。
 * TypeScript（moduleResolution: Bundler）会把 .js 解析回对应的 .ts 源文件。
 */
export * from './ports.js';
export * from './zoom.js';
export * from './drag.js';
export * from './viewport.js';
export * from './handles.js';
//# sourceMappingURL=index.d.ts.map