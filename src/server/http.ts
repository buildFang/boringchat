import type { Context } from "hono";
import { db, and, eq } from "void/db";
import { projects } from "../../db/schema";
import { AtomsProject } from "../../durable-objects/atoms-project";
import { findSeed, isSeedId } from "./seeds";

const COOKIE = "atoms_id";

/** 同一次请求里中间件与路由拿到同一个 owner，不各铸一个。 */
const owners = new WeakMap<Request, string>();

export function ensureOwner(c: Context): string {
  const cached = owners.get(c.req.raw);
  if (cached !== undefined) return cached;
  const id = readCookie(c) ?? mintOwner();
  owners.set(c.req.raw, id);
  return id;
}

function readCookie(c: Context): string | null {
  const header = c.req.header("cookie") ?? "";
  const match = /(?:^|;\s*)atoms_id=([A-Za-z0-9_-]{16,64})/.exec(header);
  return match === null ? null : match[1];
}

/** 请求没带 cookie 时才下发。中间件在 next() 之后写，写在 next() 之前会被响应覆盖掉。 */
export function ownerCookie(c: Context): string | null {
  if (readCookie(c) !== null) return null;
  return `${COOKIE}=${ensureOwner(c)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`;
}

function mintOwner(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function problem(c: Context, status: 400 | 403 | 404 | 409 | 503, detail: string): Response {
  const titles: Record<number, string> = {
    400: "Bad Request",
    403: "Forbidden",
    404: "Not Found",
    409: "Conflict",
    503: "Service Unavailable",
  };
  return c.json({ type: "about:blank", title: titles[status], status, detail }, status);
}

export type ProjectRow = typeof projects.$inferSelect;

export type Access =
  | { kind: "seed" }
  | { kind: "project"; row: ProjectRow; owned: boolean };

/** 读只需要项目存在；写与销毁再看 owned。 */
export async function access(c: Context, id: string, owner: string): Promise<Access | null> {
  if (isSeedId(id)) return findSeed(id) !== undefined ? { kind: "seed" } : null;
  const rows = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  const row = rows[0];
  if (row === undefined) return null;
  return { kind: "project", row, owned: row.owner === owner };
}

export async function ownerRow(id: string, owner: string): Promise<ProjectRow | null> {
  const rows = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), eq(projects.owner, owner)))
    .limit(1);
  return rows[0] ?? null;
}

export async function ensureSeed(id: string): Promise<boolean> {
  const found = findSeed(id);
  if (found === undefined) return false;
  await AtomsProject.get(id).init({
    prompt: found.prompt,
    title: found.title,
    style: found.style,
    seed: true,
    html: found.html,
  });
  return true;
}

/**
 * 项目对象打不开时不要把 500 抛给界面。
 * 存储损坏的对象每次访问都会崩，路由这里兜住，给一条能读的说明。
 */
export async function guard<T>(c: Context, run: () => Promise<T>): Promise<T | Response> {
  try {
    return await run();
  } catch (cause) {
    console.error("[atoms] 项目对象访问失败", cause);
    return problem(c, 503, "这个项目暂时打不开，运行状态读取失败。可以重新生成一版。");
  }
}
