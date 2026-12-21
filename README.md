# canvas-kit

跨项目 Web 2D 画布公共层。底层使用 xyflow（Vue 用 `@xyflow/vue`，React 用 `@xyflow/react`），本仓库提供与框架无关的纯逻辑，以及 Vue / React 统一画布壳。

## 包结构

```text
packages/
  core/    # 纯 TS、零框架依赖：端口/边路由、缩放、拖拽计算
  vue/     # Vue 3 画布壳（待关系网样板迁移时落地）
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

各业务项目通过 GitHub tag 依赖本仓库，不要用本机绝对路径：

```json
"@huihuangex/canvas-core": "github:huihuangex/canvas-kit#v0.1.0"
```