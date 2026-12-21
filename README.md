# canvas-kit

跨项目 Web 2D 画布公共层。底层使用 xyflow（Vue 用 `@xyflow/vue`，React 用 `@xyflow/react`），本仓库提供与框架无关的纯逻辑，以及 Vue / React 统一画布壳。

## 包结构

```text
packages/
  core/    # 纯 TS、零框架依赖：端口/边路由、缩放、拖拽、视口校验
  vue/     # Vue 3 统一画布壳 CanvasWorkbench（自包含产物）
  react/   # React 画布壳（待跨域网络管理接入时落地）
```

设计约定见 `docs/architecture.md`。

## 命令

```powershell
pnpm install
pnpm test
pnpm typecheck
pnpm build
```

## 消费方式

业务项目通过 GitHub tag / commit 依赖本仓库，不使用本机绝对路径：

```json
"@huihuangex/canvas-vue": "github:huihuangex/canvas-kit#v0.1.1&path:/packages/vue"
```

- 入口文件需引入一次 `@huihuangex/canvas-vue/style.css`。
- `packages/vue` 打包时已内含 core 运行时逻辑，业务项目只需安装 `@huihuangex/canvas-vue`，宿主提供 `vue` 与 `@xyflow/vue`。
- `packages/core`、`packages/vue` 的 `dist` 产物随仓库提交，供 Git 子目录依赖直接解析；改源码后先 `pnpm build` 再提交。