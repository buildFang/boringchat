# Design

Atoms 的界面采用 **v0** 设计系统：一块近单色的画布，发丝线分层，白色面板，靠线条而不是投影划出层级。

来源是 [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) 里的 `design-md/v0/DESIGN.md`。下面是按 Atoms 的产品形态取舍后的落地版，不是原样复制。

```
analyzedBy: getdesign.md
license: "getdesign.md License — https://getdesign.md/license"
# Third-party analysis, not affiliated with v0. Keep the analyzedBy and license lines when copying or sharing this file.
```

## 取舍

v0 是营销站，它的骨架是「一个居中的提问 + 一排模板」。Atoms 是工具，首页要交代清楚「一句话进，一个应用出」和四个角色在做什么，所以：

- 保留 v0 的颜色、字体、圆角、层级与控件规格。
- 首页的主张不居中，留在左栏；居中会让输入框与下面三件示例各说各话。
- v0 只定义了亮色。Atoms 要全局亮暗切换，暗色按同一套语义推导：亮度翻过来，色相不动。
- v0 的产品是单一动作，Atoms 的工作台是双栏加实时流，密度更高，所以工作台的卡片用发丝线而不是留白。
- v0 完全无彩色。Atoms 的品牌有一个酸性石灰绿的核（`brand/atoms-mark.svg` 与 `brand/assets/atmosphere.png`），所以留一处彩：品牌核色 `core`。它只出现在三个地方——品牌标记的核、hero 的核心光晕、输入框的聚焦环。其余一律近单色。彩只标「一句话变成应用」这件事本身。
- v0 是齐整的三栏与四张白卡。首页改成错位：示例按 5 : 4 : 3 三列逐级下沉，角色改成四段高度色带。齐整是营销页的默认姿态，Atoms 是工具，工具页要有方向感。

## 主题

双主题，默认亮色。暗色由 `html.theme-dark` 覆盖同一组 CSS 变量；选择记在 `localStorage.atoms.theme`，`applyStoredThemeEarly()` 在 React 渲染前应用。

- 亮色（默认）：`#fafafa` 画布，白色面板，近黑文字。
- 暗色：`#0a0a0a` 画布，`#111113` 面板，浅色文字。

Tailwind 的 `dark:` 变体已经改成跟随 `.theme-dark`（`@custom-variant dark`），不跟系统偏好。shadcn 组件里的 `dark:` 写法因此是对的。

## 颜色

颜色走令牌（`src/index.css` 的 `@theme`），组件一律引用令牌类。没有第二个强调色，唯一的填充色是近黑；唯一的彩色是品牌核色 `core`。

| 令牌 | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--color-canvas` | `#fafafa` | `#0a0a0a` | 页面底色、导航 |
| `--color-surface` | `#ffffff` | `#111113` | 卡片、输入框、弹层 |
| `--color-raised` | `#f2f2f2` | `#1a1a1d` | 次级表面、禁用态 |
| `--color-hairline` | `#ebebeb` | `#262628` | 发丝线 |
| `--color-hairline-strong` | `#e4e4e7` | `#333336` | 卡片 hover 时的描边 |
| `--color-input-border` | `#c9c9c9` | `#3d3d42` | 输入框描边 |
| `--color-ink` | `#171717` | `#ededea` | 主文字、选中态填充 |
| `--color-muted` | `#4d4d4d` | `#a1a1a6` | 次级文字 |
| `--color-core` | `#cbe94f` | `#d6f26b` | 品牌核色：大面积光晕、聚焦环 |
| `--color-core-ink` | `#556b16` | `#d6f26b` | 核色的可读版：标记的核、序号、小字 |
| `--color-signal` | `#2f6f4f` | `#6ee7a8` | 成功 |
| `--color-alert` | `#b42318` | `#f08a80` | 失败、危险动作 |
| `--color-chrome` | `#e4e4e7` | `#2c2c30` | 滚动条 |

状态色是唯一允许的彩色，因为它们承担语义，不承担装饰。核色承担品牌语义，装饰性用法一律不许。

核色出现在三个地方，别的地方不许出现：品牌标记的核、hero 的核心光晕、输入框聚焦环。小尺寸的东西用 `--color-core-ink`——亮色下 `#cbe94f` 对画布只有 1.2:1，看不见。

唯一被允许的第二处彩是过程段的四段高度色带（见「天空色带」）。它是内容不是装饰，且两种主题下保持不变。

## 字体

全站 Geist，数字与元信息用 Geist Mono（`@fontsource/geist-sans`、`@fontsource/geist-mono`）。中文回落 PingFang SC。

字号台阶取 v0，字距按中文重排：display 级约 −3%，32px 一档约 −2%，正文 0。

| 用途 | 字号 | 字重 |
|---|---|---|
| H1 | `clamp(2.6rem,6.4vw,4.5rem)` | 600 |
| 段标题 | `clamp(1.5rem,2.4vw,2rem)` | 600 |
| 导语 | 18px | 400 |
| 正文 | 16px | 400 |
| 标签、按钮、芯片 | 13–14px | 400–500 |
| 说明、元信息 | 11–12px | 400 |

## 圆角

v0 的刻度：0 / 2 / 4 / 6 / 8 / 12 / 16 / 全圆。落到 Tailwind 上是 `rounded-xs` 2、`rounded-sm` 6、`rounded-md` 8、`rounded-lg` 12、`rounded-xl` 16，交互件一律全圆。

一条规则：**卡片 16（`rounded-xl`），模板卡 8（`rounded-md`），输入框 12（`rounded-lg`），按钮与芯片全圆。** 不混用。

## 层级

没有投影。层级靠三样东西：发丝线、留白、填充色。

| 级 | 处理 | 用在哪 |
|---|---|---|
| 0 | 平的画布 | 页面、导航 |
| 1 | 1px 发丝线描边 + 白面 | 卡片、芯片、描边按钮 |
| 2 | 8% 黑环 `0 0 0 1px rgba(0,0,0,0.08)` | 模板缩略图、浮层 |
| 3 | 1px 输入框灰边 | 输入框 |
| 4 | 3px 核色环 `rgb(var(--color-core-rgb) / 0.22)` | 输入框聚焦 |

第 4 级是聚焦环，不是投影：它只跟焦点走，不跟高度走。

## 纹理

纯平矢量看着发死。Atoms 靠两层薄纹理打破：

- **颗粒层**：全页一个 `pointer-events-none` 的固定层，SVG `feTurbulence` 生成的噪点，亮色 `opacity .028`、暗色 `.05`，`mix-blend-mode` 亮色 `multiply`、暗色 `screen`。不进 DOM 流程，鼠标事件穿透。
- **核心光晕**：hero 背景一枚核色径向渐变，亮色低透明、暗色更亮，叠一层极淡网格线（1px，`color-mix` 到画布色），从 hero 往下淡出。

两层都跟着主题走，不写死颜色。

## 天空色带

过程段是全站唯一的大面积彩色：四个角色对应四段高度，一句话从地面爬到平流层。配色取自 `brand/palette-study.png` 存档的那套天空研究（01–04 号），只用前四段；05–10 号是深蓝紫，那是 AI 味的来源，禁用。

| 段 | 角色 | 渐变（180°） | 文字 |
|---|---|---|---|
| 01 · 0 m Sunrise | 制作人 | `#fee2ce → #fdd2c7 → #fca3a4 → #e78da5` | 墨 |
| 02 · 2 km Cloud Line | 视觉总监 | `#b7e3fb → #abe0fd → #b7cafa → #e4c3ea` | 墨 |
| 03 · 11 km Cruising | 前端工程师 | `#64c5fc → #59befd → #4b9ef4 → #3a86eb` | 墨 |
| 04 · 50 km Stratosphere | 评审员 | `#6f96f0 → #628dec → #626ace → #4854b7` | 白 |

三条规矩：

- **天空只做底**。色带不碰按钮、描边、阴影与图标，控件仍走近单色。
- **文字跟着底的明度走**，不跟色相走。前三段墨字，第四段白字；段内用 `--climb-ink / --climb-soft / --climb-num` 三个局部变量，固定写死——色带是内容，两种主题下不变，文字颜色也随之不变。
- **一次只用一片**。整段爬升算一片；页面其余部分一律近单色。色带之间不叠辉光不加投影。

## 组件

- **品牌标记**：`brand/atoms-mark.svg` 的内联版本。外框与四个轨道粒子用 `currentColor`（随文字色），核用 `--color-core-ink`——`--color-core` 亮色下对画布只有 1.2:1，22px 的核看不见；`core-ink` 是同一色系的深一档，暗色下就是那颗发光的酸绿。导航里 22px 高。
- **导航**：64px，画布底，底部一条发丝线。滚动时粘顶并起雾（`bg-canvas/78` + `backdrop-blur`）。工作台顶栏同一规格。首页的平滑滚动只挂在 `html.atoms-home` 上，工作台不挂——它左栏的滚动语义另有规定。
- **输入框** `.prompt-box`：白面，12px 圆角，1px 输入框灰边，内边距 12，首页宽 690。聚焦时第 4 级核色环。
- **主按钮**：近黑填充，白字，全圆，40px 高；箭头在按钮内的小圆里。
- **芯片**：白面，发丝线，全圆，32px 高。选中时反色成近黑填充。
- **卡片**：白面，发丝线，16px 圆角（模板卡 8px）。
- **缩略图**：画布底 + 8% 黑环，不加投影。iframe 按 1280×720 渲染，缩放比随卡片宽反算，铺满卡宽、盖满盒高，多余部分裁掉。
- **对话**：角色名一行 12px 半粗，下面一条发丝线隔开这一轮。

## 版式

- 容器 1216px，页边距 20–32px。
- 区块之间 96px（窄屏）到 128px（宽屏），靠留白分隔，没有色带。唯一例外是过程段的四段高度色带，它承担进度含义，是内容。
- 首页：承诺（品牌标记 + eyebrow + 巨标题 + 导语 + 输入框（动作行内含风格入口）+ 示例）→ 证据（三件可玩示例，5 : 4 : 3 三列错位，逐级下沉）→ 过程（左栏粘性标题 + 右栏四段高度色带，见「天空色带」）→ 你的应用 → 最近打开 → 尾注。
- 工作台：可拖拽双栏（对话列 + 预览区，24%–68%），输入框收在对话列内，预览区是一块扁平的白卡。
- 卡片网格 `repeat(auto-fit)` 语义；大卡必须 `min-w-0`，否则 iframe 撑爆轨道。

## 动效

动效只走 `transform` 与 `opacity`。曲线统一 `--ease-mass: cubic-bezier(0.32,0.72,0,1)`，入场 `--ease-out-soft: cubic-bezier(0.16,1,0.3,1)`。卡片 hover 不位移，只换描边颜色。

hero 的核心光晕有 7 秒一轮的呼吸，只改 `opacity`，幅度 0.5 到 0.85。`prefers-reduced-motion` 下全局动画时长压到 0.01ms，光晕静止。
