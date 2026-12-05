# 项目指令

boringchat（仓库与内部代号 atoms，对标 atoms.dev）：一句话生成一个自包含网页应用。Void + React 19 + Cloudflare Workers，Agent 层是 `agents` 的 `PiHarness` 跑在 Durable Object 的 SQLite 上。

## 先读文档

`docs/` 是规格，代码实现文档。改契约先改文档，再改代码。

- `docs/architecture.md` 形状与取舍
- `docs/crew.md` 四个角色的边界
- `docs/generation.md` 生成质量的唯一真源
- `docs/protocol.md` 路由、类型、存储
- `docs/verify.md` 检查命令与冒烟步骤

`docs/generation.md` 与 `src/shared/roles.ts`、`src/shared/styles.ts`、`src/server/validate-app.ts` 必须逐字对齐。

## Void

完整文档随包发布在 `node_modules/void/docs/`。从 `guide/quickstart.md` 与 `reference/cli.md` 开始。命令走 `pnpm exec void …`。

- 路由在 `routes/`，文件路径就是 URL，导出 `GET` / `POST` / `DELETE`。
- Durable Object 在 `durable-objects/`，用 `defineDurableObject` 导出原生类。
- Drizzle schema 在 `db/schema.ts`，改完跑 `pnpm exec void db generate`。
- 环境变量在 `env.ts` 声明，本地从 shell 或 `.env` 读，生产用 `void secret put`。
- 改了路由或 schema 之后跑 `pnpm exec void prepare` 重新生成类型。

## 版本锁定

`agents@0.34.1` 的 peer 范围是 `~1.6.1`。四个 pi 包（`pi-durable`、`pi-ai`、`pi-schema`、`chord`）必须同版本。Pi 的存储格式不向下兼容：在 1.6 上跑过的会话，回滚到 1.5 读不出工具调用与模型请求。部署出问题向前修，不回滚。

`hono` 锁 `4.13.19`，与 void 内部那份一致。装成别的版本会出现两份类型，路由 handler 的 `c` 传不进工具函数。drizzle 的算子一律从 `void/db` 导入，不要直接 import `drizzle-orm`。

## 写代码

- 中文注释与文档，句子按 `docs/` 里已有的风格写：一句一个意思，命令句，不用套话。
- 类型：外部数据在边界解析成领域类型，内部信任类型。Pi 的数字 ID 用 `src/server/ids.ts` 的解码器过一遍。
- 每份状态只有一个主人。角色转录归各自的 conversation，产物归 `atoms.artifact`，项目索引归 D1。
- 产物只能是单文件 HTML。`write_app` 的校验器是真防线，不要绕过它。
- 不给模型 bash、exec 或文件系统。

## 检查

改完跑这三条，绿了才算完：

```bash
pnpm test
```

```bash
pnpm typecheck && pnpm lint
```

```bash
pnpm build
```

界面改动还要按 `docs/verify.md` 在浏览器里真点一遍。认产物，不认「能编译」。

## 模型

没有凭证时进入离线演示模式（`src/server/demo-provider.ts`），用 pi-ai 的 faux provider 脚本化扮演角色。它是演示用的替身，不是产品路径。改生成质量要改 `docs/generation.md` 与角色提示词，不是改演示脚本。