import type { FontKey, StyleId } from "./protocol";

export interface StyleDirection {
  id: StyleId;
  name: string;
  blurb: string;
  fontKeys: FontKey[];
  swatch: [string, string, string];
  brief: string;
}

export const STYLE_DIRECTIONS: Record<StyleId, StyleDirection> = {
  "swiss-industrial": {
    id: "swiss-industrial",
    name: "瑞士工业",
    blurb: "刚性网格，巨型字号，唯一警示红",
    fontKeys: ["display-heavy", "mono"],
    swatch: ["#F4F4F0", "#0A0A0A", "#E61919"],
    brief: `来自 1960 年代企业识别系统与重型机械蓝图。
底色 #F4F4F0，墨色 #0A0A0A，唯一强调色 #E61919。
字体：Archivo Black 做巨型标题，JetBrains Mono 做全部元信息。
标题 clamp(3rem, 9vw, 9rem)，字距 -0.04em，行高 0.9，全大写。
元信息 11px 到 13px，字距 0.08em，全大写。
圆角一律 0。分界线 1px 或 2px 实线，横贯容器。
布局用 display: grid; gap: 1px，父子背景色对比生成分割线。
密度双峰：一处极密的等宽数据，一处极大的留白托住巨型字号。
技术符号做结构元素：[ ]、>>>、///、+ 十字准星、REV 2.6、UNIT / D-01。
禁止渐变、柔阴影、半透明。`,
  },
  "editorial-serif": {
    id: "editorial-serif",
    name: "编辑排版",
    blurb: "暖白纸感，衬线巨标题，非对称版式",
    fontKeys: ["editorial-serif", "body-sans"],
    swatch: ["#FDFBF7", "#2F3437", "#346538"],
    brief: `来自高成本杂志与作品集。
底色 #FDFBF7，正文 #2F3437，次级 #787774，强调色一个深墨绿 #346538 或深酒红 #9F2F2D。
字体：Instrument Serif 做标题，DM Sans 做正文。
标题 clamp(2.5rem, 6vw, 5.5rem)，字距 -0.03em，行高 1.05。
正文字号 17px 到 19px，行高 1.65，正文宽度不超过 68ch。
非对称版式：左半巨大标题，右半交错的内容块。或者标题跨栏，正文缩进两栏。
全站叠一层 position: fixed; pointer-events: none 的 SVG 噪点，opacity 0.03。
分界线 1px solid rgba(0,0,0,0.08)。圆角 0 到 4px。
动效：入场 translateY(12px) 加 opacity，600ms，cubic-bezier(0.16, 1, 0.3, 1)。`,
  },
  "neo-brutalist": {
    id: "neo-brutalist",
    name: "新粗野",
    blurb: "硬边框，位移阴影，高饱和色块",
    fontKeys: ["grotesk", "mono"],
    swatch: ["#FFFDF5", "#111111", "#FF5C00"],
    brief: `高对比色块，硬边框，位移阴影。
底色 #FFFDF5 或 #111111，二选一，不混。
色板取三个高饱和纯色，例如 #FF5C00、#0B5FFF、#00C27A，加黑白。
字体：Space Grotesk 700 做标题，JetBrains Mono 做标签。
边框 3px solid #111111。阴影是硬位移 6px 6px 0 #111111，无模糊。
圆角 0。按钮按下时位移到 2px 2px 0，同时 translate(4px, 4px)。
布局故意错位：卡片旋转 -1.5deg 到 2deg，768px 以下取消旋转。
标签全大写，字距 0.1em，实色底。
禁止渐变、模糊、柔和过渡。动效时长 120ms 以内，cubic-bezier(0.2, 0, 0, 1)。`,
  },
  "quiet-luxury": {
    id: "quiet-luxury",
    name: "静谧奢华",
    blurb: "大留白，双层包边，极慢的动效",
    fontKeys: ["editorial-serif", "body-sans"],
    swatch: ["#0B0B0C", "#EDEDEA", "#C8A96A"],
    brief: `大留白，双层包边，极慢的动效。
底色 #0B0B0C 或 #F7F6F3，二选一。深色时前景 #EDEDEA，浅色时前景 #1A1A18。
强调色一个低饱和金属色：#C8A96A 或 #8E9B8A。
字体：Instrument Serif 做标题，DM Sans 做正文。
区块纵向内边距 96px 到 160px。
双层包边：外壳 padding 6px、border-radius 28px、1px 发丝边；内芯自己的背景、border-radius 22px、inset 0 1px 1px rgba(255,255,255,0.12) 高光。
按钮全圆角胶囊，padding 12px 24px。尾部箭头包在自己的圆形容器里，hover 时斜向位移 1px。
动效 700ms，cubic-bezier(0.32, 0.72, 0, 1)。按下 scale(0.98)。
阴影极度扩散，透明度低于 0.05。禁止硬阴影。`,
  },
  "terminal-crt": {
    id: "terminal-crt",
    name: "终端 CRT",
    blurb: "磷光扫描线，等宽统治，ASCII 框架",
    fontKeys: ["mono"],
    swatch: ["#0A0A0A", "#EAEAEA", "#4AF626"],
    brief: `只用暗色。等宽字体统治一切。
底色 #0A0A0A，磷光白 #EAEAEA，警示红 #E61919。磷光绿 #4AF626 只给一个状态指示灯，不做正文色。
字体：只有 JetBrains Mono。
正文 13px 到 15px，字距 0.04em，行高 1.45。标题 20px 到 32px，全大写。
圆角 0，边框 1px solid rgba(234,234,234,0.18)。
扫描线：repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0.16) 4px)，固定在 pointer-events-none 层。
框架用 ASCII：[ SYSTEM ]、< 01 >、┌─┐、>>>。
数据用 <samp>、<kbd>、<output>、<dl>。
光标闪烁 1s steps(2, jump-none) infinite。禁止渐变背景、柔阴影、非等宽字体。`,
  },
  "soft-tactile": {
    id: "soft-tactile",
    name: "软触感",
    blurb: "柔和体积，同心圆角，可按压回弹",
    fontKeys: ["grotesk", "body-sans"],
    swatch: ["#EEF0F4", "#3A3F47", "#5B7CFA"],
    brief: `浅色，柔和体积，可按压的物理感。
底色 #EEF0F4，卡片 #FFFFFF，正文 #3A3F47，强调色一个柔和的 #5B7CFA 或 #E08A5B。
字体：Space Grotesk 做标题，DM Sans 做正文。
圆角 20px 到 28px，同心：外壳 28px，内芯 22px。
阴影双向：0 1px 2px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.06)，加 inset 0 1px 0 rgba(255,255,255,0.9)。
控件按下时 scale(0.97) 加阴影收缩，240ms，cubic-bezier(0.34, 1.56, 0.64, 1)。
布局用不等宽 bento 网格，卡片跨度不同，间距 20px 到 28px。
禁止硬边框、纯黑文字、高饱和大色块。`,
  },
};

export const STYLE_LIST = Object.values(STYLE_DIRECTIONS);

export const FONT_FAMILIES: Record<FontKey, string> = {
  "display-heavy": '"Archivo Black"',
  "editorial-serif": '"Instrument Serif"',
  grotesk: '"Space Grotesk"',
  "body-sans": '"DM Sans"',
  mono: '"JetBrains Mono"',
};

export const CJK_FALLBACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';