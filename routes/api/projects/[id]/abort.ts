import { defineHandler } from "void";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { ensureOwner, ownerRow, problem } from "../../../../src/server/http";

export const POST = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  if ((await ownerRow(id, owner)) === null) return problem(c, 403, "只能中止自己的项目。");
  await AtomsProject.get(id).abort();
  return { aborted: true };
});
