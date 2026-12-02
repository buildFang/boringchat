import { defineHandler } from "void";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { access, ensureOwner, ensureSeed, guard, problem } from "../../../../src/server/http";

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const found = await access(c, id, owner);
  if (found === null) return problem(c, 404, "项目不存在。");
  const raw = c.req.query("v");
  const version = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : 0;
  return guard(c, async () => {
    if (found.kind === "seed") await ensureSeed(id);
    const result = await AtomsProject.get(id).plan(version);
    if (result === null) return problem(c, 404, "这一版不存在。");
    return result;
  });
});
