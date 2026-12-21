# @huihuangex/canvas-vue

Vue 3 画布壳，底层使用 `@xyflow/vue 2.x`。

## 已提供

- `CanvasWorkbench`：统一封装 VueFlow，接入视口恢复/保存防回写、节点/边 `v-model` 同步、最近端口 Handle 自动挂接、公共控件与 `node-*` / `edge-*` 插槽透传。
- `assignNearestEdgeHandles` / `resolvePortHandleIds`：端口到 xyflow Handle 的纯函数映射，复用 `@huihuangex/canvas-core` 的最近端口算法。
- 扩展 props：`portMode`、`portHandleIds`、`fallbackNodeSize`、`loadViewport`、`saveViewport`、`fitViewOptions`、`backgroundProps`、`controlsProps`、`minimapProps`。
- 未声明为 props/emits 的 VueFlow 配置与事件（如 `min-zoom`、`node-double-click`、`pane-context-menu`）通过 `$attrs` 透传给内部 VueFlow，复杂画布可保留自己的业务交互。

## 约定

- 项目内多画布必须通过同一个 `CanvasWorkbench` 入口接入，业务面板不得直接 import `@xyflow/vue`。
- 入口需引一次样式：`import '@huihuangex/canvas-vue/style.css';`（含 VueFlow 基础样式与画布壳布局）。
- 项目只负责节点/边数据、节点插槽内容和业务事件；视口、缩放、端口挂接由本包统一处理。

后续接入项目时再按实际需求增加布局、主题 token、菜单和撤销扩展点，不在没有消费者时提前抽象。