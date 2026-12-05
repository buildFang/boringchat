const MAX_BYTES = 900_000;
const MAX_CHARS = 20_000;
const TIMEOUT_MS = 12_000;

export type UrlRead =
  | { ok: true; url: string; title: string; text: string; truncated: boolean }
  | { ok: false; error: string };

const PRIVATE_HOST =
  /^(localhost|.*\.local|.*\.internal|metadata\.google\.internal|169\.254\.\d+\.\d+|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0)$/i;

/** 只允许公网 http(s)。Worker 能出网，但不该被用来打内网。 */
export function parsePublicUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (PRIVATE_HOST.test(url.hostname)) return null;
  if (url.username !== "" || url.password !== "") return null;
  return url;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));
}

export function htmlToText(html: string): { title: string; text: string } {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ?? "";
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(h[1-6]|p|div|li|br|tr|section|article)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const text = decodeEntities(body)
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
  return { title: decodeEntities(title), text };
}

/** 抓一个公开网页并转成纯文本。给模型读参考链接用，不做渲染。 */
export async function readUrl(raw: string): Promise<UrlRead> {
  const url = parsePublicUrl(raw);
  if (url === null) {
    return { ok: false, error: "只接受公网 http(s) 链接，内网与本地地址一律拒绝。" };
  }
  try {
    const response = await fetch(url.toString(), {
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "User-Agent": "boringchat-Reader/1.0",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5",
      },
    });
    if (!response.ok) return { ok: false, error: `抓取失败：HTTP ${response.status}` };
    const type = response.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml|text\/plain/i.test(type)) {
      return { ok: false, error: `不是网页内容（${type || "未知类型"}），读不了。` };
    }
    const buffer = await response.arrayBuffer();
    const html = new TextDecoder("utf-8").decode(buffer.slice(0, MAX_BYTES));
    const { title, text } = type.includes("text/plain")
      ? { title: "", text: html }
      : htmlToText(html);
    const truncated = text.length > MAX_CHARS;
    return {
      ok: true,
      url: url.toString(),
      title,
      text: truncated ? text.slice(0, MAX_CHARS) : text,
      truncated,
    };
  } catch (cause) {
    return { ok: false, error: `抓取失败：${cause instanceof Error ? cause.message : String(cause)}` };
  }
}