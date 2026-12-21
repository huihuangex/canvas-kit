# canvas-kit

跨项目 2D 画布公共层。Web 端底层使用 xyflow（Vue 用 `@xyflow/vue`，React 用 `@xyflow/react`），Qt 端基于 PyQt5 `QGraphicsView`；本仓库提供与框架无关的纯逻辑，以及 Vue / React / PyQt 统一画布壳。

## 包结构

```text
packages/
  core/    # 纯 TS、零框架依赖：端口/边路由、缩放、拖拽、视口校验、最近端口 Handle 分配
  vue/     # Vue 3 统一画布壳 CanvasWorkbench（自包含产物）
  react/   # React 统一画布壳 CanvasWorkbench（自包含产物）
  pyqt/    # PyQt5 公共层：同口径端口/缩放/视口/拖拽纯逻辑 + QGraphicsView CanvasWorkbench
```

设计约定见 `docs/architecture.md`。

## 命令

```powershell
pnpm install
pnpm test
pnpm typecheck
pnpm build

# PyQt5 公共层测试（Windows 上若环境同时装了 PySide6，需强制 pytest-qt 用 PyQt5）
$env:PYTEST_QT_API = 'pyqt5'
$env:QT_QPA_PLATFORM = 'offscreen'
python -m pytest packages/pyqt/tests
```

## 消费方式

业务项目通过 GitHub tag / commit 依赖本仓库，不使用本机绝对路径。

Web：

```json
"@huihuangex/canvas-vue": "github:huihuangex/canvas-kit#v0.3.4&path:/packages/vue",
"@huihuangex/canvas-react": "github:huihuangex/canvas-kit#v0.3.4&path:/packages/react"
```

Qt（`requirements.txt`）：

```text
canvas-kit-pyqt @ git+https://github.com/huihuangex/canvas-kit.git@pyqt-v0.1.0#subdirectory=packages/pyqt
```

- Web 入口文件需引入一次对应样式：`@huihuangex/canvas-vue/style.css` 或 `@huihuangex/canvas-react/style.css`。
- `packages/vue`、`packages/react` 打包时已内含 core 运行时逻辑，业务项目只需安装对应框架包，宿主提供框架与 xyflow 包。
- `packages/core`、`packages/vue`、`packages/react` 的 `dist` 产物随仓库提交，供 Git 子目录依赖直接解析；改源码后先 `pnpm build` 再提交。
- `packages/pyqt` 源码随仓库提交，PyQt 项目通过 `requirements.txt` 的 Git tag 子目录依赖安装，不在各项目复制一份画布实现。

## 使用项目

当前已实际接入本仓库的项目（仅列已接入的，有画布但未迁移的项目不计入）：

| 项目 | 使用包 | 当前画布 |
| --- | --- | --- |
| `py-web-ai文字冒险` | `canvas-vue`、`canvas-core` | 世界地图、LangGraph、Storyline、Relationship |
| `node-web-关系网系统` | `canvas-vue` | 关系网画布 |
| `go-wails-跨域网络管理` | `canvas-react` | 跨域设备拓扑 |
| `node-web-agentic视频管理` | `canvas-vue` | agentic 流程画布 |
| `node-web-黑火企业管理系统` | `canvas-vue`、`canvas-core` | 部门思维导图 |
| `py-qt-三国群英传面板` | `canvas-kit-pyqt` | Qt 地图画布 |

版本以各项目自身的 `package.json` / `requirements.txt` 依赖声明为准。