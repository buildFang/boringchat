export const MIN_BYTES = 2048;
export const MAX_BYTES = 98_304;
export const MAX_INJECTED_BYTES = 262_144;

export type Validation =
  | { ok: true; bytes: number }
  | { ok: false; error: string };

const EXTERNAL =
  /(?:\bsrc|\bhref)\s*=\s*["']?\s*(?:https?:)?\/\/|@import\s+["']?\s*(?:https?:)?\/\/|url\(\s*["']?\s*(?:https?:)?\/\//gi;

const SCRIPTISH = /<script[\s>]|\son[a-z]+\s*=/i;

function byteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export function validateApp(html: string): Validation {
  const trimmed = html.trim();

  if (!/^<!doctype html>/i.test(trimmed)) {
    return { ok: false, error: "产物必须以 <!doctype html> 开头。" };
  }
  if (!/<\/html>$/i.test(trimmed)) {
    return {
      ok: false,
      error: "产物必须以 </html> 结尾，当前输出被截断了。请重写一个更短的版本。",
    };
  }

  const bytes = byteLength(trimmed);
  if (bytes < MIN_BYTES) {
    return { ok: false, error: `产物只有 ${bytes} 字节，少于 ${MIN_BYTES} 字节的下限。` };
  }
  if (bytes > MAX_BYTES) {
    return { ok: false, error: `产物 ${bytes} 字节，超过 ${MAX_BYTES} 字节的上限。请精简。` };
  }

  EXTERNAL.lastIndex = 0;
  const external = EXTERNAL.exec(trimmed);
  if (external !== null) {
    const start = Math.max(0, external.index - 20);
    const fragment = trimmed.slice(start, external.index + 60).replace(/\s+/g, " ");
    return {
      ok: false,
      error: `引用了外部地址「${fragment}」。产物必须自包含，删掉它。`,
    };
  }

  if (!SCRIPTISH.test(trimmed)) {
    return { ok: false, error: "产物没有任何脚本，无法交互。" };
  }

  return { ok: true, bytes };
}

export function validateInjected(bytes: number): Validation {
  if (bytes > MAX_INJECTED_BYTES) {
    return {
      ok: false,
      error: `注入字体后 ${bytes} 字节，超过 ${MAX_INJECTED_BYTES} 字节。请精简产物。`,
    };
  }
  return { ok: true, bytes };
}

export function formatKilobytes(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}