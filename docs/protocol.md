# 协议参考

本文只描述事实。设计理由读 [architecture.md](architecture.md)，生成约束读 [generation.md](generation.md)。

## HTTP 路由

所有路由在 `routes/` 下，由 Void 按文件路径映射。`middleware/01.identity.ts` 在每个请求上确保 `atoms_id` cookie，缺失时下发一个。同一次请求里多次读取拿到同一个值。

归属分读写两层：

- **读**（`state`、`events`、`preview`）：知道项目 id 就能读。id 是 12 位 nanoid，猜不出来，这是分享链接的常见模型。
- **写**（`messages`）：不是自己的项目就 fork 出自己的副本再写，原项目不动。
- **销毁**（`abort`、`DELETE`）：只有 owner 能做。

画廊只列本 cookie 的项目与全部示例。跨浏览器或跨工具打开过的项目记在浏览器 localStorage 的「最近打开」里，首页单独一栏。

| 方法与路径 | 请求体 | 成功响应 | 门控 |
|---|---|---|---|
| `GET /api/config` | 无 | `Config` | 无 |
| `GET /api/projects` | 无 | `{ projects: ProjectCard[] }` | 只返回本 cookie 的项目与全部 seed |
| `POST /api/projects` | `{ prompt: string, style?: StyleId, images?: UploadInput[] }` | `{ id: string }` | `prompt` 长度 2 到 400 |
| `GET /api/projects/:id/state` | 无 | `Snapshot` | 知道 id 即可 |
| `GET /api/projects/:id/events` | 无 | SSE，事件名 `snapshot`，数据是 `Snapshot` | 知道 id 即可 |
| `POST /api/projects/:id/messages` | `{ text: string, style?: StyleId, images?: UploadInput[] }` | `{ accepted: true, id }` | 非 owner 先 fork |
| `POST /api/projects/:id/abort` | 无 | `{ aborted: true }` | owner |
| `POST /api/projects/:id/recover` | 无 | `{ removed: number }` | owner |
| `POST /api/projects/:id/reset` | 无 | `{ reset: true, input }` | owner |
| `DELETE /api/projects/:id` | 无 | `{ deleted: true }` | owner；seed 拒绝 |
| `GET /api/preview/:id` | 无 | `text/html`，查询参数 `v` 选版本 | 知道 id 即可 |
| `GET /api/projects/:id/image/:imageId` | 无 | 图片字节，`immutable` 缓存 | 知道 id 即可 |
| `GET /api/projects/:id/plan` | 无 | `{ version, plan }`，查询参数 `v` 选版本 | 知道 id 即可 |

`Config.demo` 为 `true` 时首页显示「离线演示模式」说明，不显示模型名。

`POST /api/projects/:id/messages` 对不属于当前 cookie 的项目（含示例）调用时，先按 `(seed_id, owner)` 幂等 fork 出副本，再在副本上跑流水线，响应体带 `{ accepted: true, id: "<副本 id>" }`。`seed_id` 列记的是 fork 来源，示例与普通项目共用这一列。

### 错误

错误响应 `application/problem+json`：

```json
{ "type": "about:blank", "title": "Forbidden", "status": 403, "detail": "这个项目不属于当前会话。" }
```

| 状态 | 何时 |
|---|---|
| 400 | 请求体不合 schema |
| 403 | 试图中止或删除不属于当前 cookie 的项目 |
| 404 | 项目不存在，或产物尚未生成 |
| 409 | 流水线正在跑，`whenBusy: "reject"` 拒绝了这次提交 |
| 503 | 模型未配置，`Config.modelReady` 为 `false` |

### 预览响应头

```http
Content-Type: text/html; charset=utf-8
Content-Security-Policy: sandbox allow-scripts allow-forms; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'
Cache-Control: no-store
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
```

iframe 属性：`sandbox="allow-scripts allow-forms allow-pointer-lock"`，不含 `allow-same-origin`。

## SSE

事件名固定 `snapshot`，每帧数据是一个完整 `Snapshot`。服务端每 250 毫秒读一次项目对象的快照，JSON 与上一帧不同才发送。空闲 30 秒后发送一帧 `idle` 并结束，客户端 `EventSource` 自动重连。Void 每 15 秒发一次 keepalive 注释。

客户端用 `connectEventStream<{ snapshot: Snapshot; idle: {} }>()`。不做增量合并，不做重发队列。

## 共享类型

`src/shared/protocol.ts` 是这些类型的实现。

```ts
type RoleId = "producer" | "art-director" | "engineer" | "critic";

type StyleId =
  | "swiss-industrial" | "editorial-serif" | "neo-brutalist"
  | "quiet-luxury" | "terminal-crt" | "soft-tactile";

type FontKey = "display-heavy" | "editorial-serif" | "grotesk" | "body-sans" | "mono";

type Phase = "idle" | "brief" | "design" | "build" | "review" | "revise" | "done" | "failed";

type LaneMessage =
  | { kind: "user"; at: number; text: string; images: ImageRef[] }
  | { kind: "assistant"; at: number; text: string; streaming: boolean }
  | { kind: "tool"; at: number; name: string; summary: string; ok: boolean; version: number | null }
  | { kind: "thinking"; at: number; text: string }
  | { kind: "notice"; at: number; text: string };

interface Lane {
  role: RoleId;
  status: "waiting" | "working" | "done" | "failed";
  messages: LaneMessage[];
}

interface Snapshot {
  projectId: string;
  title: string;
  prompt: string;
  seed: boolean;
  owned: boolean;
  style: StyleId | null;
  phase: Phase;
  round: number;
  lanes: Lane[];
  brief: { title: string; items: string[] } | null;
  design: { style: StyleId; fontKeys: FontKey[]; tokens: string; signature: string } | null;
  review: { verdict: "pass" | "revise"; notes: string[] } | null;
  artifact: { version: number; bytes: number; updatedAt: number; versions: number[] } | null;
  failure: string | null;
  modelReady: boolean;
  draft: { bytes: number; tail: string; lines: number } | null;
}

interface ProjectCard {
  id: string;
  title: string;
  prompt: string;
  style: StyleId | null;
  seed: boolean;
  version: number;
  updatedAt: number;
}

interface Config {
  modelReady: boolean;
  demo: boolean;
  provider: string | null;
  modelId: string | null;
  styles: { id: StyleId; name: string; blurb: string }[];
}
```

`Snapshot` 不含完整 HTML。iframe 从 `/api/preview/:id?v=N` 单独取。

`draft` 是工程师正在写的 `write_app` 参数的增量解析结果：pi-ai 的 `StreamingJsonParser` 边流边解析工具参数，所以 `arguments.html` 会随写随长。只带字节数、行数与最后 1600 字符，预览区据此显示实时代码流。

## D1

`db/schema.ts` 定义，`void db generate` 生成迁移。

```
projects
  id          text     primary key
  owner       text     not null        匿名 cookie 值；seed 写 "*"
  title       text     not null
  prompt      text     not null
  style       text                     StyleId 或 null
  seed        integer  not null        0 或 1
  seed_id     text                     fork 来源的项目 id；原创项目为 null
  version     integer  not null        产物版本号，供画廊显示
  created_at  integer  not null        Unix 毫秒
  updated_at  integer  not null        Unix 毫秒

unique index projects_seed_owner on (seed_id, owner) where seed_id is not null
index projects_owner_updated on (owner, updated_at desc)
```

## Durable Object

`durable-objects/atoms-project.ts` 用 `defineDurableObject({ name: "atoms-project", class: AtomsProject })` 导出。实例名等于 `projectId`。

Pi 的表带 `pi_` 前缀。宿主文档与 Pi 共用一个 `DurableObjectSqliteDatabase(ctx.storage)`。

### Pi conversation

| 角色 | conversation | 由谁创建 |
|---|---|---|
| 制作人 | `atoms.crew` 文档的 `sessions.producer` | 流水线 `brief` 阶段 |
| 视觉总监 | `sessions["art-director"]` | `design` 阶段 |
| 前端工程师 | `sessions.engineer` | `build` 阶段 |
| 评审员 | `sessions.critic` | `review` 阶段 |

根 conversation 不跑模型，只作为文档的挂载点。会话 id 在文档里存成 JSON 数字，0 表示还没有。读回来时过 `src/server/ids.ts` 的 `decodeConversationId` 与 `decodeTaskId`，之后内部代码信任品牌类型。

### 文档

全部 `scope: "conversation"`，挂在根 conversation 上，`history: "latest"`，`fork: "initial"`。

| kind | 形状 |
|---|---|
| `atoms.meta` | `{ prompt, title, style: StyleId \| null, seed: boolean, createdAt }` |
| `atoms.brief` | `{ title, items: string[] }` |
| `atoms.design` | `{ style, fontKeys: FontKey[], tokens, signature }` |
| `atoms.artifact` | `{ version, html, bytes, updatedAt, plan, previous: { version, html, bytes, updatedAt, plan }[] }` |
| `atoms.uploads` | `{ items: { id, mimeType, bytes, data, at }[] }`，最多留 8 张 |
| `atoms.crew` | `{ sessions: Record<RoleId, number>, round, phase, review, failure, avoidStyles: StyleId[], requestedStyle, taskId: number }` |

`previous` 最多保留 2 个历史版本，超出丢弃最旧的。

### 任务 `atoms.crew`

`defineTask`，`version: 1`。

输入：`{ prompt: string, round: number, requestedStyle: StyleId | null }`。

checkpoint：`{ phase: "brief" | "design" | "build" | "review" | "revise" | "done" }`。

阶段推进用 `runtime.commit(() => ({ status: "running", checkpoint: { phase: next } }))`。结束用 `{ status: "terminal", outcome: { status: "completed", result: null } }`。

每次向角色 conversation 提交都带 `requestId`：`${projectId}:${round}:${role}:${attempt}`。同一个 id 重复提交返回同一个 submission，所以崩溃后重跑阶段不会重复烧钱。

`abort` 提交 terminal 的 `aborted` 结果，并把 `atoms.crew.phase` 写成 `idle`。

## 模型配置

`env.ts` 声明三个可选服务端值：

| 名字 | 含义 |
|---|---|
| `ATOMS_MODEL` | 模型 id。`@cf/...` 或 `<provider>/<id>` 走 AI Gateway；其他值走兼容端点 |
| `ATOMS_MODEL_BASE_URL` | OpenAI 兼容端点的 base URL |
| `ATOMS_MODEL_API_KEY` | 该端点的 key |
| `ATOMS_MODEL_API` | 端点 wire 格式：`anthropic-messages` 或 `openai-completions`。省略时按 base URL 推断 |
| `ATOMS_DEMO` | 设成 `0` 关掉离线演示模式 |

选择顺序：

1. `ATOMS_MODEL_BASE_URL` 与 `ATOMS_MODEL_API_KEY` 都有，用 `createProvider` 建一个 provider。wire 格式取 `ATOMS_MODEL_API`；省略时 base URL 含 `/anthropic` 就用 `anthropic-messages`，否则用 `openai-completions`。

`anthropic-messages` 的模型标 `reasoning: true`，会话的思考档位是 `low`，pi 因此发送 `thinking.budget_tokens = 2048`。不显式给预算时，某些端点会按自己的默认放开思考，一次生成能思考十几分钟。
2. 否则 `env.AI` 存在且 `ATOMS_MODEL` 以 `@cf/` 开头或匹配 `<provider>/<id>`，用 `createAI({ binding })`。
3. 否则 `ATOMS_DEMO` 不为 `0` 时，注册 `src/server/demo-provider.ts` 的 faux provider，`Config.demo` 为 `true`。
4. 都没有时 `modelReady` 为 `false`，会话以 `no_model` 结束。

离线演示模式只替换模型这一段。会话、工具、校验、Durable Object 存储走的都是真实路径，产物由 `src/server/app-kit.ts` 的四种模板按选定风格渲染。

shell 环境变量覆盖 `.env`。生产用 `void secret put`。

## 参考图

客户端先把图压到长边 1024、base64 不超过 600000 字符，再随消息提交。服务端 `parseUploads` 兜底校验类型、数量（一次最多 3 张）、体积与 base64 合法性。

图片存进 `atoms.uploads` 文档（Durable Object SQLite），只留最近 8 张。提交给制作人时按 pi 的 `ImageContent` 拼进 user 消息，并用 `entry: { kind: "atoms.user", data: { images } }` 标注来源。

快照只带 `ImageRef`（id 与 mimeType），不带 base64，否则每 250 毫秒一帧的 SSE 会被图片撑爆。缩略图按 id 从 `/api/projects/:id/image/:imageId` 单独取，响应带 `immutable` 缓存。

模型侧要求 `input: ["text", "image"]`。Anthropic wire 上 pi-ai 会把 `ImageContent` 转成 `image.source.base64`。

## 读链接

`read_url` 工具给制作人与视觉总监。它用 Worker 的 `fetch` 抓页面，剥掉 script/style/svg/注释，转成纯文本，最多 20000 字符，12 秒超时，响应体只读前 900 KB。

只放行公网 http(s)。`localhost`、`.local`、`.internal`、回环、私网段、链路本地元数据地址、带用户名密码的 URL 一律拒绝。这不是完整的 SSRF 防护：域名解析到私网地址仍可能绕过，线上要补 DNS 校验或走 Cloudflare Browser Rendering 的隔离出口。

## 施工图按版本

`write_app` 落库时把当时的风格、tokens、需求一起存进 `atoms.artifact.plan`，旧版本连方案一起进 `previous`。所以切到 v1 看到的是 v1 当时的施工图，不是最新那份。

方案不进快照，按 `/api/projects/:id/plan?v=N` 单独取——tokens 有几 KB，塞进每 250 毫秒一帧的 SSE 不值得。

`write_app` 的回执文本里带版本号，投影时解析成 `LaneMessage.version`。对话里那条工具调用因此有 `id="atoms-vN"` 锚点，点版本 chip 就滚到写出这一版的那一轮并高亮一下。

`atoms.artifact` 升到 version 2，`migrate` 给旧记录补 `plan: null`，下游不会拿到 undefined。

## 停掉打不开的项目的后台重试

存储损坏时 Pi 开不起来，`cf_agents_jobs` 里那条 `pi-wake` 作业带 `recovery_loop`，会每隔几秒重试一次：空转、刷日志、还在发模型请求。

`POST /api/projects/:id/recover` 只删这张调度表里的行并清掉闹钟，**转录、需求、设计、产物一个字不动**。它刻意不调 `lifecycle.start()`——那会去开 Pi，而开 Pi 正是崩的地方。下次提交任务时唤醒作业自动重建，所以这一步是可自愈的。

项目本身仍然打不开（读接口返回 503），要恢复内容得重置或补一条重建路径。

`POST /api/projects/:id/reset` 走另一条路：**不开 Pi**。它直接按存储里的 base + delta 重放 `atoms.meta` 拿回原始需求，然后 `deleteAll` 连同调度作业一起清空，主动 abort 让对象重启，再按原需求重建。适用于 wipe 那条路也走不通的场合——对象清理只删这个项目的存储，其他项目不受影响。
