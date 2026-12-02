import { defineHandler } from "void";
import { db, eq } from "void/db";
import { projects } from "../../../db/schema";
import { AtomsProject } from "../../../durable-objects/atoms-project";
import { ensureOwner, ownerRow, problem } from "../../../src/server/http";
import { isSeedId } from "../../../src/server/seeds";

export const DELETE = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  if (isSeedId(id)) return problem(c, 403, "示例不能删除。");
  if ((await ownerRow(id, owner)) === null) return problem(c, 403, "只能删除自己的项目。");
  await AtomsProject.get(id).wipe();
  await db.delete(projects).where(eq(projects.id, id));
  return { deleted: true };
});
