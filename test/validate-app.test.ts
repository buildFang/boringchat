import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_BYTES, MIN_BYTES, validateApp, validateInjected, MAX_INJECTED_BYTES } from "../src/server/validate-app";

function page(body: string): string {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>t</title></head><body>${body}<script>document.body.dataset.ready="1";</script></body></html>`;
}

function filler(bytes: number): string {
  return `<p>${"字".repeat(Math.ceil(bytes / 3))}</p>`;
}

test("合格产物通过校验并报出字节数", () => {
  const html = page(`<button id="go">开始</button>${filler(MIN_BYTES)}`);
  const result = validateApp(html);
  assert.equal(result.ok, true);
  if (result.ok) assert.ok(result.bytes >= MIN_BYTES);
});

test("被截断的产物报错并提示重写更短的版本", () => {
  const html = page(filler(MIN_BYTES)).replace("</html>", "");
  const result = validateApp(html);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /截断/);
});

test("缺少 doctype 的产物被拒", () => {
  const result = validateApp(`<html><body>${filler(MIN_BYTES)}<script>x()</script></body></html>`);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /doctype/i);
});

test("过小的产物被拒", () => {
  const result = validateApp(page("<button>go</button>"));
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, new RegExp(String(MIN_BYTES)));
});

test("过大的产物被拒", () => {
  const result = validateApp(page(filler(MAX_BYTES + 1000)));
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, new RegExp(String(MAX_BYTES)));
});

test("外链脚本被拒", () => {
  const html = page(`<script src="https://cdn.example.com/x.js"></script>${filler(MIN_BYTES)}`);
  const result = validateApp(html);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /外部地址/);
});

test("协议相对的外链样式被拒", () => {
  const html = page(`<link rel="stylesheet" href="//cdn.example.com/x.css">${filler(MIN_BYTES)}`);
  const result = validateApp(html);
  assert.equal(result.ok, false);
});

test("CSS 里的远程字体被拒", () => {
  const html = page(`<style>@font-face{src:url(https://fonts.example.com/f.woff2)}</style>${filler(MIN_BYTES)}`);
  const result = validateApp(html);
  assert.equal(result.ok, false);
});

test("锚点与 data URI 不算外链", () => {
  const html = page(
    `<a href="#top">顶部</a><img src="data:image/svg+xml,%3Csvg/%3E" alt="">${filler(MIN_BYTES)}`,
  );
  assert.equal(validateApp(html).ok, true);
});

test("没有脚本的产物被拒", () => {
  const html = `<!doctype html><html><body>${filler(MIN_BYTES)}</body></html>`;
  const result = validateApp(html);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /无法交互/);
});

test("内联事件属性算脚本", () => {
  const html = `<!doctype html><html><body><button onclick="x()">go</button>${filler(MIN_BYTES)}</body></html>`;
  assert.equal(validateApp(html).ok, true);
});

test("注入字体后超过上限被拒", () => {
  assert.equal(validateInjected(MAX_INJECTED_BYTES).ok, true);
  assert.equal(validateInjected(MAX_INJECTED_BYTES + 1).ok, false);
});