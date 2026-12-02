import { defineHandler } from "void";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { access, ensureOwner, ensureSeed, problem } from "../../../../src/server/http";

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const found = await access(c, id, owner);
  if (found === null) return problem(c, 404, "项目不存在。");
  if (found.kind === "seed") await ensureSeed(id);
  return AtomsProject.get(id).snapshot(found.kind === "seed" ? false : found.owned);
});
