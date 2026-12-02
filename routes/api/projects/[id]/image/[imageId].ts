import { defineHandler } from "void";
import { AtomsProject } from "../../../../../durable-objects/atoms-project";
import { access, ensureOwner, problem } from "../../../../../src/server/http";

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const imageId = c.req.param("imageId") ?? "";
  if ((await access(c, id, owner)) === null) return problem(c, 404, "项目不存在。");

  const image = await AtomsProject.get(id).image(imageId);
  if (image === null) return problem(c, 404, "图片不存在。");

  const bytes = Uint8Array.from(atob(image.data), (character) => character.charCodeAt(0));
  return new Response(bytes, {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});