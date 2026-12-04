import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROLE_INSTRUCTIONS, STYLE_CATALOG } from "../src/shared/roles";

const doc = readFileSync(new URL("../docs/generation.md", import.meta.url), "utf8");

test("generation.md 逐字包含四个角色的提示词", () => {
  for (const [role, instruction] of Object.entries(ROLE_INSTRUCTIONS)) {
    // 视觉总监的值在运行时拼接 STYLE_CATALOG，对齐断言只覆盖静态部分。
    const rest = instruction.endsWith(STYLE_CATALOG)
      ? instruction.slice(0, instruction.length - STYLE_CATALOG.length)
      : instruction;
    assert.ok(
      doc.includes(rest.trimEnd()),
      `${role} 的提示词没有逐字出现在 docs/generation.md，两处漂移了：改文档再改代码。`,
    );
  }
});
