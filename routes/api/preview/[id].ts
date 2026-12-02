import { defineHandler } from "void";
import { AtomsProject } from "../../../durable-objects/atoms-project";
import { access, ensureOwner, ensureSeed, guard, problem } from "../../../src/server/http";
import { PREVIEW_CSP } from "../../../src/server/fonts";

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const found = await access(c, id, owner);
  if (found === null) return problem(c, 404, "项目不存在。");

  const raw = c.req.query("v");
  const version = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : 0;

  return guard(c, async () => {
    if (found.kind === "seed") await ensureSeed(id);
    const html = await AtomsProject.get(id).artifact(version);
    if (html === null) return problem(c, 404, "产物尚未生成。");
    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": PREVIEW_CSP,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  });
});
