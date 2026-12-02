import assert from "node:assert/strict";
import { test } from "node:test";
import type { EntryRecord, LiveState } from "@earendil-works/pi-durable";
import { projectDraft, projectLane } from "../src/server/project-view";

/** 测试夹具：只填投影用得到的字段，其余由 Pi 在真实运行时补齐。 */
function fixture(entries: unknown[], live?: unknown) {
  return { entries: entries as EntryRecord[], live: live as LiveState | undefined };
}

function user(text: string, at: number) {
  return { kind: "pi.user", model: [{ role: "user", content: text, timestamp: at }] };
}

function assistant(parts: unknown[], at: number) {
  return { kind: "pi.assistant", model: [{ role: "assistant", content: parts, timestamp: at }] };
}

function toolResult(name: string, text: string, isError: boolean, at: number) {
  return {
    kind: "pi.tool-result",
    model: [{ role: "toolResult", toolName: name, content: [{ type: "text", text }], isError, timestamp: at }],
  };
}

test("没有会话时泳道待命且没有消息", () => {
  const lane = projectLane("producer", undefined);
  assert.equal(lane.status, "waiting");
  assert.deepEqual(lane.messages, []);
});

test("工具调用与它的结果合并成一条，结果覆盖占位摘要", () => {
  const lane = projectLane(
    "engineer",
    fixture([
      user("写代码", 1),
      assistant([{ type: "toolCall", id: "c1", name: "write_app", arguments: {} }], 2),
      toolResult("write_app", "已写入 index.html（12.4 KB，v3）。", false, 3),
    ]),
  );
  const tools = lane.messages.filter((message) => message.kind === "tool");
  assert.equal(tools.length, 1);
  assert.equal(tools[0].kind === "tool" && tools[0].summary, "已写入 index.html（12.4 KB，v3）。");
  assert.equal(tools[0].kind === "tool" && tools[0].ok, true);
});

test("失败的工具结果标成 ok=false", () => {
  const lane = projectLane(
    "engineer",
    fixture([
      assistant([{ type: "toolCall", id: "c1", name: "write_app", arguments: {} }], 1),
      toolResult("write_app", "产物必须以 </html> 结尾。", true, 2),
    ]),
  );
  const tool = lane.messages.find((message) => message.kind === "tool");
  assert.equal(tool?.kind === "tool" && tool.ok, false);
});

test("正在流式输出的回答带 streaming 标记，泳道状态是 working", () => {
  const lane = projectLane(
    "producer",
    fixture([user("做个番茄钟", 1)], {
      run: { taskId: 7, inputs: [], turns: 1 },
      generation: { attempt: 1, message: { role: "assistant", content: [{ type: "text", text: "先把" }], timestamp: 2 } },
    }),
  );
  assert.equal(lane.status, "working");
  const last = lane.messages.at(-1);
  assert.equal(last?.kind === "assistant" && last.streaming, true);
  assert.equal(last?.kind === "assistant" && last.text, "先把");
});

test("runFailure 投影成一条 notice，泳道状态是 failed", () => {
  const lane = projectLane("producer", fixture([user("做个番茄钟", 1)], { runFailure: { reason: "no_model", taskId: 3, inputs: [] } }));
  assert.equal(lane.status, "failed");
  const notice = lane.messages.find((message) => message.kind === "notice");
  assert.match(notice?.kind === "notice" ? notice.text : "", /no_model/);
});

test("跑完的会话状态是 done", () => {
  const lane = projectLane("critic", fixture([user("验收", 1), assistant([{ type: "text", text: "通过" }], 2)]));
  assert.equal(lane.status, "done");
});

test("过长的工具摘要被截断", () => {
  const lane = projectLane(
    "engineer",
    fixture([
      assistant([{ type: "toolCall", id: "c1", name: "read_app", arguments: {} }], 1),
      toolResult("read_app", "x".repeat(900), false, 2),
    ]),
  );
  const tool = lane.messages.find((message) => message.kind === "tool");
  const summary = tool?.kind === "tool" ? tool.summary : "";
  assert.ok(summary.length <= 241);
  assert.ok(summary.endsWith("…"));
});
test("正在写 write_app 时投影出实时代码流", () => {
  const html = "<!doctype html>\n<html>\n<body>hello";
  const lane = projectDraft(
    fixture([], {
      generation: {
        attempt: 1,
        message: {
          role: "assistant",
          timestamp: 9,
          content: [{ type: "toolCall", id: "c1", name: "write_app", arguments: { html } }],
        },
      },
    }),
  );
  assert.notEqual(lane, null);
  assert.equal(lane?.lines, 3);
  assert.equal(lane?.tail, html);
  assert.equal(lane?.bytes, new TextEncoder().encode(html).byteLength);
});

test("还没有 HTML 参数时不投影代码流", () => {
  assert.equal(projectDraft(undefined), null);
  assert.equal(
    projectDraft(
      fixture([], {
        generation: {
          attempt: 1,
          message: { role: "assistant", timestamp: 1, content: [{ type: "text", text: "想一想" }] },
        },
      }),
    ),
    null,
  );
  assert.equal(
    projectDraft(
      fixture([], {
        generation: {
          attempt: 1,
          message: {
            role: "assistant",
            timestamp: 1,
            content: [{ type: "toolCall", id: "c1", name: "write_app", arguments: {} }],
          },
        },
      }),
    ),
    null,
  );
});

test("超过 1600 字符只留尾部", () => {
  const html = "x".repeat(5000);
  const draft = projectDraft(
    fixture([], {
      generation: {
        attempt: 1,
        message: {
          role: "assistant",
          timestamp: 1,
          content: [{ type: "toolCall", id: "c1", name: "write_app", arguments: { html } }],
        },
      },
    }),
  );
  assert.equal(draft?.tail.length, 1600);
  assert.equal(draft?.bytes, 5000);
});
