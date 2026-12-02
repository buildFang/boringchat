import { defineHandler } from "void";
import { db, eq } from "void/db";
import { projects } from "../../../../db/schema";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { access, ensureOwner, problem } from "../../../../src/server/http";
import { forkProject } from "../../../../src/server/fork";
import { parseUploads } from "../../../../src/server/uploads";
import { isStyleId, type StyleId } from "../../../../src/shared/protocol";

export const POST = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const body: unknown = await c.req.json().catch(() => null);
  if (body === null || typeof body !== "object") return problem(c, 400, "请求体必须是 JSON 对象。");
  const text = "text" in body ? body.text : undefined;
  const style = "style" in body ? body.style : undefined;
  if (typeof text !== "string" || text.trim().length < 1 || text.length > 400) {
    return problem(c, 400, "text 必须是 1 到 400 个字符。");
  }

  const parsed = parseUploads("images" in body ? body.images : undefined);
  if (!parsed.ok) return problem(c, 400, parsed.error);

  const found = await access(c, id, owner);
  if (found === null) return problem(c, 404, "项目不存在。");

  let target = id;
  if (found.kind === "seed" || !found.owned) {
    const forked = await forkProject(id, owner);
    if (forked === null) return problem(c, 404, "来源项目不存在。");
    target = forked;
  }

  const chosen: StyleId | null = isStyleId(style) ? style : null;
  const result = await AtomsProject.get(target).submit(text.trim(), chosen, parsed.images);
  if (!result.accepted) {
    if (result.reason === "no_model") return problem(c, 503, "模型未配置。设置 ATOMS_MODEL_BASE_URL、ATOMS_MODEL_API_KEY 与 ATOMS_MODEL。");
    return problem(c, 409, "机组正在跑上一轮，等它结束再提交。");
  }
  await db.update(projects).set({ updatedAt: Date.now() }).where(eq(projects.id, target));
  return c.json({ accepted: true, id: target });
});
