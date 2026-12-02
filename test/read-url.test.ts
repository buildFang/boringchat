import assert from "node:assert/strict";
import { test } from "node:test";
import { htmlToText, parsePublicUrl } from "../src/server/read-url";

test("只放行公网 http(s)", () => {
  assert.notEqual(parsePublicUrl("https://example.com/a"), null);
  assert.notEqual(parsePublicUrl("http://example.com"), null);
  for (const bad of [
    "file:///etc/passwd",
    "ftp://example.com",
    "http://localhost:5173",
    "http://127.0.0.1/x",
    "http://10.0.0.5",
    "http://192.168.1.1",
    "http://172.16.0.1",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "http://user:pass@example.com",
    "not a url",
  ]) {
    assert.equal(parsePublicUrl(bad), null, bad);
  }
});

test("剥掉脚本样式标签，保留正文与换行", () => {
  const { title, text } = htmlToText(
    `<html><head><title>标题 &amp; 更多</title><style>p{color:red}</style></head>
     <body><script>evil()</script><h1>大标题</h1><p>第一段</p><p>第二段</p></body></html>`,
  );
  assert.equal(title, "标题 & 更多");
  assert.match(text, /大标题/);
  assert.match(text, /第一段\n第二段/);
  assert.equal(/evil|color:red/.test(text), false);
});

test("实体解码与空白折叠", () => {
  const { text } = htmlToText("<p>a&nbsp;&nbsp;b&#65;&lt;c&gt;</p>");
  assert.equal(text, "a bA<c>");
});
