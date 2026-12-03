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

## 主题

双主题，默认亮色。暗色由 `html.theme-dark` 覆盖同一组 CSS 变量；选择记在 `localStorage.atoms.theme`，`applyStoredThemeEarly()` 在 React 渲染前应用。

- 亮色（默认）：`#fafafa` 画布，白色面板，近黑文字。
- 暗色：`#0a0a0a` 画布，`#111113` 面板，浅色文字。

Tailwind 的 `dark:` 变体已经改成跟随 `.theme-dark`（`@custom-variant dark`），不跟系统偏好。shadcn 组件里的 `dark:` 写法因此是对的。

## 颜色

颜色走令牌（`src/index.css` 的 `@theme`），组件一律引用令牌类。没有强调色，唯一的填充色是近黑。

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
| `--color-signal` | `#2f6f4f` | `#6ee7a8` | 成功 |
| `--color-alert` | `#b42318` | `#f08a80` | 失败、危险动作 |
| `--color-chrome` | `#e4e4e7` | `#2c2c30` | 滚动条 |

状态色是唯一允许的彩色，因为它们承担语义，不承担装饰。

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

## 组件

- **导航**：64px，画布底，底部一条发丝线。工作台顶栏同一规格。
- **输入框** `.prompt-box`：白面，12px 圆角，1px 输入框灰边，内边距 12，首页宽 690。
- **主按钮**：近黑填充，白字，全圆，40px 高；箭头在按钮内的小圆里。
- **芯片**：白面，发丝线，全圆，32px 高。选中时反色成近黑填充。
- **卡片**：白面，发丝线，16px 圆角（模板卡 8px）。
- **缩略图**：画布底 + 8% 黑环，不加投影。iframe 按 1280×720 渲染，缩放比随卡片宽反算，铺满卡宽、盖满盒高，多余部分裁掉。
- **对话**：角色名一行 12px 半粗，下面一条发丝线隔开这一轮。

## 版式

- 容器 1216px，页边距 20–32px。
- 区块之间 96px（窄屏）到 128px（宽屏），靠留白分隔，没有色带。
- 首页：承诺（标题 + 导语 + 输入框（动作行内含风格入口）+ 示例）→ 证据（三件可玩示例）→ 过程（四张角色卡）→ 你的应用 → 尾注。
- 工作台：可拖拽双栏（对话列 + 预览区，24%–68%），输入框收在对话列内，预览区是一块扁平的白卡。
- 卡片网格 `repeat(auto-fit)` 语义；大卡必须 `min-w-0`，否则 iframe 撑爆轨道。

## 动效

动效只走 `transform` 与 `opacity`。曲线统一 `--ease-mass: cubic-bezier(0.32,0.72,0,1)`，入场 `--ease-out-soft: cubic-bezier(0.16,1,0.3,1)`。卡片 hover 不位移，只换描边颜色。
