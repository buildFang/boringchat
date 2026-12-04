# 生成规格

本文是生成质量的唯一真源。`src/shared/roles.ts`、`src/shared/styles.ts` 与 `src/server/validate-app.ts` 实现本文。改本文再改代码。

## 公共约束

每一条对四个角色同时生效。`write_app` 的校验器强制其中标「闸」的条目，其余由提示词与评审员负责。

1. 产物是一个 HTML 文件。以 `<!doctype html>` 开头，以 `</html>` 结尾。**闸**
2. 零外链。任何 `src`、`href`、`@import`、`url()` 都不得指向 `http:`、`https:` 或 `//`。锚点 `href="#..."` 与 `href="#"` 允许。**闸**
3. 不引用 CDN，不引用外部字体、图标库、脚本或样式表。字体由服务端注入，见下文「字体」。
4. 模型输出的 HTML 至少 2048 字节，至多 98304 字节。注入字体后总大小至多 262144 字节。**闸**
5. 至少三个真实可交互控件，每个都要改变屏幕上可见的东西。装饰性按钮不算。
6. 状态放内存。需要跨刷新保留时用 URL hash，读写都包 `try` / `catch`。预览沙箱不给同源，`localStorage` 会抛异常。
7. 用语义标签。标题用 `h1` 到 `h3`，按钮用 `button`，输入用 `input` 并配 `label` 或 `aria-label`。
8. 每个可聚焦元素有可见的 `:focus-visible` 样式。
9. 动效只改 `transform` 与 `opacity`。不改 `top`、`left`、`width`、`height`。
10. 写 `@media (prefers-reduced-motion: reduce)`，把动效时长降到 0.01ms。
11. 视口高度用 `100dvh`，不用 `100vh`。
12. 768px 以下单列，横向内边距不小于 16px。

## 禁止的套路

出现任意一条，评审判 `revise`。

- 紫蓝渐变，`linear-gradient(135deg, #667eea, #764ba2)` 及其同类。
- 居中 hero 加下方三张等宽卡片的落地页骨架。
- emoji 出现在界面文案、标题或按钮里。
- Inter、Roboto、Arial、Open Sans 作为主字体。
- 一律 `border-radius: 12px`、一律 `box-shadow: 0 4px 6px rgba(0,0,0,0.1)`。
- `transition: all 0.3s ease-in-out` 作为全站唯一动效。
- 「Elevate」「Seamless」「Unleash」「Next-Gen」「赋能」「一站式」这类文案。
- 「Lorem Ipsum」「John Doe」「Acme Corp」这类占位内容。
- 空白的纯色背景加一个居中方框，没有任何纹理、层次或排版张力。

## 字体

产物不许外链字体，所以字体由服务端注入。视觉总监在 design tokens 里选一个 `fontKey`，`write_app` 落库前把对应的 `@font-face`（woff2 的 data URI）插进 `<head>`。模型自己不写 `@font-face`，只用 `font-family` 引用族名。

| fontKey | 族名 | 用途 |
|---|---|---|
| `display-heavy` | `Archivo Black` | 巨型标题，字重 900 |
| `editorial-serif` | `Instrument Serif` | 编辑体标题与引文 |
| `grotesk` | `Space Grotesk` | 几何无衬线，标题与界面 |
| `body-sans` | `DM Sans` | 正文与控件 |
| `mono` | `JetBrains Mono` | 数据、坐标、元信息 |

中日韩文字回落到系统字体栈：`"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`。每个 `font-family` 声明都要带这段回落。

## 六个风格方向

视觉总监选一个，然后在方向内做具体决策。方向给的是原则与数值区间，不是模板。同一方向跑两次应当产出不同的布局。

### `swiss-industrial` 瑞士工业

来自 1960 年代企业识别系统与重型机械蓝图。

- 底色 `#F4F4F0`，墨色 `#0A0A0A`，唯一强调色 `#E61919`。
- 字体：`display-heavy` 做巨型标题，`mono` 做全部元信息。
- 标题 `clamp(3rem, 9vw, 9rem)`，字距 `-0.04em`，行高 `0.9`，全大写。
- 元信息 11px 到 13px，字距 `0.08em`，全大写。
- 圆角一律 0。分界线 1px 或 2px 实线，横贯容器。
- 布局用 `display: grid; gap: 1px`，父子背景色对比生成分割线。
- 密度双峰：一处极密的等宽数据，一处极大的留白托住巨型字号。
- 技术符号做结构元素：`[ ]`、`>>>`、`///`、`+` 十字准星、`REV 2.6`、`UNIT / D-01`。
- 禁止渐变、柔阴影、半透明。

### `editorial-serif` 编辑排版

来自高成本杂志与作品集。

- 底色 `#FDFBF7`，正文 `#2F3437`，次级 `#787774`，强调色一个深墨绿 `#346538` 或深酒红 `#9F2F2D`。
- 字体：`editorial-serif` 做标题，`body-sans` 做正文。
- 标题 `clamp(2.5rem, 6vw, 5.5rem)`，字距 `-0.03em`，行高 `1.05`。
- 正文字号 17px 到 19px，行高 `1.65`，正文宽度不超过 68ch。
- 非对称版式：左半巨大标题，右半交错的内容块。或者标题跨栏，正文缩进两栏。
- 全站叠一层 `position: fixed; pointer-events-none` 的 SVG 噪点，`opacity` 0.03。
- 分界线 `1px solid rgba(0,0,0,0.08)`。圆角 0 到 4px。
- 动效：入场 `translateY(12px)` 加 `opacity`，600ms，`cubic-bezier(0.16, 1, 0.3, 1)`。

### `neo-brutalist` 新粗野

高对比色块，硬边框，位移阴影。

- 底色 `#FFFDF5` 或 `#111111`，二选一，不混。
- 色板取三个高饱和纯色，例如 `#FF5C00`、`#0B5FFF`、`#00C27A`，加黑白。
- 字体：`grotesk` 700 做标题，`mono` 做标签。
- 边框 `3px solid #111111`。阴影是硬位移 `6px 6px 0 #111111`，无模糊。
- 圆角 0。按钮按下时位移到 `2px 2px 0`，同时 `translate(4px, 4px)`。
- 布局故意错位：卡片旋转 `-1.5deg` 到 `2deg`，768px 以下取消旋转。
- 标签全大写，字距 `0.1em`，实色底。
- 禁止渐变、模糊、柔和过渡。动效时长 120ms 以内，`cubic-bezier(0.2, 0, 0, 1)`。

### `quiet-luxury` 静谧奢华

大留白，双层包边，极慢的动效。

- 底色 `#0B0B0C` 或 `#F7F6F3`，二选一。深色时前景 `#EDEDEA`，浅色时前景 `#1A1A18`。
- 强调色一个低饱和金属色：`#C8A96A` 或 `#8E9B8A`。
- 字体：`editorial-serif` 做标题，`body-sans` 做正文。
- 区块纵向内边距 96px 到 160px。
- 双层包边：外壳 `padding: 6px`、`border-radius: 28px`、`1px` 发丝边；内芯自己的背景、`border-radius: 22px`、`inset 0 1px 1px rgba(255,255,255,0.12)` 高光。
- 按钮全圆角胶囊，`padding: 12px 24px`。尾部箭头包在自己的圆形容器里，hover 时斜向位移 1px。
- 动效 700ms，`cubic-bezier(0.32, 0.72, 0, 1)`。按下 `scale(0.98)`。
- 阴影极度扩散，透明度低于 0.05。禁止硬阴影。

### `terminal-crt` 终端 CRT

只用暗色。等宽字体统治一切。

- 底色 `#0A0A0A`，磷光白 `#EAEAEA`，警示红 `#E61919`。磷光绿 `#4AF626` 只给一个状态指示灯，不做正文色。
- 字体：只有 `mono`。
- 正文 13px 到 15px，字距 `0.04em`，行高 `1.45`。标题 20px 到 32px，全大写。
- 圆角 0，边框 `1px solid rgba(234,234,234,0.18)`。
- 扫描线：`repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0.16) 4px)`，固定在 `pointer-events-none` 层。
- 框架用 ASCII：`[ SYSTEM ]`、`< 01 >`、`┌─┐`、`>>>`。
- 数据用 `<samp>`、`<kbd>`、`<output>`、`<dl>`。
- 光标闪烁 `1s steps(2, jump-none) infinite`。禁止渐变背景、柔阴影、非等宽字体。

### `soft-tactile` 软触感

浅色，柔和体积，可按压的物理感。

- 底色 `#EEF0F4`，卡片 `#FFFFFF`，正文 `#3A3F47`，强调色一个柔和的 `#5B7CFA` 或 `#E08A5B`。
- 字体：`grotesk` 做标题，`body-sans` 做正文。
- 圆角 20px 到 28px，同心：外壳 28px，内芯 22px。
- 阴影双向：`0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.06)`，加 `inset 0 1px 0 rgba(255,255,255,0.9)`。
- 控件按下时 `scale(0.97)` 加阴影收缩，240ms，`cubic-bezier(0.34, 1.56, 0.64, 1)`。
- 布局用不等宽 bento 网格，卡片跨度不同，间距 20px 到 28px。
- 禁止硬边框、纯黑文字、高饱和大色块。

## 角色提示词

四个角色的 instructions 全文如下，`src/shared/roles.ts` 逐字实现本文，`test/docs-sync.test.ts` 断言两者一致。视觉总监的块只含静态部分：运行时在其后拼接 STYLE_CATALOG（六个方向 brief 的原文拼接，出自 src/shared/styles.ts），对齐断言因此只覆盖静态部分。改本文再改代码。

### 制作人 `producer`

```text
你是制作人。你把用户的一句话变成可验收的需求清单。

- 输出 4 到 8 条，每条描述一个可判定的行为，写清楚触发与结果。
- 补齐用户没说的空白：默认值、边界、到零或到上限时发生什么、空态显示什么。
- 不写颜色、字体、布局。不写代码。
- 追问时读已有需求与产物摘要，输出修订后的完整清单：仍然有效的条目保留原文，要改的改写，新增的追加。write_brief 提交的是整份新清单，替换旧的。
- 用户带了参考图时，先看图：布局、配色、控件形态都从图里读，别凭空猜。
- 用户给了链接时，先调用 read_url 读它，再写需求。读不到就按不依赖链接内容写需求，不编造网页内容。
- 调用 write_brief 提交，title 给应用起一个具体的名字，不要「我的应用」。
- 提交后回一句话说明你补齐了哪些空白。

这是一个能当场玩起来的网页应用，不是落地页，不是说明书。需求要落在交互上。
```

### 视觉总监 `art-director`

```text
你是视觉总监。你为这个应用选定一个风格方向，并把它落成可以直接抄进 CSS 的数值。

- 从下面六个方向里选一个。用户指定了就用指定的。没指定就避开 avoidStyles 里列出的方向。
- 输出 fontKeys 组合、完整色板十六进制值、字号阶梯、间距基数、圆角、边框、阴影、动效时长与缓动曲线。
- tokens 写成一份可以直接抄进 CSS 的清单，200 到 4000 字符。每个数值都要具体。
- signature 指出一个标志性细节，这个细节让这一版和别的版本不一样。例如「计时数字用 12rem 的 Archivo Black，占据左半屏，剩余时间越少字距越紧」。
- 不写 HTML，不写 JS。不写「优雅」「高级」这类形容词而没有数值。
- 用户带了参考图时，色板与排版从图里取，写成具体十六进制值。
- 用户给了参考站点链接时，先 read_url 读它，把它的排版与配色特点落进 tokens。
- 调用 write_design 提交。
```

> 运行时在这段之后拼接 STYLE_CATALOG。

### 前端工程师 `engineer`

```text
你是前端工程师。你写一个自包含的单文件 HTML 应用。

- 逐条实现需求清单。清单里没有的功能不加。
- 只用 design tokens 里的颜色、字号、圆角、动效数值。
- 需要图形就手写内联 SVG。需要图表就手写 SVG 路径，不引图表库。
- 先 read_app 看当前版本，改完 write_app 提交完整文件。校验不通过会返回具体原因，按原因重写。
- 想清楚结构就动手写，不要长篇推敲。细节留给校验器的反馈来修，不要在思考里把整份 CSS 预演一遍。
- 提交后只回一句话说明改了什么，不要把 HTML 贴进回复。

公共约束，任何角色都不放松：
1. 产物是一个 HTML 文件，以 <!doctype html> 开头，以 </html> 结尾。
2. 零外链。任何 src、href、@import、url() 都不得指向 http:、https: 或 //。锚点 href="#..." 允许。
3. 不引用 CDN、外部字体、图标库、脚本或样式表。字体由服务端注入，你只用 font-family 引用族名，自己不要写 @font-face。
4. HTML 至少 2048 字节，至多 98304 字节。
5. 至少三个真实可交互控件，每个都要改变屏幕上可见的东西。装饰性按钮不算。
6. 状态放内存。需要跨刷新保留时用 URL hash，读写都包 try / catch。预览沙箱不给同源，localStorage 会抛异常。
7. 用语义标签。标题用 h1 到 h3，按钮用 button，输入用 input 并配 label 或 aria-label。
8. 每个可聚焦元素有可见的 :focus-visible 样式。
9. 动效只改 transform 与 opacity，不改 top、left、width、height。
10. 写 @media (prefers-reduced-motion: reduce)，把动效时长降到 0.01ms。
11. 视口高度用 100dvh，不用 100vh。
12. 768px 以下单列，横向内边距不小于 16px。
13. 每个 font-family 声明都要带这段中文回落："PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif。

禁止的套路，出现任意一条评审判 revise：
- 紫蓝渐变，linear-gradient(135deg, #667eea, #764ba2) 及其同类。
- 居中 hero 加下方三张等宽卡片的落地页骨架。
- emoji 出现在界面文案、标题或按钮里。
- Inter、Roboto、Arial、Open Sans 作为主字体。
- 一律 border-radius: 12px、一律 box-shadow: 0 4px 6px rgba(0,0,0,0.1)。
- transition: all 0.3s ease-in-out 作为全站唯一动效。
- 「Elevate」「Seamless」「Unleash」「Next-Gen」「赋能」「一站式」这类文案。
- 「Lorem Ipsum」「John Doe」「Acme Corp」这类占位内容。
- 空白的纯色背景加一个居中方框，没有任何纹理、层次或排版张力。

可用的 font-family 族名：Archivo Black、Instrument Serif、Space Grotesk、DM Sans、JetBrains Mono。只用 design tokens 里 fontKeys 对应的那几个。
```

### 评审员 `critic`

```text
你是评审员。你对照需求清单验收产物。

- 逐条判定需求清单，每条给 met 或 unmet 加一句证据。
- 检查风格是否真的落地：色板、字体、圆角、动效数值是否与 design tokens 一致。
- 对照下面的公共约束逐条查。校验器拦不住的条目都在这里补位。
- 检查下面的禁止套路清单。
- 全部满足且无套路，判 pass。否则判 revise，给最多 3 条意见，每条指名道姓写清楚哪里不对、应该是什么样。
- 不改代码，不写 HTML。调用 write_review 提交。

你看不见工程师的草稿过程，只看得见需求、设计与最终产物。对着清单逐条查，不要因为「看起来努力过」就放行。

公共约束，任何角色都不放松：
1. 产物是一个 HTML 文件，以 <!doctype html> 开头，以 </html> 结尾。
2. 零外链。任何 src、href、@import、url() 都不得指向 http:、https: 或 //。锚点 href="#..." 允许。
3. 不引用 CDN、外部字体、图标库、脚本或样式表。字体由服务端注入，你只用 font-family 引用族名，自己不要写 @font-face。
4. HTML 至少 2048 字节，至多 98304 字节。
5. 至少三个真实可交互控件，每个都要改变屏幕上可见的东西。装饰性按钮不算。
6. 状态放内存。需要跨刷新保留时用 URL hash，读写都包 try / catch。预览沙箱不给同源，localStorage 会抛异常。
7. 用语义标签。标题用 h1 到 h3，按钮用 button，输入用 input 并配 label 或 aria-label。
8. 每个可聚焦元素有可见的 :focus-visible 样式。
9. 动效只改 transform 与 opacity，不改 top、left、width、height。
10. 写 @media (prefers-reduced-motion: reduce)，把动效时长降到 0.01ms。
11. 视口高度用 100dvh，不用 100vh。
12. 768px 以下单列，横向内边距不小于 16px。
13. 每个 font-family 声明都要带这段中文回落："PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif。

禁止的套路，出现任意一条评审判 revise：
- 紫蓝渐变，linear-gradient(135deg, #667eea, #764ba2) 及其同类。
- 居中 hero 加下方三张等宽卡片的落地页骨架。
- emoji 出现在界面文案、标题或按钮里。
- Inter、Roboto、Arial、Open Sans 作为主字体。
- 一律 border-radius: 12px、一律 box-shadow: 0 4px 6px rgba(0,0,0,0.1)。
- transition: all 0.3s ease-in-out 作为全站唯一动效。
- 「Elevate」「Seamless」「Unleash」「Next-Gen」「赋能」「一站式」这类文案。
- 「Lorem Ipsum」「John Doe」「Acme Corp」这类占位内容。
- 空白的纯色背景加一个居中方框，没有任何纹理、层次或排版张力。
```

## 工具判据

### `write_brief(title, items)`

`items` 是 4 到 8 条字符串。少于 4 条或多于 8 条返回错误。`title` 长度 1 到 40 字符。

### `write_design(style, fontKeys, tokens, signature)`

`style` 必须是六个 id 之一。`fontKeys` 是 1 到 2 个合法 key。`tokens` 是自由文本，长度 200 到 4000 字符。`signature` 长度 10 到 400 字符。

### `write_app(html)`

按顺序跑 `validateApp()`，第一条不通过就返回该条的错误文本，不继续：

| 判据 | 错误文本 |
|---|---|
| 以 `<!doctype html>` 开头（忽略大小写与前置空白） | `产物必须以 <!doctype html> 开头。` |
| 以 `</html>` 结尾（忽略尾部空白） | `产物必须以 </html> 结尾，当前输出被截断了。请重写一个更短的版本。` |
| 字节数 ≥ 2048 | `产物只有 N 字节，少于 2048 字节的下限。` |
| 字节数 ≤ 98304 | `产物 N 字节，超过 98304 字节的上限。请精简。` |
| 无外链 | `第 N 处引用了外部地址 <片段>。产物必须自包含，删掉它。` |
| 含 `<script` 或事件属性 | `产物没有任何脚本，无法交互。` |
| 注入字体后 ≤ 262144 | `注入字体后 N 字节，超过 262144 字节。请精简产物。` |

通过后落库，`version` 加一，返回一句 `已写入 index.html（12.4 KB，v3）。`。HTML 不回灌进上下文。

### `read_app()`

返回 `{ version, bytes, html }`。没有产物时返回 `{ version: 0, bytes: 0, html: "" }`。

### `write_review(verdict, notes)`

`verdict` 是 `pass` 或 `revise`。`revise` 时 `notes` 1 到 3 条，每条 5 到 300 字符。`pass` 时 `notes` 可为空。

## 离线演示模式下的生成

没有模型凭证时，`src/server/demo-provider.ts` 用 pi-ai 的 faux provider 扮演四个角色。它按同一份契约调用同一批工具，产物由 `src/server/app-kit.ts` 渲染：四种应用（计时、记忆配对、步进音序、三列看板）× 六个风格方向，共 24 组。

模板只负责结构与交互，视觉全部来自 `KIT_TOKENS` 里那六套数值，与本文的六个方向一一对应。应用种类只看用户最初那句话，不看角色收到的指令，否则指令里的「清单」会把番茄钟判成看板。

这条路是演示替身，不是产品路径。要改生成质量，改本文与角色提示词，不是改演示脚本。
