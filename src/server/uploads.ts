import type { UploadInput } from "../shared/protocol";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_BASE64 = 700_000;
const MAX_IMAGES = 3;

export type UploadParse =
  | { ok: true; images: UploadInput[] }
  | { ok: false; error: string };

/** 边界校验：类型、数量、体积。客户端已压过，这里只兜底。 */
export function parseUploads(value: unknown): UploadParse {
  if (value === undefined || value === null) return { ok: true, images: [] };
  if (!Array.isArray(value)) return { ok: false, error: "images 必须是数组。" };
  if (value.length > MAX_IMAGES) return { ok: false, error: `一次最多带 ${MAX_IMAGES} 张图。` };

  const images: UploadInput[] = [];
  for (const item of value) {
    if (item === null || typeof item !== "object") return { ok: false, error: "图片项格式不对。" };
    const { mimeType, data } = item as { mimeType?: unknown; data?: unknown };
    if (typeof mimeType !== "string" || !ALLOWED.has(mimeType)) {
      return { ok: false, error: "只接受 PNG、JPEG、WebP、GIF。" };
    }
    if (typeof data !== "string" || data.length === 0) return { ok: false, error: "图片数据为空。" };
    if (data.length > MAX_BASE64) return { ok: false, error: "单张图片过大，请压到 500 KB 以内。" };
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return { ok: false, error: "图片数据不是合法的 base64。" };
    images.push({ mimeType, data });
  }
  return { ok: true, images };
}