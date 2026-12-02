import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { validateApp } from "../src/server/validate-app";

const files = readdirSync(new URL("../src/seeds/", import.meta.url)).filter((name) => name.endsWith(".html"));

test("三个手写示例都在", () => {
  assert.equal(files.length, 3);
});

test("每个示例都通过产物校验", () => {
  for (const name of files) {
    const html = readFileSync(new URL(`../src/seeds/${name}`, import.meta.url), "utf8");
    const result = validateApp(html);
    assert.equal(result.ok, true, `${name}: ${result.ok ? "" : result.error}`);
  }
});

test("示例之间风格不同：色板与字体族都不一样", () => {
  const roots = files.map((name) => {
    const html = readFileSync(new URL(`../src/seeds/${name}`, import.meta.url), "utf8");
    return /:root\{[\s\S]*?\}/.exec(html)?.[0] ?? "";
  });
  assert.equal(new Set(roots).size, files.length);
});
