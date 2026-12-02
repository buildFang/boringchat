import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

const SOURCES = [
  ["display-heavy", "@fontsource/archivo-black", "archivo-black-latin-400-normal.woff2"],
  ["editorial-serif", "@fontsource/instrument-serif", "instrument-serif-latin-400-normal.woff2"],
  ["grotesk", "@fontsource-variable/space-grotesk", "space-grotesk-latin-wght-normal.woff2"],
  ["body-sans", "@fontsource-variable/dm-sans", "dm-sans-latin-wght-normal.woff2"],
  ["mono", "@fontsource-variable/jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2"],
];

const entries = SOURCES.map(([key, pkg, file]) => {
  const root = dirname(require.resolve(`${pkg}/package.json`));
  const bytes = readFileSync(join(root, "files", file));
  return `  ${JSON.stringify(key)}: ${JSON.stringify(`data:font/woff2;base64,${bytes.toString("base64")}`)},`;
});

const output = `// 由 scripts/build-fonts.mjs 生成，不要手改。运行 pnpm fonts 重新生成。
import type { FontKey } from "../shared/protocol";

export const FONT_DATA: Record<FontKey, string> = {
${entries.join("\n")}
};
`;

writeFileSync(new URL("../src/server/font-data.ts", import.meta.url), output);
console.log(`font-data.ts 已生成，${SOURCES.length} 个字体。`);