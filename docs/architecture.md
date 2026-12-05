# 架构

本文解释 Atoms 的形状，以及每个取舍付出的代价。查路由与字段读 [protocol.md](protocol.md)，查生成约束读 [generation.md](generation.md)。

## 一句话到应用的距离

用户输入一句话。四个 agent 角色依次接手：制作人写需求，视觉总监定风格，前端工程师写代码，评审员验收。产物是一个自包含的单文件 HTML 应用，右侧 iframe 里立刻能点。

整条流水线跑在一个 Durable Object 里。对象被驱逐、Worker 重启、模型请求断线，都不丢工作。

## 两种形状，选了第二种

**形状 A：一个 Pi 会话，角色靠提示词切换。** 根会话跑完一轮，换一段 preamble 再跑一轮。代码最少。代价是四个角色共用一条转录：评审员看得见工程师的每一次自我辩解，上下文很快被自己的中间过程填满；「角色」只是一个标签，用户看不到分工。

**形状 B：一个项目一个 Durable Object，对象内每个角色一个 Pi conversation。** 每个 conversation 有自己的 instructions、工具集、模型和思考档位。一条 `atoms.crew` 任务按阶段驱动它们。

选 B。三份理由：

1. 每份状态只有一个主人。角色转录归各自的 conversation，产物归 `atoms.artifact` 文档，需求归 `atoms.brief`，项目索引归 D1。
2. 角色隔离是真的。评审员只拿到需求、设计和产物，拿不到工程师的草稿过程，评审才有意义。
3. 分工可以看见。四条泳道各自 watch 自己的 conversation，用户看到的是四个人在干活，不是一个模型在自言自语。

代价是多写一个 `defineTask` 状态机，以及角色之间要显式传递产物。这笔钱花得值：状态机让整条流水线继承 Pi 的崩溃恢复，而不是靠一段 `await` 链在内存里硬撑。

```
浏览器 React 19（Tailwind v4 + shadcn/ui + cult-ui）
  /            输入一句话，选风格方向，看画廊
  /w/:id       左：四条角色泳道   右：iframe 预览 + 版本切换
        │ SSE  GET /api/projects/:id/events
        │ POST /api/projects/:id/messages
        ▼
Cloudflare Worker（void deploy）
  routes/api/projects/*      D1 索引 + owner 门控
  routes/api/preview/[id]    产物 HTML + CSP sandbox
        ▼
  Durable Object: AtomsProject（实例名 = projectId）
    ├─ PiHarness → pi-durable Harness（DO SQLite，前缀 pi_）
    ├─ conversation × 4：producer / art-director / engineer / critic
    ├─ task atoms.crew：brief → design → build → review → revise → done
    └─ 文档 atoms.meta / atoms.brief / atoms.design / atoms.artifact / atoms.crew
```

## 状态的主人

| 状态 | 主人 | 为什么在这 |
|---|---|---|
| 四个角色的转录 | 各自的 Pi conversation | Pi 拥有转录、重试、工具调用与崩溃恢复 |
| 需求清单 | `atoms.brief` 文档 | 工程师与评审员读同一份，不各存一份 |
| 风格与 design tokens | `atoms.design` 文档 | 风格一次定死，返修不重选 |
| 产物 HTML 与版本 | `atoms.artifact` 文档 | 单行写入，`version` 单调递增 |
| 流水线阶段与轮次 | `atoms.crew` 任务的 checkpoint | 任务状态本身就是 Pi 的持久状态机 |
| 项目索引与归属 | D1 `projects` 表 | 画廊要跨项目查询，DO 做不到 |
| 最近打开过的项目 | 浏览器 localStorage | 跨 cookie 身份也能从首页找回开过的页面 |

Pi 的表带 `pi_` 前缀，宿主文档走同一个 `DurableObjectSqliteDatabase`。两者共用一条提交队列，所以一次 commit 里的产物写入与转录追加要么都落盘，要么都不落。绕开这个适配器直接调 `ctx.storage` 会被 Pi 的事务回滚。

## 为什么用 SSE 而不是 WebSocket

Void 的 `.ws.ts` 路由会为每条路由另开一个 Durable Object。那样连接归 WS 对象，生成归项目对象，两个对象之间要跨对象 RPC 传订阅回调。

SSE 只需要一个方向。服务端每 250 毫秒读一次项目对象的快照 RPC，变了就推一帧。客户端用 `void/sse/client`，断线由 `EventSource` 自己重连，重连后第一帧就是全量快照。反方向的三个动作（提交、中止、换风格）是三个普通 POST。

代价：token 以 250 毫秒一批到达，不是逐字。生成一次要几十秒，这个粒度看不出来。省下的是客户端的重连状态机、增量合并和重发队列。

## 单文件 HTML，不做构建链

产物只能是一个 HTML 文件：内联 CSS、内联 JS、内联 SVG。不装 `@cloudflare/computer`，不给模型 bash 或 exec，不给文件系统。

提示层要求它，工具层强制它。`write_app` 先跑 `validateApp()`，不合格就返回错误让模型重写。模型输出被 token 上限截断时不会抛异常，只会得到一个缺尾部的字符串，这个校验是唯一兜得住的地方。判据全文在 [generation.md](generation.md)。

代价：没有 npm 依赖，没有 TypeScript，没有多文件组件。换来的是产物可以直接进 SQL 一行，预览不需要构建，沙箱不需要信任任何外部主机。

## 预览不给同源

iframe 用 `sandbox="allow-scripts allow-forms allow-pointer-lock"`，不含 `allow-same-origin`。响应头再带一层 `Content-Security-Policy: sandbox allow-scripts; default-src 'none'; ...`。

生成的代码因此拿不到 Atoms 的 cookie、localStorage 和 DOM。它也不能发网络请求。

代价：产物刷新即丢状态。公共约束因此要求把状态放内存，需要跨刷新时用 URL hash，并且包 `try` / `catch`。这条写进了每个角色的提示词。

## 模型接入的两条路

生产走 Cloudflare AI Gateway：`createAI({ binding: env.AI })`，模型 id 写 `anthropic/claude-...` 或 `@cf/...`。凭证由 Gateway 持有，Worker 里没有厂商密钥。

本地开发走任意兼容端点：用 pi-ai 的 `createProvider` 建一个 provider，`baseUrl` 与 key 从环境变量读。wire 格式支持 `openai-completions` 与 `anthropic-messages` 两种，按 `ATOMS_MODEL_API` 或 base URL 推断。两条路都注册进同一个 `Models`，交给同一个 `Harness.open`。Pi 的转录、工具、恢复逻辑完全一致，换的只是传输。

两条都没配时进入第三条路：离线演示模式。`src/server/demo-provider.ts` 用 pi-ai 自带的 faux provider，按角色与阶段脚本化回答。会话、工具、校验、Durable Object 存储走的都是真实路径，产物由 `src/server/app-kit.ts` 的四种模板按选定风格渲染。首页明确标出这个模式，不把它冒充成模型生成。设 `ATOMS_DEMO=0` 可以关掉它，这时会话以 `no_model` 结束，界面显示配置指引而不是转圈。

## 字体由服务端注入

产物不许外链字体，所以 `write_app` 落库前把 woff2 的 data URI 插进 `<head>`。视觉总监在 design tokens 里选 `fontKeys`，服务端按 key 取字体。

字体数据由 `scripts/build-fonts.mjs` 从 `@fontsource` 包读出来，生成 `src/server/font-data.ts`。走脚本而不是打包器的 `?inline`，是为了让开发构建与生产构建拿到同一份字节。改字体跑 `pnpm fonts`。

代价：产物变大。两个字体约 60 KB，base64 后约 80 KB。所以校验分两道：模型输出至多 98304 字节，注入后总大小至多 262144 字节。

## 版本锁定

`agents@0.34.1` 的 peer 范围是 `~1.6.1`，四个 pi 包必须同版本。Pi 的存储格式不向下兼容：在 1.6 上跑过的会话，回滚到 1.5 会读不出工具调用与模型请求。部署出问题就向前修，不回滚。

## 归属分读写两层

匿名 cookie 决定「我的项目」有哪些。只有 owner 能中止和删除。

读不一样：知道项目 id 就能读快照、订阅 SSE、看预览。id 是 12 位 nanoid，猜不出来，这是分享链接的常见模型。代价是拿到链接的人能看到产物，对匿名 demo 来说这笔钱花得值——它换来的是「换个浏览器打开链接还能看到」。

写非自己的项目时 fork 出副本，原项目不动。示例走的是同一条路。

为什么还要 localStorage 的「最近打开」：画廊按 cookie 过滤是对的，但同一台机器上的不同浏览器、不同工具各有一个 cookie。只靠画廊，用户在别处开过的页面就找不回来。最近打开记的是 id 与标题，配合读能力 URL，任何开过的页面都能从首页点回去。

## 生成中的界面

AI 交互组件用 shadcn 的 AI Elements（`https://registry.ai-sdk.dev/{name}.json`），copy-in 到 `src/components/ai-elements/`：

- `Conversation` 管左栏滚动，底层是 `use-stick-to-bottom`，替掉手写的粘底逻辑
- `Message` 排版一条对话（用户右对齐气泡，角色左对齐正文）。原版裁到 Message / MessageContent / MessageResponse 三件，分支切换与动作条用不到，连带去掉 button-group 与 tooltip 两个依赖
- `Reasoning` 显示思考，流式时展开、结束后自动收起
- `Tool` 显示工具调用的状态徽章与输出
- `Loader` 与 `Shimmer` 标出「正在动」

两处适配写在代码注释里：`CodeBlock` 用等宽 `pre` 而不是 shiki，产物是 HTML 与 JSON，高亮收益不抵体积；Markdown 渲染按需加载，首屏不为 unified 管线买单（首包 477 KB / gzip 155 KB，而不是 999 KB / 311 KB）。

进度有两层。顶部 `CrewRail` 是四步流水线：需求 → 风格 → 代码 → 验收，当前步骤带 Loader、Shimmer 与已用秒数，右侧给出 `n / 4`。左栏每条泳道自己再报一次状态。

预览区在生成时不是一块静止空态，而是「施工图」：按选定风格上色的骨架、标志性细节、需求前四条，右边是实时代码流。代码流来自 pi-ai 的 `StreamingJsonParser`：它边流边解析 `write_app` 的参数，所以 `arguments.html` 随写随长，服务端把字节数、行数与尾部 1600 字符投影成 `Snapshot.draft`。产物落库后自动切回预览，代码流留作回顾。

## 用了哪些 Cloudflare 能力

| 能力 | 用在哪 |
|---|---|
| Durable Object SQLite | 四个角色的转录、产物、需求、设计、参考图，全在一个对象的库里 |
| D1 | 项目索引与归属 |
| Worker 出网 fetch | `read_url` 抓参考网页 |
| AI Gateway（可选） | 生产接模型，凭证由 Gateway 持有 |

参考图没有走 R2：客户端先压到长边 1024，压完的 base64 直接进 DO 的文档，够用且少一个资源。要保留原图或放开体积上限时再上 R2，`inference.bindings.storage` 打开即可。

网页抓取没有用 Browser Rendering：`read_url` 只要正文，`fetch` + 剥标签就够，不引入浏览器绑定的配额与冷启动。要读依赖 JS 渲染的页面时再换 `agents/browser` 的 `browserTool`。

## 左右分栏

对话区与预览区的比例记在 localStorage 的 `atoms.split`，默认 34%，可拖到 24% 到 68%。分隔条是 `role="separator"`，左右方向键调 2%，Home 复位，双击也复位。768px 以下退回「机组 / 预览」双 tab。

施工图的两列都带 `min-w-0`，代码块里的 `code` 用 `w-max min-w-full`，字节计数器固定最小宽度加 `tabular-nums`。这三处一起保证写代码时列宽不抖：实测 12 秒内 10 次采样，两列宽度始终是同一个值。

## 版面预算

预览是主角， chrome 只拿它需要的。1440×900 下实测：

| 区域 | 改前 | 改后 |
|---|---|---|
| 顶部 | 126 px（标题行 + 流水线行） | 56 px（合成一行） |
| 底部 | 149 px | 69 px |
| 预览 iframe | 507 px | 781 px |

输入框归对话，不归页面。它挂在左侧对话列的底部，跟着分栏一起缩放，桌面端不再有横贯全屏的底部条。预览因此拿到整个剩余高度：1440×900 下 781 px，宽 906 px（34% 分栏）。

三处压缩：标题与流水线合成一行，流水线 chip 去掉第二行的角色名（放进 `title`）；预览的 tab 与版本按钮并进浏览器工具条，省掉独立的一行；输入框紧凑模式单行起步、随内容长高，最高 104 px。

窄屏另有一套：四个 chip 换行会把预览挤没，所以 640 px 以下流水线只留一行摘要（当前步骤 + 秒数 + n/4）。分栏容器在 lg 以下是纵向 flex，预览段必须带 `flex-1`，否则它按内容收缩——实测漏掉这一条时 390×844 下 iframe 只有 150 px。

工具条右侧的「专注预览」开关收起整个对话区，预览独占全宽（实测 1404 px）。这时输入框回到底部横条，否则收起对话区会把它一起收走。窄屏没有分栏，输入框常驻底部横条，两个 tab 下都在。

换风格是输入框动作行里的一个弹出菜单（shadcn popover），按钮上带当前风格的色板与名字。展开是六个方向的兩列色板，点一个立刻提交重做，菜单随即关闭。它不再是「先展开一片选择器、再等你去提交」的两步动作。

## 左栏是一条对话，不是四张卡

四个角色仍然是四个独立的 Pi conversation，界面把它们合成**一条对话流**，分组的单位是「一个角色的一次运行」：一次运行就是一个块，块里可以有一条或多条消息（思考、工具调用、正文），角色名在块顶只出一次。

不是把四条泳道的消息逐条按时间交错——那样一个角色的话会被别人插断。块之间按各自第一条消息的时间排序，所以顺序天然就是流水线的顺序。用户消息开启新的一段：追问之后同一个角色会再出现一次，多轮读起来是「用户 → 制作人 → 视觉总监 → 前端工程师 → 评审员」一轮一轮往下走。

用户的话右对齐成气泡，角色的话左对齐走正文。

角色之间的内部指令（「按需求清单写 HTML」这类）不进聊天，只留用户真正说过的话。否则一轮会冒出四条一模一样的气泡。

需求清单、design tokens、评审意见不再是顶部的独立卡片，而是挂在对应的工具调用里：展开「提交需求清单」看到编号清单，展开「提交风格与 tokens」看到标志性细节与完整 tokens，展开「提交验收结论」看到逐条意见。产物本身在右边，不在对话里重复。

底部一行「X 正在工作」标出当前是谁在动，配合顶部的四步流水线，一处看进度、一处看内容。

## 发出去的那句话吸顶

粘底跟随解决的是「回答长出来时视图跟着走」。但它有个反效果：用户往上翻着看历史时发一句，新消息追加在折叠线以下，只露个头。

发送后把锁定目标从「底部」改成「这条消息的顶部」。走的是 `use-stick-to-bottom` 自己的 `targetScrollTop` 钩子加 `scrollToBottom()`，不是手动改 `scrollTop`——手动改库不认，它会在下一次内容增长时把视图抢回去。生成中给对话内容补 55vh 的底部留白，消息才坐得到顶部，回答在下面流式长出来时视图不动。

点「回到最新」清掉这个锁定，恢复正常的粘底。

## 打不开的项目不拖垮界面

存储损坏的 Durable Object 每次访问都崩。路由用 `guard()` 兜住，返回 503 加一句能读的说明，而不是把 500 抛给界面。画廊逐个取卡片时也各自兜错，一个坏项目退回 D1 里的索引信息，不影响其余项目。

删除坏项目另有兜底：正常删除要先 `dispose()`，那会去开 Pi；开 Pi 崩的对象删不掉。所以 catch 之后改走 `deleteStorage()`——不碰 Pi，`deleteAll()` 加删闹钟。调度作业随之清掉，无限重试从源头断掉。

开发服务器关掉全屏错误遮罩（`server.hmr.overlay: false`）：后台对象的重试每几秒抛一次错，遮罩会反复盖住整个应用。错误照常打进终端，一条不少。

## 打不开的项目

存储损坏会让 Durable Object 每次开机都崩。三层处理：

1. **路由兜底**：`guard()` 把崩溃换成 503 加一句能读的说明。画廊逐个取卡片时各自兜错，坏项目退回 D1 索引，不拖垮其余项目。
2. **停重试**：`POST /recover` 只删调度表里的行并清闹钟。转录、需求、设计、产物一个字不动。停的是空转，不是修复。
3. **重置**：`POST /reset` **不开 Pi**——直接按存储里的 base + delta 重放 `atoms.meta` 拿回原始需求，`deleteAll` 连调度作业一起清空，主动 abort 让对象重启，再按原需求重建。适用于 wipe 也走不通的场合。

崩溃循环的表象是「Pi 恢复某个生成任务，往 pi.live 写进度时抛 PathError，对象崩，闹钟重启，每几秒一轮」。诊断时注意 `pi_tasks` 没有 `state` 列，状态在 `record` JSON 里——按列名过滤会静默吞掉查询错误，看起来像没有任务。

## 全局亮暗主题，默认暗色

暗色是主画布：近纯黑（`#010102`，带一丝蓝调）、四级表面阶梯（`#0f1011` 到 `#191a1b`）、发丝线分层。唯一的彩色是薰衣草蓝 `core`（`#5e6ad2`），只用在三处：品牌标记、主 CTA 按钮、焦点环——绝不作装饰底色。亮色是按 Linear 文档里 inverse 阶梯（`#ffffff` / `#f5f6f6` / `#f6f7f7`）推导的孪生版，薰衣草蓝不变。两套都是整站的——首页和工作台共用一组 CSS 变量，切主题不重写组件。

实现是三层：`@theme` 里放亮色令牌当默认；`html.theme-dark` 覆盖同一组变量成暗色；`src/theme.ts` 的 `useTheme()` 把选择记在 localStorage 的 `atoms.theme` 并同步到 `<html>` 的 class 与 `color-scheme`，没有存过选择时默认暗色。`applyStoredThemeEarly()` 在 React 渲染前执行，刷新不会闪一下异色。Tailwind 的 `dark:` 变体用 `@custom-variant` 绑到 `.theme-dark`，不跟系统偏好。

组件里的颜色一律走令牌（`text-ink`、`bg-surface`、`border-hairline`），两套主题自动成立。滚动条等主题相关的样式也做成变量。

版式取 awesome-design-md 的 `linear.app/DESIGN.md`：层级靠表面阶梯与发丝线，不用投影；不做大气渐变、光晕与颗粒纹理；提升面顶缘有一道极淡白边（`edge-highlight`）。示例是等宽三列对齐的截图面板（16px 圆角），卡片 12px、按钮与输入框 8px。四个角色是右栏发丝线分隔的四行清单，编号 mono；左栏标题粘性。巨标题 600 字重配激进负字距，eyebrow 13px 正字距。收尾有一块 CTA 面板（surface 面 + 48px 内边距 + 薰衣草主按钮）。

设计规范与出处见 `DESIGN.md`。

入场动效走 `useReveal` 的 IntersectionObserver，进视口才加 `is-in`——不挂 window 的 scroll 监听。动画只改 transform 与 opacity。

一个坑记下来：非对称 bento 里大卡的 iframe 是 1240px 宽，`overflow-hidden` 只裁显示，grid 轨道仍会被 `min-width:auto` 撑爆，390px 视口横向溢出。卡片加 `min-w-0` 才好。
