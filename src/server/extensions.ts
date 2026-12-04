import {
  defineExtension,
  defineTool,
  ROOT_CONVERSATION_ID,
  section,
  type Extension,
} from "@earendil-works/pi-durable";
import { arr, obj, oneOf, str } from "@earendil-works/pi-schema";
import { FONT_KEYS, STYLE_IDS, type FontKey, type RoleId, type StyleId } from "../shared/protocol";
import { STYLE_DIRECTIONS } from "../shared/styles";
import { ArtifactDoc, BriefDoc, CrewDoc, DesignDoc, MetaDoc } from "./docs";
import { injectFonts } from "./fonts";
import { formatKilobytes, validateApp, validateInjected } from "./validate-app";
import { readUrl } from "./read-url";

const encoder = new TextEncoder();

function text(value: string) {
  return { output: [{ type: "text" as const, text: value }] };
}

function fail(value: string) {
  return { output: [{ type: "text" as const, text: value }], isError: true };
}

const BriefParameters = obj({
  title: str({ description: "应用的具体名字，1 到 40 字符", minLength: 1, maxLength: 40 }),
  items: arr(str({ description: "一条可判定的行为需求" }), {
    description: "4 到 8 条需求",
    minItems: 4,
    maxItems: 8,
  }),
});

const DesignParameters = obj({
  style: oneOf(STYLE_IDS, { description: "选定的风格方向 id" }),
  fontKeys: arr(oneOf(FONT_KEYS), {
    description: "注入的字体，1 到 2 个",
    minItems: 1,
    maxItems: 2,
  }),
  tokens: str({
    description: "可以直接抄进 CSS 的数值清单，200 到 4000 字符",
    minLength: 200,
    maxLength: 4000,
  }),
  signature: str({
    description: "让这一版与众不同的标志性细节，10 到 400 字符",
    minLength: 10,
    maxLength: 400,
  }),
});

const AppParameters = obj({
  html: str({ description: "完整的单文件 HTML，从 <!doctype html> 到 </html>" }),
});

const ReviewParameters = obj({
  verdict: oneOf(["pass", "revise"] as const, { description: "验收结论" }),
  notes: arr(str({ description: "一条指名道姓的返修意见" }), {
    description: "revise 时 1 到 3 条，pass 时可为空",
    maxItems: 3,
  }),
});

const UrlParameters = obj({
  url: str({ description: "要读的公网 http(s) 链接" }),
});

const readUrlTool = defineTool<typeof UrlParameters>({
  name: "read_url",
  description: "抓一个公开网页并返回纯文本。用户给了参考链接时先读它，再动手。",
  parameters: UrlParameters,
  replay: "safe",
  async execute({ url }) {
    const result = await readUrl(url);
    if (!result.ok) return fail(result.error);
    const head = `${result.url}${result.title ? `\n标题：${result.title}` : ""}${result.truncated ? "\n（正文过长，已截断）" : ""}\n\n`;
    return text(head + result.text);
  },
});

const writeBrief = defineTool<typeof BriefParameters>({
  name: "write_brief",
  description: "提交需求清单。4 到 8 条，每条描述一个可判定的行为。",
  parameters: BriefParameters,
  replay: "safe",
  // 模型常把清单写成 {text:"…"} 而不是字符串。校验前先修一次，省一轮返工。
  prepareArguments(args) {
    if (args === null || typeof args !== "object") return args as never;
    const record = args as { title?: unknown; items?: unknown };
    if (!Array.isArray(record.items)) return args as never;
    const items = record.items.map((item) => {
      if (typeof item === "string") return item;
      if (item !== null && typeof item === "object") {
        const fields = item as Record<string, unknown>;
        for (const key of ["text", "item", "description", "requirement", "content"]) {
          if (typeof fields[key] === "string") return fields[key];
        }
      }
      return item;
    });
    return { ...record, items } as never;
  },
  async execute({ title, items }, api, context) {
    await api.commit(async (tx) => {
      const brief = await tx.doc(BriefDoc, ROOT_CONVERSATION_ID);
      brief.title = title;
      brief.items = items;
      const meta = await tx.doc(MetaDoc, ROOT_CONVERSATION_ID);
      meta.title = title;
    }, context);
    return text(`已记录需求「${title}」，共 ${items.length} 条。`);
  },
});

const writeDesign = defineTool<typeof DesignParameters>({
  name: "write_design",
  description: "提交风格方向与 design tokens。",
  parameters: DesignParameters,
  replay: "safe",
  async execute({ style, fontKeys, tokens, signature }, api, context) {
    await api.commit(async (tx) => {
      const design = await tx.doc(DesignDoc, ROOT_CONVERSATION_ID);
      design.style = style as StyleId;
      design.fontKeys = fontKeys as FontKey[];
      design.tokens = tokens;
      design.signature = signature;
      const meta = await tx.doc(MetaDoc, ROOT_CONVERSATION_ID);
      meta.style = style as StyleId;
    }, context);
    return text(`已定风格 ${style}（${STYLE_DIRECTIONS[style as StyleId].name}），字体 ${fontKeys.join(" + ")}。`);
  },
});

const readApp = defineTool({
  name: "read_app",
  description: "读当前产物的完整 HTML 与版本号。",
  parameters: obj({}),
  replay: "safe",
  async execute(_args, api, context) {
    const artifact = await api.snapshot(ArtifactDoc, ROOT_CONVERSATION_ID, context);
    if (artifact === undefined || artifact.version === 0) {
      return text("当前没有产物，version 0。这是第一次生成。");
    }
    return text(`version ${artifact.version}，${artifact.bytes} 字节。\n\n${artifact.html}`);
  },
});

const writeApp = defineTool<typeof AppParameters>({
  name: "write_app",
  description: "提交完整的单文件 HTML。校验不通过会返回具体原因，按原因重写。",
  parameters: AppParameters,
  replay: "safe",
  async execute({ html }, api, context) {
    const checked = validateApp(html);
    if (!checked.ok) return fail(checked.error);

    const design = await api.snapshot(DesignDoc, ROOT_CONVERSATION_ID, context);
    const brief = await api.snapshot(BriefDoc, ROOT_CONVERSATION_ID, context);
    const fontKeys = design?.fontKeys ?? [];
    const injected = injectFonts(html.trim(), fontKeys);
    const injectedBytes = encoder.encode(injected).byteLength;
    const sizeCheck = validateInjected(injectedBytes);
    if (!sizeCheck.ok) return fail(sizeCheck.error);

    const plan =
      design === undefined || design.tokens === ""
        ? null
        : {
            style: design.style,
            fontKeys: design.fontKeys,
            tokens: design.tokens,
            signature: design.signature,
            briefTitle: brief?.title ?? "",
            briefItems: brief?.items ?? [],
          };

    const now = Date.now();
    const version = await api.commit(async (tx) => {
      const artifact = await tx.doc(ArtifactDoc, ROOT_CONVERSATION_ID);
      if (artifact.version > 0) {
        artifact.previous = [
          {
            version: artifact.version,
            html: artifact.html,
            bytes: artifact.bytes,
            updatedAt: artifact.updatedAt,
            plan: artifact.plan,
          },
          ...artifact.previous,
        ].slice(0, 2);
      }
      artifact.version += 1;
      artifact.html = injected;
      artifact.bytes = injectedBytes;
      artifact.updatedAt = now;
      artifact.plan = plan;
      return artifact.version;
    }, context);

    return text(`已写入 index.html（${formatKilobytes(injectedBytes)}，v${version}）。`);
  },
});

const writeReview = defineTool<typeof ReviewParameters>({
  name: "write_review",
  description: "提交验收结论。revise 时给 1 到 3 条指名道姓的意见。",
  parameters: ReviewParameters,
  replay: "safe",
  async execute({ verdict, notes }, api, context) {
    if (verdict === "revise" && notes.length === 0) {
      return fail("判 revise 必须给至少 1 条意见。");
    }
    await api.commit(async (tx) => {
      const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
      crew.review = { verdict: verdict as "pass" | "revise", notes };
    }, context);
    return text(verdict === "pass" ? "验收通过。" : `要求返修，${notes.length} 条意见。`);
  },
});

function briefBlock(brief: { title: string; items: string[] } | undefined): string {
  if (brief === undefined || brief.items.length === 0) return "需求清单：尚未生成。";
  return `需求清单「${brief.title}」：\n${brief.items.map((item, index) => `${index + 1}. ${item}`).join("\n")}`;
}

function designBlock(
  design: { style: StyleId; fontKeys: FontKey[]; tokens: string; signature: string } | undefined,
): string {
  if (design === undefined || design.tokens === "") return "design tokens：尚未生成。";
  return `风格方向：${design.style}（${STYLE_DIRECTIONS[design.style].name}）
注入字体：${design.fontKeys.join(" + ")}
标志性细节：${design.signature}
design tokens：
${design.tokens}`;
}

export function createRoleExtension(role: RoleId): Extension {
  const contextSection = section("atoms_context", async (input, context) => {
    const meta = await input.read.snapshot(MetaDoc, ROOT_CONVERSATION_ID, context);
    const brief = await input.read.snapshot(BriefDoc, ROOT_CONVERSATION_ID, context);
    const design = await input.read.snapshot(DesignDoc, ROOT_CONVERSATION_ID, context);
    const crew = await input.read.snapshot(CrewDoc, ROOT_CONVERSATION_ID, context);
    const artifact = await input.read.snapshot(ArtifactDoc, ROOT_CONVERSATION_ID, context);

    const head = `用户最初的一句话：${meta?.prompt ?? ""}\n当前是第 ${(crew?.round ?? 0) + 1} 轮。`;

    if (role === "producer") {
      const existing = brief !== undefined && brief.items.length > 0 ? `\n\n已有${briefBlock(brief)}` : "";
      const current =
        artifact !== undefined && artifact.version > 0
          ? `\n\n已有产物 v${artifact.version}，${artifact.bytes} 字节。这一轮是追问，输出修订后的完整需求清单。`
          : "";
      return head + existing + current;
    }

    if (role === "art-director") {
      const requested =
        crew?.requestedStyle != null ? `\n用户指定了风格方向：${crew.requestedStyle}，必须用它。` : "";
      const avoid =
        crew?.avoidStyles != null && crew.avoidStyles.length > 0
          ? `\navoidStyles（画廊里最近用过，请避开）：${crew.avoidStyles.join(", ")}`
          : "";
      const keep =
        artifact !== undefined && artifact.version > 0 && design !== undefined && design.tokens !== ""
          ? `\n\n这是追问轮，已定风格如下。除非用户明确要求换，沿用它并把 tokens 原样提交。\n${designBlock(design)}`
          : "";
      return `${head}\n\n${briefBlock(brief)}${requested}${avoid}${keep}`;
    }

    if (role === "engineer") {
      const version =
        artifact !== undefined && artifact.version > 0
          ? `\n当前产物 v${artifact.version}。先调用 read_app 读它，再提交完整的新版本。`
          : "\n当前没有产物，这是第一次生成。";
      const notes =
        crew?.review != null && crew.review.verdict === "revise"
          ? `\n\n评审要求返修：\n${crew.review.notes.map((note, index) => `${index + 1}. ${note}`).join("\n")}`
          : "";
      return `${head}\n\n${briefBlock(brief)}\n\n${designBlock(design)}${version}${notes}`;
    }

    const html =
      artifact !== undefined && artifact.version > 0
        ? `\n\n产物 v${artifact.version} 全文：\n${artifact.html}`
        : "\n\n当前没有产物。判 revise，意见写「没有产物」。";
    return `${head}\n\n${briefBlock(brief)}\n\n${designBlock(design)}${html}`;
  });

  const tools =
    role === "producer"
      ? [readUrlTool, writeBrief]
      : role === "art-director"
        ? [readUrlTool, writeDesign]
        : role === "engineer"
          ? [readApp, writeApp]
          : [readApp, writeReview];

  return defineExtension({
    name: `atoms.${role}`,
    tools,
    sections: [contextSection],
  });
}

export const ROLE_EXTENSIONS: Record<RoleId, Extension> = {
  producer: createRoleExtension("producer"),
  "art-director": createRoleExtension("art-director"),
  engineer: createRoleExtension("engineer"),
  critic: createRoleExtension("critic"),
};