import { defineHandler } from "void";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { ensureOwner, ownerRow, problem } from "../../../../src/server/http";

/** 停掉打不开的项目的后台重试。只删调度作业，转录与产物一个字不动。 */
export const POST = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  if ((await ownerRow(id, owner)) === null) return problem(c, 403, "只能操作自己的项目。");
  try {
    return await AtomsProject.get(id).stopRetry();
  } catch (cause) {
    console.error("[atoms] 停重试失败", cause);
    return problem(c, 503, "这个项目的存储暂时访问不了。");
  }
});
