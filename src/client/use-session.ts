import { useCallback, useEffect, useRef, useState } from "react";
import type { Snapshot } from "../shared/protocol";
import { getState } from "./api";

export type Link = "connecting" | "live" | "retrying";

export interface Session {
  snapshot: Snapshot | null;
  link: Link;
  error: string | null;
  refresh: () => void;
}

/** 一条 SSE 连接，服务端推全量快照。断线由 EventSource 自己重连，重连后第一帧就是全量。 */
export function useSession(projectId: string): Session {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [link, setLink] = useState<Link>("connecting");
  const [error, setError] = useState<string | null>(null);
  const source = useRef<EventSource | null>(null);

  const refresh = useCallback(() => {
    getState(projectId)
      .then(setSnapshot)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)));
  }, [projectId]);

  useEffect(() => {
    let closed = false;
    setSnapshot(null);
    setLink("connecting");
    setError(null);

    getState(projectId)
      .then((value) => {
        if (!closed) setSnapshot(value);
      })
      .catch((cause: unknown) => {
        if (!closed) setError(cause instanceof Error ? cause.message : String(cause));
      });

    const stream = new EventSource(`/api/projects/${projectId}/events`, { withCredentials: true });
    source.current = stream;
    stream.addEventListener("open", () => setLink("live"));
    stream.addEventListener("snapshot", (event) => {
      setLink("live");
      try {
        setSnapshot(JSON.parse((event as MessageEvent<string>).data) as Snapshot);
      } catch {
        setError("快照解析失败。");
      }
    });
    stream.addEventListener("error", () => setLink("retrying"));

    return () => {
      closed = true;
      stream.close();
      source.current = null;
    };
  }, [projectId]);

  return { snapshot, link, error, refresh };
}