# @huihuangex/canvas-react

React 18+ 画布壳，底层使用 `@xyflow/react 13.x`。

## 已提供

- `CanvasWorkbench`：封装 ReactFlowProvider + ReactFlow，统一视口恢复/保存防回写、最近端口 Handle 自动挂接、受控 `onEdgesChange` replace 提交、默认背景/控件/小地图和统一容器布局。
- 支持透传 ReactFlow 的 `nodeTypes`、`onNodesChange`、`onEdgesChange`、`onConnect`、节点/边事件和 `children` 自定义叠加层。
- `assignNearestEdgeHandles` / `resolvePortHandleIds`：与 Vue 壳复用 `@huihuangex/canvas-core` 的最近端口算法。
- 通过 `ref` 暴露 `fitView` / `setViewport` / `getViewport` / `getInstance` / `reassignNearestHandles`。

## 约定

- 项目内多画布通过同一个 `CanvasWorkbench` 入口接入，业务组件不直接重复封装 ReactFlow。
- 入口文件需引入一次 `@huihuangex/canvas-react/style.css`。
- 固定左右端口（`portMode='fixed-lr'`）时不修改边 Handle；只有 `portMode='nearest'` 时才需要受控 `onEdgesChange`。