import type { EntryRecord, LiveState } from "@earendil-works/pi-durable";
import type { Draft, ImageRef, Lane, LaneMessage, RoleId } from "../shared/protocol";

export interface RoleView {
  entries: readonly EntryRecord[];
  live: LiveState | undefined;
}

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) =>
      part !== null && typeof part === "object" && "type" in part && part.type === "text"
        ? String((part as { text: unknown }).text)
        : "",
    )
    .join("");
}

/** 上传的图片记在 entry.data 里，快照只带 id，不带 base64。 */
function imagesOf(data: unknown): ImageRef[] {
  if (data === null || typeof data !== "object") return [];
  const list = (data as { images?: unknown }).images;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    if (item === null || typeof item !== "object") return [];
    const { id, mimeType } = item as { id?: unknown; mimeType?: unknown };
    return typeof id === "string" && typeof mimeType === "string" ? [{ id, mimeType }] : [];
  });
}

function summaryOf(content: unknown): string {
  const text = textOf(content).trim();
  return text.length > 240 ? `${text.slice(0, 240)}…` : text;
}

/** 把一个角色的 Pi 转录与 live 状态投影成界面用的泳道。纯函数。 */
export function projectLane(role: RoleId, view: RoleView | undefined): Lane {
  if (view === undefined) return { role, status: "waiting", messages: [] };

  const messages: LaneMessage[] = [];
  for (const entry of view.entries) {
    const message = entry.model?.[0];
    if (message === undefined) continue;
    if (message.role === "user") {
      const text = textOf(message.content);
      const images = imagesOf(entry.data);
      if (text !== "" || images.length > 0) {
        messages.push({ kind: "user", at: message.timestamp, text, images });
      }
      continue;
    }
    if (message.role === "assistant") {
      const text = textOf(message.content);
      if (text.trim() !== "") {
        messages.push({ kind: "assistant", at: message.timestamp, text, streaming: false });
      }
      for (const part of message.content) {
        if (part.type === "toolCall") {
          messages.push({
            kind: "tool",
            at: message.timestamp,
            name: part.name,
            summary: "调用中",
            ok: true,
            version: null,
          });
        }
      }
      continue;
    }
    if (message.role === "toolResult") {
      const last = [...messages].reverse().find((item) => item.kind === "tool" && item.name === message.toolName);
      const summary = summaryOf(message.content);
      if (last !== undefined && last.kind === "tool") {
        last.summary = summary;
        last.ok = !message.isError;
        last.version = versionOf(message.toolName, summary);
      } else {
        messages.push({
          kind: "tool",
          at: message.timestamp,
          name: message.toolName,
          summary,
          ok: !message.isError,
          version: versionOf(message.toolName, summary),
        });
      }
    }
  }

  const live = view.live;
  const lastAt = messages.length > 0 ? messages[messages.length - 1].at : 0;
  const partial = live?.generation?.message;
  if (partial !== undefined) {
    const thinking = partial.content
      .filter((part) => part.type === "thinking")
      .map((part) => part.thinking)
      .join("");
    if (thinking.trim() !== "") {
      messages.push({ kind: "thinking", at: partial.timestamp, text: thinking });
    }
    const text = textOf(partial.content);
    if (text.trim() !== "") {
      messages.push({ kind: "assistant", at: partial.timestamp, text, streaming: true });
    }
    for (const part of partial.content) {
      if (part.type === "toolCall") {
        messages.push({
        kind: "tool",
        at: partial.timestamp,
        name: part.name,
        summary: "正在写参数",
        ok: true,
        version: null,
      });
      }
    }
  }
  const retry = live?.generation?.retry;
  if (retry !== undefined) {
    messages.push({ kind: "notice", at: lastAt, text: `第 ${live?.generation?.attempt ?? 1} 次尝试失败，退避重试中：${retry.error}` });
  }
  for (const slot of live?.tools ?? []) {
    if (slot.status === "done") continue;
    messages.push({
      kind: "tool",
      at: lastAt,
      name: slot.name,
      summary: slot.status === "running" ? (slot.output ?? "运行中") : "等待中",
      ok: true,
      version: null,
    });
  }
  if (live?.runFailure !== undefined) {
    messages.push({
      kind: "notice",
      at: lastAt,
      text: `这一轮没有答完：${live.runFailure.reason}${live.runFailure.detail ? ` · ${live.runFailure.detail}` : ""}`,
    });
  }

  const status: Lane["status"] =
    live?.runFailure !== undefined
      ? "failed"
      : live?.run !== undefined
        ? "working"
        : messages.length > 0
          ? "done"
          : "waiting";

  return { role, status, messages };
}

/** write_app 的回执里带版本号，用它把对话锚到某一版。 */
function versionOf(tool: string, summary: string): number | null {
  if (tool !== "write_app") return null;
  const match = /v(\d+)/.exec(summary);
  return match === null ? null : Number(match[1]);
}

/** 从正在流式输出的 write_app 参数里取出已写好的那部分 HTML。 */
export function projectDraft(view: RoleView | undefined): Draft | null {
  const partial = view?.live?.generation?.message;
  if (partial === undefined) return null;
  for (const part of partial.content) {
    if (part.type !== "toolCall" || part.name !== "write_app") continue;
    const html = typeof part.arguments.html === "string" ? part.arguments.html : "";
    if (html.length === 0) continue;
    return {
      bytes: new TextEncoder().encode(html).byteLength,
      tail: html.slice(-1600),
      lines: html.split("\n").length,
    };
  }
  return null;
}
