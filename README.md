# boringchat

一句话生成一个能运行的自包含网页应用：四个 agent 角色分工（写需求、定风格、写代码、验收），产物是单文件 HTML，右侧 iframe 当场能点。

在线版：<https://boringchat.io> · 源码：<https://github.com/buildFang/boringchat> · 实现说明见 [NOTES.md](NOTES.md)

这是对标 atoms.dev 一类「智能体生成应用」能力的自研实现，不是 Atoms 的克隆。

整条流水线跑在一个 Cloudflare Durable Object 的 SQLite 上。对象被驱逐、开发服务器重启、模型请求断线，都不丢工作。

## 跑起来

```bash
pnpm install
```

```bash
pnpm dev
```

打开终端打印的地址（通常是 `http://localhost:5173`）。首页画廊里有三个手写示例，不依赖模型，立刻能玩。

没有模型凭证时，boringchat 进入**离线演示模式**：用 pi-ai 自带的 faux provider 脚本化扮演四个角色。会话、工具、校验、Durable Object 存储走的都是真实路径，只有模型这一段是脚本，产物从内置的四种应用模板按选定风格渲染。首页会明确标出这个模式。

## 接真实模型

两条路，任选一条。

**兼容端点。** 写进 `atoms/.env`（已 gitignore），或从 shell 传入：

```ini
ATOMS_MODEL_BASE_URL=https://your-endpoint/v1
ATOMS_MODEL_API_KEY=sk-...
ATOMS_MODEL=your-model-id
```

支持两种 wire 格式：`openai-completions`（`/chat/completions`）与 `anthropic-messages`（`/v1/messages`）。base URL 里带 `/anthropic` 时自动选后者，也可以用 `ATOMS_MODEL_API` 显式指定。

**Cloudflare AI Gateway。** 先登录，再用 `@cf/…` 或 `<provider>/<id>` 形式的模型 id：

```bash
pnpm exec void cloudflare login
```

```bash
ATOMS_MODEL=anthropic/claude-opus-4.8 pnpm dev
```

凭证由 Gateway 持有（Unified Billing 或存在 Gateway 上的 BYOK key），Worker 里没有厂商密钥。

打开 `/api/config` 确认 `modelReady` 为 `true`、`demo` 为 `false`。

想强制关掉离线演示模式，设 `ATOMS_DEMO=0`。

## 检查

```bash
pnpm test
```

```bash
pnpm typecheck && pnpm lint && pnpm build
```

浏览器冒烟步骤见 [docs/verify.md](docs/verify.md)。

## 部署

```bash
pnpm exec void cloudflare login
```

```bash
pnpm exec void deploy --platform cloudflare
```

生产的服务端值用 `void secret put` 设置，`void deploy` 不会上传 `.env`。

## 文档

先读文档再读代码。契约改动先改文档。

- [docs/architecture.md](docs/architecture.md) — 形状、状态的主人、每个取舍的代价
- [docs/crew.md](docs/crew.md) — 四个角色各自解决什么，边界在哪
- [docs/generation.md](docs/generation.md) — 公共约束、六个风格方向、角色提示词、工具判据
- [docs/protocol.md](docs/protocol.md) — 路由、SSE、类型、存储、模型配置
- [docs/verify.md](docs/verify.md) — 检查命令与冒烟步骤
- [NOTES.md](NOTES.md) — 实现思路与关键取舍、完成程度、扩展计划

## 当前状态

已验证：

- `pnpm test` 46 项全过，`pnpm typecheck`、`pnpm lint`、`pnpm build` 全绿，零 warning。
- **线上部署已上线**：<https://boringchat.io>，模型 `deepseek-flash`。线上实测一句话到产物全流程约 3 分钟；工程师写出 v1 注入字体后 111.5 KB 超过 96 KB 校验上限，工具读回真实大小后自我修正重写出 v2，评审逐条判定通过；番茄钟走秒、暂停正常，追问落地「今日完成」计数，刷新后泳道历史与版本完整。
- **真实模型端到端跑通。** 端点 `https://open.bigmodel.cn/api/anthropic`，模型 `glm-5.3-flash`，走 `anthropic-messages`。输入「做个番茄钟，专注 25 分钟休息 5 分钟，到点提醒我」并指定瑞士工业风格：制作人写出 8 条需求，视觉总监给出 Archivo Black + JetBrains Mono 与完整色值，工程师写出 93.7 KB 单文件应用，评审员逐条判定后 pass。浏览器实测点开始秒数从 25:00 走到 24:57，点暂停停住，零外部请求。
- 离线演示模式下，四个角色依次调用 `write_brief`、`write_design`、`write_app`、`write_review`，产物落进 Durable Object，评审给 pass。
- 四种应用 × 六种风格共 24 组产物全部通过 `validateApp`，注入字体后仍在上限内。
- 浏览器实测：示例应用点开始秒数走、点暂停秒数停；追问生成 v2 并可切回 v1；对示例追问 fork 出自己的副本而原示例不变；刷新后版本与四条泳道历史都在；删除后 preview 与 state 都返回 404；换个 cookie 访问别人的项目返回 404；预览页单独打开能跑，零外部请求。
- 生成中的界面实测：顶部四步流水线显示当前步骤与已用秒数；施工图实时显示正在写的 HTML（实测到 6.9 KB / 235 行时截图确认）；产物落库后自动切回预览。

已知限制：

- **生成速度取决于模型。** 线上 `deepseek-flash` 实测约 3 分钟；`glm-5.3-flash` 约为 9 分钟，几乎全花在工程师的思考上，且该端点不遵守 `thinking.budget_tokens`（实测给 2048 预算仍思考 16000 字以上），已把输出上限提到 65536 并在工程师提示词里要求少空想。泳道里能看到实时思考，等待不是黑箱。
- 驱逐恢复未在线上实测。本地 workerd 不驱逐对象，这条只有长时间线上运行才算数。

## 能做什么

- 一句话生成，四个角色分工，产物当场能点
- 追问改稿，版本可回看；点一个风格立刻用它重做一版
- **带参考图**：粘贴、拖入或选文件，客户端压到长边 1024 再传，模型看图定配色与布局
- **读参考链接**：输入里带公开网页链接，制作人与视觉总监先 `read_url` 读它再动手
- 左右分栏可拖拽调节，比例记在本地；施工图在写代码时显示实时代码流

## 技术栈

| 层 | 选型 |
|---|---|
| 全栈框架 | `void@1.12.2`，Vite 8，目标 Cloudflare Workers |
| 前端 | React 19、Tailwind v4、shadcn/ui 基础件、shadcn **AI Elements**（Conversation / Reasoning / Tool / Loader / Shimmer） |
| Agent 层 | `agents@0.34.1` 的 `PiHarness` + `Lifecycle` |
| Agent 内核 | `@earendil-works/pi-durable` / `pi-ai` / `pi-schema` / `chord`，锁 `~1.6.1` |
| 存储 | Durable Object SQLite 存转录与产物，D1 存项目索引 |
| 传输 | SSE 推全量快照，三个普通 POST 反向操作 |

pi 四个包必须同版本。Pi 的存储格式不向下兼容，部署出问题向前修，不回滚。