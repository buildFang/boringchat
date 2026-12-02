import { defineHandler } from "void";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { access, ensureOwner, ensureSeed, guard, problem } from "../../../../src/server/http";

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const found = await access(c, id, owner);
  if (found === null) return problem(c, 404, "项目不存在。");
  const owned = found.kind === "project" && found.owned;
  return guard(c, async () => {
    if (found.kind === "seed") await ensureSeed(id);
    return AtomsProject.get(id).snapshot(owned);
  });
});
