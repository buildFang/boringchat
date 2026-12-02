import { useEffect, useMemo, useRef, useState } from "react";
import { Composer } from "../components/composer";
import { PhaseIsland } from "../components/phase-island";
import { StylePicker } from "../components/style-picker";
import { ROLE_TITLES, type Lane, type StyleId } from "../shared/protocol";
import { STYLE_DIRECTIONS } from "../shared/styles";
import { abortRun, previewUrl, sendMessage } from "./api";
import { useSession } from "./use-session";
import { rememberVisit } from "./recent";
import { cn } from "@/lib/utils";

interface Props {
  projectId: string;
  navigate: (to: string) => void;
}

function LaneCard({ lane }: { lane: Lane }) {
  const tone =
    lane.status === "working"
      ? "text-brass"
      : lane.status === "failed"
        ? "text-alert"
        : lane.status === "done"
          ? "text-signal"
          : "text-muted";
  return (
    <article className="bezel">
      <div className="bezel-core p-4">
        <header className="flex items-center justify-between">
          <h3 className="text-[13.5px] tracking-tight text-ink">{ROLE_TITLES[lane.role]}</h3>
          <span className={cn("font-mono text-[9.5px] tracking-[0.18em] uppercase", tone)}>
            {lane.status === "working" ? "进行中" : lane.status === "done" ? "完成" : lane.status === "failed" ? "失败" : "待命"}
          </span>
        </header>
        <div className="mt-3 space-y-2.5">
          {lane.messages.length === 0 ? (
            <p className="text-[12px] text-muted/60">还没有动作。</p>
          ) : null}
          {lane.messages.map((message, index) => {
            const key = `${message.kind}-${message.at}-${index}`;
            if (message.kind === "tool") {
              return (
                <div key={key} className="rounded-xl border border-hairline bg-canvas/60 px-3 py-2">
                  <p className="font-mono text-[10px] tracking-[0.14em] uppercase">
                    <span className={message.ok ? "text-signal" : "text-alert"}>{message.name}</span>
                  </p>
                  <p className="mt-1 line-clamp-3 text-[11.5px] leading-relaxed text-muted">{message.summary}</p>
                </div>
              );
            }
            if (message.kind === "thinking") {
              return (
                <details key={key} className="rounded-xl border border-hairline bg-canvas/40 px-3 py-2">
                  <summary className="cursor-pointer font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
                    思考中 · {message.text.length} 字
                  </summary>
                  <p className="mt-2 max-h-40 overflow-y-auto text-[11.5px] leading-relaxed whitespace-pre-wrap text-muted">
                    {message.text.slice(-1200)}
                  </p>
                </details>
              );
            }
            if (message.kind === "notice") {
              return (
                <p key={key} className="rounded-xl border border-alert/35 bg-alert/8 px-3 py-2 text-[11.5px] text-alert">
                  {message.text}
                </p>
              );
            }
            if (message.kind === "user") {
              return (
                <p key={key} className="border-l-2 border-brass/50 pl-3 text-[12.5px] leading-relaxed text-muted">
                  {message.text}
                </p>
              );
            }
            return (
              <p key={key} className="text-[12.5px] leading-[1.7] whitespace-pre-wrap text-ink/90">
                {message.text}
                {message.streaming ? <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-brass align-middle" /> : null}
              </p>
            );
          })}
        </div>
      </div>
    </article>
  );
}

export function Workbench({ projectId, navigate }: Props) {
  const { snapshot, link, error, refresh } = useSession(projectId);
  const [version, setVersion] = useState(0);
  const [follow, setFollow] = useState(true);
  const [pane, setPane] = useState<"crew" | "preview">("preview");
  const [style, setStyle] = useState<StyleId | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [askStyle, setAskStyle] = useState(false);
  const lanesRef = useRef<HTMLElement | null>(null);
  /** 用户是否还贴在底部。贴底才自动跟随，往上翻就不抢滚动。 */
  const stickRef = useRef(true);
  const [awayFromEnd, setAwayFromEnd] = useState(false);

  const visitedTitle = snapshot?.title ?? null;
  const visitedStyle = snapshot?.style ?? null;
  useEffect(() => {
    if (visitedTitle === null) return;
    rememberVisit({ id: projectId, title: visitedTitle, style: visitedStyle });
  }, [projectId, visitedTitle, visitedStyle]);

  const latest = snapshot?.artifact?.version ?? 0;
  useEffect(() => {
    if (follow && latest > 0) setVersion(latest);
  }, [latest, follow]);

  useEffect(() => {
    stickRef.current = true;
    setAwayFromEnd(false);
  }, [projectId]);

  // 只在贴底时跟随。用 scrollTop 而不是 scrollIntoView，后者会连带滚动祖先容器。
  useEffect(() => {
    const element = lanesRef.current;
    if (element === null || !stickRef.current) return;
    element.scrollTop = element.scrollHeight;
  }, [snapshot?.lanes]);

  function onLanesScroll() {
    const element = lanesRef.current;
    if (element === null) return;
    const atEnd = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
    stickRef.current = atEnd;
    setAwayFromEnd(!atEnd);
  }

  function jumpToEnd() {
    const element = lanesRef.current;
    if (element === null) return;
    stickRef.current = true;
    element.scrollTop = element.scrollHeight;
    setAwayFromEnd(false);
  }

  const active = useMemo(() => {
    const phase = snapshot?.phase ?? "idle";
    return phase !== "idle" && phase !== "done" && phase !== "failed";
  }, [snapshot?.phase]);

  async function ask(text: string) {
    setSending(true);
    setNotice(null);
    try {
      const result = await sendMessage(projectId, text, style);
      if (result.id !== projectId) {
        navigate(`/w/${result.id}`);
        return;
      }
      setFollow(true);
      setStyle(null);
      setAskStyle(false);
      refresh();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSending(false);
    }
  }

  const title = snapshot?.title ?? "加载中";
  const direction = snapshot?.style != null ? STYLE_DIRECTIONS[snapshot.style] : null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-b border-hairline px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase transition-colors duration-500 hover:text-ink"
        >
          ← Atoms
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[22px] leading-tight tracking-[-0.02em]">{title}</h1>
          <p className="truncate font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
            {direction !== null ? `${direction.name} · ` : ""}
            {snapshot?.artifact != null ? `v${snapshot.artifact.version} · ${(snapshot.artifact.bytes / 1024).toFixed(1)} KB` : "尚无产物"}
            {snapshot?.seed ? " · 示例" : ""}
            {snapshot !== null && !snapshot.owned && !snapshot.seed ? " · 只读" : ""}
          </p>
        </div>
        <PhaseIsland phase={snapshot?.phase ?? "idle"} round={snapshot?.round ?? 0} />
        {active && snapshot?.owned ? (
          <button
            type="button"
            onClick={() => abortRun(projectId).then(refresh).catch(() => undefined)}
            className="rounded-full border border-alert/45 px-4 py-1.5 font-mono text-[10px] tracking-[0.16em] text-alert uppercase transition-all duration-500 ease-mass hover:bg-alert/12 active:scale-[0.97]"
          >
            中止
          </button>
        ) : null}
        <span className="font-mono text-[9.5px] tracking-[0.16em] text-muted uppercase">
          {link === "live" ? "已连接" : link === "retrying" ? "重连中" : "连接中"}
        </span>
      </header>

      <div className="flex shrink-0 gap-1 border-b border-hairline px-4 py-2 lg:hidden">
        {(["crew", "preview"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setPane(key)}
            aria-pressed={pane === key}
            className={cn(
              "rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors duration-500",
              pane === key ? "bg-ink text-canvas" : "text-muted",
            )}
          >
            {key === "crew" ? "机组" : "预览"}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[380px_1fr]">
        <aside
          ref={lanesRef}
          onScroll={onLanesScroll}
          className={cn(
            "min-h-0 space-y-3 overflow-y-auto border-hairline p-4 lg:block lg:border-r",
            pane === "crew" ? "block" : "hidden",
          )}
        >
          {snapshot?.brief != null ? (
            <div className="bezel">
              <div className="bezel-core p-4">
                <p className="eyebrow">需求清单</p>
                <ol className="mt-2.5 space-y-1.5">
                  {snapshot.brief.items.map((item, index) => (
                    <li key={item} className="flex gap-2.5 text-[12.5px] leading-relaxed text-ink/85">
                      <span className="font-mono text-[10px] text-brass">{String(index + 1).padStart(2, "0")}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : null}

          {(snapshot?.lanes ?? []).map((lane) => (
            <LaneCard key={lane.role} lane={lane} />
          ))}

          {snapshot?.design != null ? (
            <div className="bezel">
              <div className="bezel-core p-4">
                <p className="eyebrow">标志性细节</p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-ink/85">{snapshot.design.signature}</p>
              </div>
            </div>
          ) : null}

          {snapshot?.review != null ? (
            <div className="bezel">
              <div className="bezel-core p-4">
                <p className="eyebrow">评审结论 · {snapshot.review.verdict === "pass" ? "通过" : "返修"}</p>
                <ul className="mt-2 space-y-1.5">
                  {snapshot.review.notes.map((note) => (
                    <li key={note} className="text-[12.5px] leading-relaxed text-ink/85">
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {snapshot?.failure != null ? (
            <p className="rounded-2xl border border-alert/40 bg-alert/10 px-4 py-3 text-[12.5px] text-alert">{snapshot.failure}</p>
          ) : null}
          {error !== null ? (
            <p className="rounded-2xl border border-alert/40 bg-alert/10 px-4 py-3 text-[12.5px] text-alert">{error}</p>
          ) : null}
          {awayFromEnd ? (
            <div className="sticky bottom-0 flex justify-center pt-2 pb-1">
              <button
                type="button"
                onClick={jumpToEnd}
                className="rounded-full border border-brass/50 bg-canvas/90 px-4 py-1.5 font-mono text-[10px] tracking-[0.16em] text-brass uppercase backdrop-blur transition-all duration-500 ease-mass active:scale-[0.97]"
              >
                回到最新 ↓
              </button>
            </div>
          ) : null}
        </aside>

        <section className={cn("min-h-0 flex-col p-4 lg:flex", pane === "preview" ? "flex" : "hidden")}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="eyebrow">版本</span>
            {(snapshot?.artifact?.versions ?? []).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setVersion(item);
                  setFollow(item === latest);
                }}
                aria-pressed={version === item}
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.14em] transition-all duration-500 ease-mass",
                  version === item ? "border-brass/60 bg-brass/15 text-brass" : "border-hairline text-muted hover:text-ink",
                )}
              >
                v{item}
              </button>
            ))}
            {snapshot?.artifact != null ? (
              <a
                href={previewUrl(projectId, version)}
                target="_blank"
                rel="noreferrer"
                className="ml-auto font-mono text-[10px] tracking-[0.16em] text-muted uppercase transition-colors duration-500 hover:text-ink"
              >
                新标签页打开 ↗
              </a>
            ) : null}
          </div>

          <div className="bezel min-h-0 flex-1">
            <div className="bezel-core flex h-full min-h-0 flex-col overflow-hidden">
              <div className="flex h-9 shrink-0 items-center gap-2 border-b border-hairline px-4">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
                </span>
                <span className="truncate font-mono text-[10px] text-muted">
                  /api/preview/{projectId}
                  {version > 0 ? `?v=${version}` : ""}
                </span>
              </div>
              {snapshot?.artifact != null && version > 0 ? (
                <iframe
                  key={`${projectId}-${version}`}
                  src={previewUrl(projectId, version)}
                  title={`${title} 预览`}
                  sandbox="allow-scripts allow-forms allow-pointer-lock"
                  className="min-h-0 w-full flex-1 border-0 bg-white"
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                  <p className="font-display text-[26px] tracking-[-0.02em] text-ink/80">
                    {active ? "机组正在写这一版" : "还没有产物"}
                  </p>
                  <p className="max-w-[42ch] text-[13px] leading-relaxed text-muted">
                    {active
                      ? "左边能看到每个角色在做什么。产物写好后这里会自动刷新。"
                      : snapshot?.modelReady === false
                        ? "模型未配置。回到首页看配置指引，或先打开画廊里的示例作品。"
                        : "在下面输入一句话，机组就开始干活。"}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <footer className="shrink-0 border-t border-hairline px-4 py-3 sm:px-6">
        {notice !== null ? <p className="mb-2 text-[12.5px] text-alert">{notice}</p> : null}
        {snapshot !== null && !snapshot.owned ? (
          <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-brass uppercase">
            只读 · 追问会 fork 出你自己的副本，原项目不动
          </p>
        ) : null}
        {askStyle ? (
          <div className="mb-2.5">
            <StylePicker value={style} onChange={setStyle} compact />
          </div>
        ) : null}
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <Composer
              placeholder={
                snapshot !== null && !snapshot.owned
                  ? "这是别人的项目，只读。追问一句会生成你自己的副本"
                  : "追一句，例如「改成深色，加一个休息倒计时」"
              }
              submitLabel="继续"
              busy={active || sending}
              onSubmit={ask}
            />
          </div>
          <button
            type="button"
            onClick={() => setAskStyle((value) => !value)}
            aria-pressed={askStyle}
            className={cn(
              "mb-1 shrink-0 rounded-full border px-4 py-2.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-all duration-500 ease-mass active:scale-[0.97]",
              askStyle ? "border-brass/60 text-brass" : "border-hairline text-muted hover:text-ink",
            )}
          >
            换风格
          </button>
        </div>
      </footer>
    </div>
  );
}