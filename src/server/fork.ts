import { db, and, eq } from "void/db";
import { nanoid } from "nanoid";
import { projects } from "../../db/schema";
import { AtomsProject } from "../../durable-objects/atoms-project";
import { ensureSeed } from "./http";
import { findSeed, isSeedId } from "./seeds";

/**
 * 把别人的项目（含示例）复制成自己的副本。
 * `(seed_id, owner)` 唯一索引保证并发只 fork 一次，seed_id 列记的是来源 id。
 */
export async function forkProject(sourceId: string, owner: string): Promise<string | null> {
  const existing = await db
    .select()
    .from(projects)
    .where(and(eq(projects.seedId, sourceId), eq(projects.owner, owner)))
    .limit(1);
  if (existing[0] !== undefined) return existing[0].id;

  if (isSeedId(sourceId)) {
    if (findSeed(sourceId) === undefined) return null;
    await ensureSeed(sourceId);
  } else {
    const source = await db.select().from(projects).where(eq(projects.id, sourceId)).limit(1);
    if (source[0] === undefined) return null;
  }

  const snapshot = await AtomsProject.get(sourceId).snapshot(false);
  const html = await AtomsProject.get(sourceId).artifact(0);
  const id = `p-${nanoid(12)}`;
  const now = Date.now();

  await AtomsProject.get(id).init({
    prompt: snapshot.prompt,
    title: snapshot.title,
    style: snapshot.style,
    seed: false,
    html: html ?? undefined,
    brief: snapshot.brief ?? undefined,
    design: snapshot.design ?? undefined,
  });

  await db
    .insert(projects)
    .values({
      id,
      owner,
      title: snapshot.title,
      prompt: snapshot.prompt,
      style: snapshot.style,
      seed: 0,
      seedId: sourceId,
      version: html === null ? 0 : 1,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  const settled = await db
    .select()
    .from(projects)
    .where(and(eq(projects.seedId, sourceId), eq(projects.owner, owner)))
    .limit(1);
  return settled[0]?.id ?? id;
}