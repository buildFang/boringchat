// 生成品牌视觉稿。调用 BigModel 的 CogView，密钥只从 .env 读，不进命令行、不进日志。
//
// 用法：
//   node scripts/brand-image.mjs <输出文件名> <提示词> [模型] [尺寸]
//
// 例：
//   node scripts/brand-image.mjs brand-board.txt "a premium brand kit board..." cogview-4 1440x1080
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const [, , nameArg, promptArg, modelArg, sizeArg] = process.argv;
if (nameArg === undefined || promptArg === undefined) {
  console.error("用法：node scripts/brand-image.mjs <输出文件名> <提示词> [模型] [尺寸]");
  process.exit(1);
}

const prompt = promptArg.endsWith(".txt") ? readFileSync(promptArg, "utf8") : promptArg;
const model = modelArg ?? "cogview-4";
const size = sizeArg ?? "1440x1080";

function envKey() {
  const text = readFileSync(new URL("../.env", import.meta.url), "utf8");
  for (const line of text.split("\n")) {
    const match = /^ATOMS_MODEL_API_KEY=(.*)$/.exec(line.trim());
    if (match !== null) return match[1].trim().replace(/^["']|["']$/g, "");
  }
  throw new Error("没有找到 ATOMS_MODEL_API_KEY");
}

const response = await fetch("https://open.bigmodel.cn/api/paas/v4/images/generations", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${envKey()}`,
  },
  body: JSON.stringify({ model, prompt, size }),
});

const payload = await response.json();
if (!response.ok || payload.error !== undefined) {
  console.error("生成失败：", JSON.stringify(payload.error ?? payload));
  process.exit(1);
}

const url = payload.data?.[0]?.url;
if (typeof url !== "string") {
  console.error("返回里没有图片地址：", JSON.stringify(payload));
  process.exit(1);
}

const image = await fetch(url);
const bytes = Buffer.from(await image.arrayBuffer());
const target = new URL(`../brand/${nameArg}`, import.meta.url);
writeFileSync(target, bytes);
console.log(`已写入 ${basename(target.pathname)}，${(bytes.length / 1024).toFixed(0)} KB，模型 ${model}，尺寸 ${size}`);
