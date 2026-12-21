# canvas-kit 架构约定

## 目标

- 同一项目内有多张画布时，只允许存在一套画布基础实现，业务面板通过项目内唯一画布壳接入。
- Web 2D 画布共用底层引擎（xyflow）与 `canvas-kit` 产品层（`core` / `vue` / `react`）；Qt 原生 2D 画布共用 `canvas-kit/packages/pyqt`，端口路由、缩放/视口、拖拽上报保持与 `core` 同口径。
- 3D 视口不并入本仓库。

## 分层

```text
业务面板
  ↓ 只能依赖项目内唯一画布入口
Web：CanvasWorkbench（canvas-kit/vue | react）      Qt：CanvasWorkbench（canvas-kit/pyqt）
  ↓                                                    ↓
@xyflow/vue | @xyflow/react                          QGraphicsView / QGraphicsScene
  ↑                                                    ↑
canvas-kit/core（纯 TS 逻辑）                        canvas_kit_pyqt 纯逻辑（ports/zoom/viewport/drag）
```

## 边界

- `core` 只放无 DOM、无框架依赖的纯函数与类型。
- `vue` / `react` 统一负责视口、缩放、平移、节点拖拽、节点/边同步规则、菜单、主题和扩展点。
- `pyqt` 负责 Qt 版公共节点/边（端口路由、straight/bezier）、视口/缩放/视口读写、拖拽/右键信号和节点限位；菜单、弹窗、业务数据、持久化、地形图层等留在项目适配层。
- 布局算法、节点/边具体内容、业务持久化留在各项目，通过 `layout`、`nodeTypes`、`edgeTypes`、`persistence` 等扩展点接入。
- 禁止在公共包内写项目判断；单项目专属需求做成插件或留在项目适配层。
- 多画布项目必须通过门禁禁止业务面板绕过统一画布入口直接依赖底层引擎或重复实现端口/视口算法。