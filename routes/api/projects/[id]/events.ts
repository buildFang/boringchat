import { defineHandler } from "void";
import { eventStream } from "void/sse";
import { AtomsProject } from "../../../../durable-objects/atoms-project";
import { access, ensureOwner, ensureSeed, problem } from "../../../../src/server/http";

const TICK_MS = 250;
const IDLE_LIMIT_MS = 30_000;
// 硬上限：无论多活跃，一条流最多活 10 分钟。客户端的 EventSource 会自动重连，
// 所以这只是定期回收，不影响体验。不加这个上限，本地 workerd 的连接会被
// 反复导航的页面一点点占满，浏览器侧 6 条并发的额度先耗尽，页面就再也打不开。
const STREAM_MAX_MS = 10 * 60_000;

export const GET = defineHandler(async (c) => {
  const owner = ensureOwner(c);
  const id = c.req.param("id") ?? "";
  const found = await access(c, id, owner);
  if (found === null) return problem(c, 404, "项目不存在。");
  if (found.kind === "seed") await ensureSeed(id);
  const owned = found.kind === "project" && found.owned;

  const stub = AtomsProject.get(id);
  const signal = c.req.raw.signal;

  return eventStream(
    async (stream) => {
      let last = "";
      let idleSince = Date.now();
      const deadline = Date.now() + STREAM_MAX_MS;
      while (!signal.aborted && Date.now() < deadline) {
        const snapshot = await stub.snapshot(owned);
        const encoded = JSON.stringify(snapshot);
        if (encoded !== last) {
          last = encoded;
          await stream.send({ event: "snapshot", data: snapshot });
        }
        const active = snapshot.phase !== "idle" && snapshot.phase !== "done" && snapshot.phase !== "failed";
        if (active) idleSince = Date.now();
        if (!active && Date.now() - idleSince > IDLE_LIMIT_MS) {
          await stream.send({ event: "idle", data: {} });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, TICK_MS));
      }
    },
    { signal },
  );
});
