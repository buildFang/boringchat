# Design

## Theme

双主题，默认亮色。暗色由 `html.theme-dark` 覆盖同一组 CSS 变量；选择记在 `localStorage.atoms.theme`，`applyStoredThemeEarly()` 在 React 渲染前应用。

- 亮色（默认）：暖纸画布，应用卡片是主角。
- 暗色：深底仪表，生成过程的高密度视图。

页面反差是刻意的：首页亮色门面，工作台暗色高密度。

## Color Palette

颜色走令牌（`src/index.css` 的 `@theme`），组件一律引用令牌类。

| 令牌 | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--color-canvas` | `#f7f5f0` | `#0b0b0c` | 页面底色 |
| `--color-surface` | `#ffffff` | `#131315` | 卡面 |
| `--color-raised` | `#efebdd` | `#1a1a1d` | 次级表面、禁用态 |
| `--color-hairline` | `rgba(20,20,18,.09)` | `#2a2a2e` | 分界线 |
| `--color-ink` | `#141412` | `#ededea` | 主文字 |
| `--color-muted` | `#6b6a62` | `#8d8d86` | 次级文字 |
| `--color-brass` | `#2e2a25` | `#c8a96a` | 强调、角色名、进度 |
| `--color-signal` | `#346538` | `#6ee7a8` | 成功 |
| `--color-alert` | `#9f2f2d` | `#e0644f` | 失败、危险动作 |
| `--color-chrome` | `#dcd8cd` | `#26262a` | 浏览器圆点、滚动条 |

中性色全部向纸墨色偏色，无纯黑白。强调策略接近 Committed：产物自身的颜色是页面上最大的色源，界面令牌保持低调。

## Typography

单一字体家族承担全站，靠字重与字号对比出层级。

- 正文与界面：DM Sans（可变字重）
- 数据与元信息：JetBrains Mono（可变字重），全大写 + 0.14em 以上字距
- 工作台标题：Instrument Serif（沿用既有识别，首页不再使用）

层级比例 ≥1.25：H1 `clamp(2.9rem,7vw,5.6rem)` / H2 `clamp(1.4rem,2.6vw,2rem)` / 正文 15–17px / 元信息 10px。正文行长上限约 60ch。

## Components

- **Double-bezel 容器** `.bezel` + `.bezel-core`：外壳 `--bezel-shell`/`--bezel-edge`，内芯自带高光 `--core-highlight`。
- **Composer**：双包边输入区，尾部「按钮中按钮」箭头，紧凑与堆叠两种模式。
- **CrewRail**：四步流水线，当前步骤 Loader + Shimmer + 秒数。
- **ChatThread**：按「角色一次运行」分块的对话流，内嵌 Reasoning / Tool。
- **BuildSheet**：施工图，风格骨架 + 实时代码流。
- **胶囊 chips**：风格方向、版本、最近打开。
- 动效曲线统一 `--ease-mass: cubic-bezier(0.32,0.72,0,1)`，入场 `--ease-out-soft: cubic-bezier(0.16,1,0.3,1)`。

## Layout

- 首页：承诺段（巨标题 + 输入框）→ 证据段（三件可玩示例）→ 过程段（四角色编号行）→ 你的应用 → 尾注。
- 工作台：可拖拽双栏（对话列 + 预览区，24%–68%），底部输入框收在对话列内。
- 卡片网格 `repeat(auto-fit)` 语义；大卡必须 `min-w-0`，否则 iframe 撑爆轨道。
- 区块间距随节奏变化：证据段紧贴承诺段，过程段拉开，尾注回归克制。
