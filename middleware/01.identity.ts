import { defineMiddleware } from "void";
import { ensureOwner, ownerCookie } from "../src/server/http";

/** 每个请求都先把身份定下来，响应再补上 cookie，页面与 API 拿到同一个 owner。 */
export default defineMiddleware(async (c, next) => {
  ensureOwner(c);
  await next();
  const cookie = ownerCookie(c);
  if (cookie !== null) c.header("Set-Cookie", cookie, { append: true });
});
