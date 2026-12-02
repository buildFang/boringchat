import {
  fauxAssistantMessage,
  fauxProvider,
  fauxText,
  fauxToolCall,
  type FauxProviderHandle,
} from "@earendil-works/pi-ai/providers/faux";
import type { AssistantMessage, Message, TranscriptContext } from "@earendil-works/pi-ai";
import { STYLE_IDS, type RoleId, type StyleId } from "../shared/protocol";
import { STYLE_DIRECTIONS } from "../shared/styles";
import { detectKind, KIND_BRIEFS, KIND_TITLES, KIT_TOKENS, renderApp } from "./app-kit";

export const DEMO_PROVIDER_ID = "atoms-demo";
export const DEMO_MODEL_ID = "offline-crew";

/** Pi 只重发变化过的 section，后面的系统消息覆盖前面的同名 section。 */
function systemText(messages: readonly Message[]): string {
  const parts: string[] = [];
  const sections = new Map<string, string>();
  for (const message of messages) {
    if (message.role !== "system") continue;
    parts.push(
      typeof message.content === "string"
        ? message.content
        : message.content.map((part) => part.text).join("\n"),
    );
    for (const [key, value] of Object.entries(message.sections ?? {})) {
      if (typeof value === "string") sections.set(key, value);
      else sections.delete(key);
    }
  }
  return [...parts, ...sections.values()].join("\n");
}

function lastUser(messages: readonly Message[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role === "user") {
      return typeof message.content === "string"
        ? message.content
        : message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
    }
  }
  return "";
}

function roleOf(system: string): RoleId {
  if (system.includes("你是视觉总监")) return "art-director";
  if (system.includes("你是前端工程师")) return "engineer";
  if (system.includes("你是评审员")) return "critic";
  return "producer";
}

/** 只看最近一条用户消息之后的工具结果：追问是新一轮，要重新调用工具。 */
function alreadyCalled(messages: readonly Message[], tool: string): boolean {
  let start = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      start = index + 1;
      break;
    }
  }
  return messages
    .slice(start)
    .some((message) => message.role === "toolResult" && message.toolName === tool);
}

/** 应用种类只看用户最初那句话。角色收到的指令里也有「清单」这类词，不能拿它判种类。 */
function originalPrompt(system: string, messages: readonly Message[]): string {
  const match = /用户最初的一句话：([^\n]*)/.exec(system);
  const base = match?.[1]?.trim() ?? "";
  if (base.length > 0) return base;
  for (const message of messages) {
    if (message.role !== "user") continue;
    return typeof message.content === "string"
      ? message.content
      : message.content.map((part) => (part.type === "text" ? part.text : "")).join("");
  }
  return lastUser(messages);
}

function pickStyle(system: string, prompt: string): StyleId {
  const requested = /用户指定了风格方向：([a-z-]+)/.exec(system);
  if (requested !== null && (STYLE_IDS as readonly string[]).includes(requested[1])) {
    return requested[1] as StyleId;
  }
  const keep = /风格方向：([a-z-]+)/.exec(system);
  if (keep !== null && (STYLE_IDS as readonly string[]).includes(keep[1])) {
    return keep[1] as StyleId;
  }
  const avoid = /avoidStyles（[^）]*）：([a-z,\s-]+)/.exec(system);
  const blocked = new Set((avoid?.[1] ?? "").split(/[,\s]+/).filter(Boolean));
  let hash = 0;
  for (const character of prompt) hash = (hash * 31 + character.codePointAt(0)!) % 100000;
  const open = STYLE_IDS.filter((id) => !blocked.has(id));
  const pool = open.length > 0 ? open : [...STYLE_IDS];
  return pool[hash % pool.length];
}

function briefTitle(system: string, prompt: string): string {
  const match = /需求清单「([^」]+)」/.exec(system);
  if (match !== null) return match[1];
  return KIND_TITLES[detectKind(prompt)];
}

function tokensSummary(style: StyleId): string {
  const tokens = KIT_TOKENS[style];
  return `底色 ${tokens.bg}
卡面 ${tokens.surface}
正文 ${tokens.fg}
次级 ${tokens.muted}
强调 ${tokens.accent}
第二强调 ${tokens.accent2}
分界 ${tokens.line}
外圆角 ${tokens.radius}，内圆角 ${tokens.radiusInner}
边框 ${tokens.border}
阴影 ${tokens.shadow}
标题字体 ${tokens.display.split(",")[0]}，字重 ${tokens.displayWeight}，字距 ${tokens.displayTracking}，大小写 ${tokens.displayCase}
正文字体 ${tokens.body.split(",")[0]}
等宽字体 ${tokens.mono.split(",")[0]}
动效时长 ${tokens.dur}，缓动 ${tokens.ease}
字号阶梯：标题 clamp(2rem,4.6vw,3.2rem)，正文 15px，元信息 11px
间距基数 6px，卡片内边距 22px，区块间距 18px`;
}

const SIGNATURES: Record<StyleId, string> = {
  "swiss-industrial": "倒计时数字用 Archivo Black 撑满左半屏，秒数与分钟之间只用一个红色冒号分隔，进度条是一条 8px 的实心黑杠。",
  "editorial-serif": "标题用 Instrument Serif 排到 4rem，正文压在 68ch 以内，整页盖一层 3.5% 的胶片噪点。",
  "neo-brutalist": "每张卡片带 6px 硬位移阴影并轻微旋转，按下按钮时卡片跟着位移 4px，像被真的按下去。",
  "quiet-luxury": "所有面板是双层包边：6px 外壳托住 22px 内芯，内芯顶部有一道 1px 的高光，动效一律 700ms。",
  "terminal-crt": "整页盖 CRT 扫描线，所有文字都是等宽大写，当前步进用红色描边而不是填充。",
  "soft-tactile": "控件按下时缩到 0.97 并回弹，卡片是 28px 外壳套 22px 内芯的同心圆角。",
};

export function demoResponse(messages: readonly Message[]): AssistantMessage {
  const system = systemText(messages);
  const role = roleOf(system);
  const prompt = originalPrompt(system, messages);
  const kind = detectKind(prompt);
  const style = pickStyle(system, prompt);
  const title = briefTitle(system, prompt);

  if (role === "producer") {
    if (!alreadyCalled(messages, "write_brief")) {
      return fauxAssistantMessage([
        fauxText("先把这句话拆成可判定的行为。"),
        fauxToolCall("write_brief", { title, items: KIND_BRIEFS[kind] }),
      ], { stopReason: "toolUse" });
    }
    return fauxAssistantMessage("需求已提交，补齐了默认值、边界与归零后的行为。");
  }

  if (role === "art-director") {
    if (!alreadyCalled(messages, "write_design")) {
      return fauxAssistantMessage([
        fauxText(`选 ${style}。`),
        fauxToolCall("write_design", {
          style,
          fontKeys: KIT_TOKENS[style].fontKeys,
          tokens: tokensSummary(style),
          signature: SIGNATURES[style],
        }),
      ], { stopReason: "toolUse" });
    }
    return fauxAssistantMessage(`风格定为${STYLE_DIRECTIONS[style].name}，数值已提交。`);
  }

  if (role === "engineer") {
    if (!alreadyCalled(messages, "write_app")) {
      return fauxAssistantMessage([
        fauxText("按需求与 tokens 写完整文件。"),
        fauxToolCall("write_app", { html: renderApp(kind, style, title) }),
      ], { stopReason: "toolUse" });
    }
    return fauxAssistantMessage("已提交完整单文件 HTML，零外链，交互按需求清单逐条实现。");
  }

  if (!alreadyCalled(messages, "write_review")) {
    return fauxAssistantMessage([
      fauxText("逐条对照需求清单。"),
      fauxToolCall("write_review", {
        verdict: "pass",
        notes: [`${KIND_BRIEFS[kind].length} 条需求全部满足，色板与圆角与 design tokens 一致。`],
      }),
    ], { stopReason: "toolUse" });
  }
  return fauxAssistantMessage("验收通过。");
}

/**
 * 离线演示用的 provider：pi-ai 自带的 faux provider，按角色与阶段脚本化回答。
 * 会话、工具、校验、Durable Object 存储走的都是真实路径，只有模型这一段是脚本。
 */
export function createDemoProvider(): FauxProviderHandle {
  const handle = fauxProvider({
    provider: DEMO_PROVIDER_ID,
    api: "openai-completions",
    models: [{ id: DEMO_MODEL_ID, name: "离线机组", contextWindow: 131072, maxTokens: 32768 }],
    tokensPerSecond: 900,
  });
  // faux 的响应队列消费一次少一个。脚本是转录的纯函数，排满一队列即可。
  handle.setResponses(
    Array.from({ length: 512 }, () => (context: TranscriptContext) => demoResponse(context.messages)),
  );
  return handle;
}