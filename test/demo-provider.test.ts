import assert from "node:assert/strict";
import { test } from "node:test";
import type { Message } from "@earendil-works/pi-ai";
import { demoResponse } from "../src/server/demo-provider";

function system(role: string, context: string): Message {
  return { role: "system", content: role, sections: { atoms_context: context }, timestamp: 1 } as Message;
}

function user(text: string): Message {
  return { role: "user", content: text, timestamp: 2 } as Message;
}

function toolDone(name: string): Message {
  return { role: "toolResult", toolCallId: "c", toolName: name, content: [], isError: false, timestamp: 3 } as Message;
}

function toolName(message: ReturnType<typeof demoResponse>): string | null {
  for (const part of message.content) if (part.type === "toolCall") return part.name;
  return null;
}

test("制作人第一次调用 write_brief，之后只回话", () => {
  const base = [system("你是制作人。", "用户最初的一句话：做个番茄钟"), user("做个番茄钟")];
  const first = demoResponse(base);
  assert.equal(toolName(first), "write_brief");
  assert.equal(first.stopReason, "toolUse");
  assert.equal(toolName(demoResponse([...base, toolDone("write_brief")])), null);
});

test("视觉总监尊重用户指定的风格", () => {
  const messages = [
    system("你是视觉总监。", "用户最初的一句话：做个番茄钟\n用户指定了风格方向：terminal-crt，必须用它。"),
    user("定风格"),
  ];
  const message = demoResponse(messages);
  const call = message.content.find((part) => part.type === "toolCall");
  assert.equal(call?.type === "toolCall" && call.arguments.style, "terminal-crt");
});

test("后发的 section 覆盖先发的，追问换风格生效", () => {
  const messages: Message[] = [
    system("你是视觉总监。", "用户指定了风格方向：terminal-crt，必须用它。"),
    user("定风格"),
    toolDone("write_design"),
    system("", "用户指定了风格方向：soft-tactile，必须用它。"),
    user("定风格"),
  ];
  const call = demoResponse(messages).content.find((part) => part.type === "toolCall");
  assert.equal(call?.type === "toolCall" && call.arguments.style, "soft-tactile");
});

test("工程师按最初那句话选应用种类，不被指令里的词带偏", () => {
  const messages = [
    system("你是前端工程师。", "用户最初的一句话：做个番茄钟\n需求清单「计时单元」：\n1. x\n\n风格方向：swiss-industrial"),
    user("按需求清单与 design tokens 写出完整的单文件 HTML，调用 write_app 提交。"),
  ];
  const call = demoResponse(messages).content.find((part) => part.type === "toolCall");
  const html = call?.type === "toolCall" ? String(call.arguments.html) : "";
  assert.match(html, /计时单元/);
  assert.match(html, /id="clock"/);
});

test("追问是新一轮，工程师要重新调用 write_app", () => {
  const messages = [
    system("你是前端工程师。", "用户最初的一句话：做个番茄钟\n风格方向：swiss-industrial"),
    user("写代码"),
    toolDone("write_app"),
    user("按评审意见修改，调用 write_app 提交完整的新版本。"),
  ];
  assert.equal(toolName(demoResponse(messages)), "write_app");
});

test("评审员给出 pass 与一条证据", () => {
  const messages = [system("你是评审员。", "用户最初的一句话：做个番茄钟"), user("验收")];
  const call = demoResponse(messages).content.find((part) => part.type === "toolCall");
  assert.equal(call?.type === "toolCall" && call.name, "write_review");
  assert.equal(call?.type === "toolCall" && call.arguments.verdict, "pass");
});
