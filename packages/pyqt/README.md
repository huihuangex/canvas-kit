# canvas-kit-pyqt

跨项目 PyQt5 2D 画布公共层，能力口径与 `canvas-kit/core`（ports / zoom / viewport / drag）保持一致；`CanvasWorkbench` 对应 Web 的 `CanvasWorkbench`，只负责画布基础能力，不写业务判断。

```python
from canvas_kit_pyqt import CanvasNodeItem, CanvasWorkbench, route_canvas_port_edge
```

- 端口/边路由：`ports.py`（最近端口、固定端口、straight/bezier、bend、箭头/标签位置）
- 缩放/视口/拖拽纯逻辑：`zoom.py`、`viewport.py`、`drag.py`
- Qt 画布壳：`workbench.py`（QGraphicsView + QGraphicsScene，节点拖拽限位、连线实时跟随、右键/拖拽信号、滚轮缩放、适应/100%、视口读写）

业务面板只通过 `CanvasWorkbench` 注入节点/边与样式，菜单、弹窗、数据持久化仍留在各项目 Controller。