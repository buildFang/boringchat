# Design

boringchat 的界面采用 Linear 的设计系统：近纯黑的画布，四级表面阶梯加发丝线分层，靠线条而不是投影划出层级。暗色是默认。

来源是 [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) 里的 `design-md/linear.app/DESIGN.md`。下面是按 boringchat 的产品形态取舍后的落地版，不是原样复制。

```
analyzedBy: getdesign.md
license: "getdesign.md License — https://getdesign.md/license"
# Third-party analysis, not affiliated with v0. Keep the analyzedBy and license lines when copying or sharing this file.
```

## 取舍

Linear 是工具站，它的骨架是「克制的暗色 + 高密度信息 + 一处品牌色」。boringchat 是生成工具，首页还要交代清楚「一句话进，一个应用出」和四个角色在做什么，所以：

- 保留 Linear 的表面阶梯、发丝线、字阶、圆角与焦点环规格。
- 首页的主张留在左栏，不居中；居中会让输入框与下面三件示例各说各话。
- Linear 只发布暗色。亮色是按文档里 inverse 阶梯（`#ffffff` / `#f5f6f6` / `#f6f7f7`）推导的孪生版本：亮度翻过来，色相不动。
- 彩色只留一处：薰衣草蓝 `core`，限定品牌标记、主 CTA 与焦点环三处。其余一律近单色。彩只标「一句话变成应用」这件事本身。
- Linear 的示例区是齐整卡片。首页改成等宽三列：三件示例同权，谁也不是主角，生成权在用户手里。
- 过程段不用大面积色带。四段天空色带是上一版的方案，装饰超过了内容；现在换成右栏发丝线分隔的四行清单，编号用 mono，过程本身够有意思，不需要给它涂色。

## 主题

双主题，默认暗色。暗色由 `html.theme-dark` 覆盖同一组 CSS 变量；选择记在 `localStorage.atoms.theme`，`applyStoredThemeEarly()` 在 React 渲染前应用。

- 暗色（默认）：`#010102` 画布（近纯黑带一丝蓝调），`#0f1011` 表面，`#141516` 抬升面。
- 亮色：`#ffffff` 画布，`#f5f6f6` 表面，`#f6f7f7` 抬升面。

Tailwind 的 `dark:` 变体跟随 `.theme-dark`（`@custom-variant dark`），不跟系统偏好。shadcn 组件里的 `dark:` 写法因此是对的。

## 颜色

颜色走令牌（`src/index.css` 的 `@theme`），组件一律引用令牌类。没有第二个强调色；唯一的彩色是品牌核色 `core`。

| 令牌 | 暗色（默认） | 亮色 | 用途 |
|---|---|---|---|
| `--color-canvas` | `#010102` | `#ffffff` | 页面底色、导航 |
| `--color-surface` | `#0f1011` | `#f5f6f6` | 卡片、输入框、弹层 |
| `--color-raised` | `#141516` | `#f6f7f7` | 次级表面、禁用态 |
| `--color-hairline` | `#23252a` | `#e3e4e8` | 发丝线 |
| `--color-hairline-strong` | `#34343a` | `#cdcdd2` | 卡片 hover 时的描边 |
| `--color-input-border` | `#3e3e44` | `#c9c9c9` | 输入框描边 |
| `--color-ink` | `#f7f8f8` | `#000000` | 主文字、选中态填充 |
| `--color-muted` | `#8a8f98` | `#62666d` | 次级文字 |
| `--color-core` | `#5e6ad2` | `#5e6ad2` | 品牌核色：品牌标记、主 CTA、焦点环 |
| `--color-core-hover` | `#828fff` | `#828fff` | 主按钮 hover |
| `--color-core-ink` | `#828fff` | `#5e6ad2` | 核色的小尺寸版：标记的核、序号 |
| `--color-signal` | `#27a644` | `#27a644` | 成功 |
| `--color-alert` | `#b42318` | `#b42318` | 失败、危险动作 |
| `--color-chrome` | `#d4d5d9` | `#d4d5d9` | 滚动条 |

状态色承担语义，不承担装饰。核色承担品牌语义，装饰性用法一律不许。

核色出现在三个地方，别的地方不许出现：品牌标记的核、提交与收尾 CTA 的主按钮、输入框聚焦环。暗色下小尺寸的核用亮一档的 `--color-core-ink`（`#828fff`），保证 22px 的核看得见。

## 字体

全站 Geist，数字与元信息用 Geist Mono（`@fontsource/geist-sans`、`@fontsource/geist-mono`）。中文回落 PingFang SC。

字号台阶沿用 v0 刻度，字距按中文重排：巨标题 600 字重带激进负字距，eyebrow 13px 正字距（+0.4px）形成对照，正文 0。

| 用途 | 字号 | 字重 |
|---|---|---|
| H1 | `clamp(2.6rem,6.4vw,4.5rem)` | 600，负字距 |
| 段标题 | `clamp(1.5rem,2.4vw,2rem)` | 600 |
| 导语 | 18px | 400 |
| 正文 | 16px | 400 |
| eyebrow | 13px | 500，+0.4px |
| 标签、按钮、芯片 | 13–14px | 400–500 |
| 说明、元信息 | 11–12px | 400 |

## 圆角

v0 的刻度：0 / 2 / 4 / 6 / 8 / 12 / 16 / 全圆。落到 Tailwind 上是 `rounded-xs` 2、`rounded-sm` 6、`rounded-md` 8、`rounded-lg` 12、`rounded-xl` 16，交互件一律全圆。

一条规则：**卡片与示例预览面板 16（`rounded-xl`），输入框 8（`rounded-md`），按钮与芯片全圆。** 不混用。

## 层级

没有投影。层级靠三样东西：表面阶梯、发丝线、留白。

| 级 | 处理 | 用在哪 |
|---|---|---|
| 0 | 平的画布 | 页面、导航 |
| 1 | surface 面 + 1px 发丝线（`.bezel`） | 卡片、芯片、描边按钮 |
| 2 | 顶缘 1px 内侧白边 `inset 0 1px 0 rgb(255 255 255 / 0.06)`（`.edge-highlight`） | 暗色下的示例预览面板、浮层 |
| 3 | 1px 输入框灰边 | 输入框 |
| 4 | 3px 核色环 `rgb(var(--color-core-rgb) / 0.28)` | 输入框聚焦 |

第 2 级是 Linear 的「像素渲染」质感：暗色面板顶缘一道极淡白边，亮色不用。第 4 级是聚焦环，不是投影：它只跟焦点走，不跟高度走。全局 `:focus-visible` 用 2px 薰衣草蓝描边（60% 透明度，offset 2px）。

## 组件

- **品牌标记**：内联 SVG。外框与四个轨道粒子用 `currentColor`（随文字色），核用 `--color-core-ink`。导航里 22px 高。
- **导航**：56px，画布底。工作台顶栏同一规格。首页的平滑滚动只挂在 `html.atoms-home` 上，工作台不挂——它左栏的滚动语义另有规定（docs/verify.md 7c、7l）。
- **输入框** `.prompt-box`：surface 面，8px 圆角，1px 输入框灰边，首页宽 690。聚焦时边框混入核色并套第 4 级核色环。
- **主按钮**：薰衣草蓝填充，白字，全圆；hover 变亮（`--color-core-hover` `#828fff`）。只出现在提交按钮与收尾 CTA。
- **示例胶囊**：白/表面底，发丝线，全圆。hover 是表面抬升（`raised`），不是反色。
- **卡片与预览面板**：surface 面，发丝线，16px 圆角；暗色下加顶缘白边（`.edge-highlight`）。
- **缩略图**：画布底 + 发丝线，不加投影。iframe 按 1280×720 渲染，缩放比随卡片宽反算，铺满卡宽、盖满盒高，多余部分裁掉。
- **对话**：一条连续对话流。用户消息右对齐成气泡；每个角色的一次运行是一个块，块顶标一次角色名，块内是思考、工具调用、正文的多条消息。

## 版式

- 容器 1216px，页边距 20–32px。
- 区块之间 96px（窄屏）到 128px（宽屏），靠留白分隔。
- 首页：承诺段（品牌标记 + eyebrow + 巨标题 + 一句导语 + 输入框（动作行内含风格入口）+ 示例胶囊；lg 视口右侧带一块真实运行的示例预览面板）→ 证据段（三件可玩示例，等宽三列）→ 过程段（右栏发丝线分隔的四行清单，编号 mono）→ 你的应用 → 收尾 CTA 面板 → 尾注。
- 工作台：可拖拽双栏（对话列 + 预览区，24%–68%），输入框收在对话列内，预览区是 surface 面加发丝线。
- 卡片网格 `repeat(auto-fit)` 语义；大卡必须 `min-w-0`，否则 iframe 撑爆轨道。

## 动效

动效只走 `transform` 与 `opacity`。曲线统一 `--ease-mass: cubic-bezier(0.32,0.72,0,1)`，入场 `--ease-out-soft: cubic-bezier(0.16,1,0.3,1)`。卡片 hover 不位移，只换描边颜色。

区块进入视口时淡入上移一次。`prefers-reduced-motion` 下全局动画时长压到 0.01ms。
