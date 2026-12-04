import { isStyleId, type StyleId } from "../shared/protocol";

export interface RecentEntry {
  id: string;
  title: string;
  style: StyleId | null;
  at: number;
}

const KEY = "atoms.recent";
const LIMIT = 12;

function isEntry(value: unknown): value is RecentEntry {
  if (value === null || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.at === "number" &&
    (item.style === null || (typeof item.style === "string" && isStyleId(item.style)))
  );
}

/** 跨 cookie 也能从首页找回开过的页面。画廊按归属过滤，这一栏按浏览记录。 */
export function readRecent(): RecentEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isEntry).slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function rememberVisit(entry: Omit<RecentEntry, "at">): void {
  try {
    const rest = readRecent().filter((item) => item.id !== entry.id);
    const next = [{ ...entry, at: Date.now() }, ...rest].slice(0, LIMIT);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 隐私模式下 localStorage 会抛异常，最近打开只是便利功能，丢掉不影响主流程。
  }
}

export function forgetVisit(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(readRecent().filter((item) => item.id !== id)));
  } catch {
    // 同上。
  }
}