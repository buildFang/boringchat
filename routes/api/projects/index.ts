import { defineHandler } from "void";
import { db, desc, eq } from "void/db";
import { nanoid } from "nanoid";
import { projects } from "../../../db/schema";
import { AtomsProject } from "../../../durable-objects/atoms-project";
import { ensureOwner, problem } from "../../../src/server/http";
import { SEEDS } from "../../../src/server/seeds";
import { parseUploads } from "../../../src/server/uploads";
import { isStyleId, type ProjectCard, type StyleId } from "../../../src/shared/protocol";

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.owner, owner))
    .orderBy(desc(projects.updatedAt))
    .limit(60);

  const mine: ProjectCard[] = [];
  for (const row of rows) {
    // 单个项目对象打不开时退回 D1 里的索引信息，别拖垮整个画廊。
    const card = await AtomsProject.get(row.id)
      .card()
      .catch(() => ({ title: row.title, version: row.version, updatedAt: row.updatedAt, style: null }));
    mine.push({
      id: row.id,
      title: card.title || row.title,
      prompt: row.prompt,
      style: card.style,
      seed: false,
      version: card.version,
      updatedAt: card.updatedAt || row.updatedAt,
    });
  }

  const seeds: ProjectCard[] = SEEDS.map((item) => ({
    id: item.id,
    title: item.title,
    prompt: item.prompt,
    style: item.style,
    seed: true,
    version: 1,
    updatedAt: 0,
  }));

  return { projects: [...mine, ...seeds] };
});

export const POST = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const body: unknown = await c.req.json().catch(() => null);
  if (body === null || typeof body !== "object") return problem(c, 400, "请求体必须是 JSON 对象。");
  const prompt = "prompt" in body ? body.prompt : undefined;
  const style = "style" in body ? body.style : undefined;
  if (typeof prompt !== "string" || prompt.trim().length < 2 || prompt.length > 400) {
    return problem(c, 400, "prompt 必须是 2 到 400 个字符。");
  }
  if (style !== undefined && style !== null && !isStyleId(style)) {
    return problem(c, 400, "style 不是合法的风格方向 id。");
  }

  const parsed = parseUploads("images" in body ? body.images : undefined);
  if (!parsed.ok) return problem(c, 400, parsed.error);

  const id = `p-${nanoid(12)}`;
  const now = Date.now();
  const chosen: StyleId | null = isStyleId(style) ? style : null;

  await AtomsProject.get(id).init({ prompt: prompt.trim(), title: "未命名", style: chosen, seed: false });
  await db.insert(projects).values({
    id,
    owner,
    title: "未命名",
    prompt: prompt.trim(),
    style: chosen,
    seed: 0,
    seedId: null,
    version: 0,
    createdAt: now,
    updatedAt: now,
  });

  const result = await AtomsProject.get(id).submit(prompt.trim(), chosen, parsed.images);
  return c.json({ id, started: result.accepted, reason: result.reason ?? null });
});