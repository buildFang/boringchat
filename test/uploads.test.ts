import assert from "node:assert/strict";
import { test } from "node:test";
import { parseUploads } from "../src/server/uploads";

const PNG = "iVBORw0KGgo=";

test("没有 images 时放行空数组", () => {
  assert.deepEqual(parseUploads(undefined), { ok: true, images: [] });
  assert.deepEqual(parseUploads(null), { ok: true, images: [] });
});

test("合法图片通过", () => {
  const result = parseUploads([{ mimeType: "image/png", data: PNG }]);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.images.length, 1);
});

test("超过三张被拒", () => {
  const four = Array.from({ length: 4 }, () => ({ mimeType: "image/png", data: PNG }));
  assert.equal(parseUploads(four).ok, false);
});

test("非法类型、非法 base64、过大都被拒", () => {
  assert.equal(parseUploads([{ mimeType: "application/pdf", data: PNG }]).ok, false);
  assert.equal(parseUploads([{ mimeType: "image/png", data: "not base64!!" }]).ok, false);
  assert.equal(parseUploads([{ mimeType: "image/png", data: "" }]).ok, false);
  assert.equal(parseUploads([{ mimeType: "image/png", data: "A".repeat(700_001) }]).ok, false);
  assert.equal(parseUploads("nope").ok, false);
});
