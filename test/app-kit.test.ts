import assert from "node:assert/strict";
import { test } from "node:test";
import { STYLE_IDS } from "../src/shared/protocol";
import { detectKind, KIND_BRIEFS, renderApp, type AppKind } from "../src/server/app-kit";
import { validateApp } from "../src/server/validate-app";
import { injectFonts } from "../src/server/fonts";
import { KIT_TOKENS } from "../src/server/app-kit";

const KINDS: AppKind[] = ["timer", "memory", "sequencer", "board"];

test("关键词决定应用种类", () => {
  assert.equal(detectKind("做个番茄钟"), "timer");
  assert.equal(detectKind("做个销售看板"), "board");
  assert.equal(detectKind("做个能出声的鼓机"), "sequencer");
  assert.equal(detectKind("做个单词记忆卡片"), "memory");
  assert.equal(detectKind("随便来点什么"), "timer");
});

test("每个种类的每条需求都可判定，条数在 4 到 8 之间", () => {
  for (const kind of KINDS) {
    const items = KIND_BRIEFS[kind];
    assert.ok(items.length >= 4 && items.length <= 8, kind);
    for (const item of items) assert.ok(item.length > 10, item);
  }
});

test("四种应用 × 六种风格全部通过产物校验", () => {
  for (const kind of KINDS) {
    for (const style of STYLE_IDS) {
      const html = renderApp(kind, style, "测试应用");
      const result = validateApp(html);
      assert.equal(result.ok, true, `${kind}/${style}: ${result.ok ? "" : result.error}`);
    }
  }
});

test("注入字体后仍在上限内，且 head 里出现 @font-face", () => {
  for (const kind of KINDS) {
    for (const style of STYLE_IDS) {
      const html = injectFonts(renderApp(kind, style, "测试应用"), KIT_TOKENS[style].fontKeys);
      assert.match(html, /<head><style data-atoms-fonts>@font-face/);
      assert.ok(new TextEncoder().encode(html).byteLength <= 262144, `${kind}/${style}`);
    }
  }
});

test("同一种应用换风格产出不同的 HTML", () => {
  const seen = new Set<string>();
  for (const style of STYLE_IDS) {
    const html = renderApp("timer", style, "计时单元");
    assert.equal(seen.has(html), false, style);
    seen.add(html);
  }
  assert.equal(seen.size, STYLE_IDS.length);
});

test("每个产物都声明了至少三个按钮，且带 reduced-motion 与 dvh", () => {
  for (const kind of KINDS) {
    const html = renderApp(kind, "editorial-serif", "测试应用");
    // 静态标签加上脚本里 createElement("button") 的建点，真实控件数在浏览器冒烟里再数一次。
    const declared =
      (html.match(/<button/g) ?? []).length + (html.match(/createElement\("button"\)/g) ?? []).length;
    assert.ok(declared >= 3, `${kind} 只声明了 ${declared} 个按钮`);
    assert.match(html, /prefers-reduced-motion/);
    assert.match(html, /100dvh/);
    assert.match(html, /focus-visible/);
  }
});

test("产物不引用任何外部地址", () => {
  for (const kind of KINDS) {
    for (const style of STYLE_IDS) {
      const html = renderApp(kind, style, "测试应用");
      assert.equal(/(?:src|href)\s*=\s*["']?(?:https?:)?\/\//i.test(html), false, `${kind}/${style}`);
    }
  }
});