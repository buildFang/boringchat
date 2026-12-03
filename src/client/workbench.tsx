import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useStickToBottomContext } from "use-stick-to-bottom";
import { Composer } from "../components/composer";
import { CrewRail } from "../components/crew-rail";
import { BuildSheet } from "../components/build-sheet";
import { ChatThread } from "../components/chat-thread";
import { StyleMenu } from "../components/style-menu";
import { ThemeToggle } from "../components/theme-toggle";
import { SplitHandle, useSplitRatio } from "../components/split";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "../components/ai-elements/conversation";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Draft, Plan, StyleId, UploadInput } from "../shared/protocol";
import { abortRun, getPlan, previewUrl, sendMessage } from "./api";
import type { Theme } from "../theme";
import { useSession } from "./use-session";
import { rememberVisit } from "./recent";
import { cn } from "@/lib/utils";

interface Props {
  projectId: string;
  navigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

/**
 * 发送后把新消息吸到可视区顶部。
 * 走库自己的 scrollToBottom：配合 Conversation 的 targetScrollTop 覆盖，
 * 它会把「底部」解释成这条消息的顶部，之后回答在下面长出来时视图不动。
 */
function PinToLastUser({
  userCount,
  pending,
  pinned,
}: {
  userCount: number;
  pending: RefObject<boolean>;
  pinned: RefObject<boolean>;
}) {
  const { scrollToBottom } = useStickToBottomContext();
  const seen = useRef(0);
  useEffect(() => {
    if (userCount > seen.current && pending.current) {
      pending.current = false;
      pinned.current = true;
      requestAnimationFrame(() => scrollToBottom());
    }
    seen.current = userCount;
  }, [userCount, pending, pinned, scrollToBottom]);
  return null;
}

export function Workbench({ projectId, navigate, theme, onToggleTheme }: Props) {
  const { snapshot, link, error, refresh } = useSession(projectId);
  const [version, setVersion] = useState(0);
  const [follow, setFollow] = useState(true);
  const [pane, setPane] = useState<"crew" | "preview">("preview");
  const [sheet, setSheet] = useState<"auto" | "preview" | "build">("auto");
  const [style, setStyle] = useState<StyleId | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [abortArmed, setAbortArmed] = useState(false);
  const [abortCountdown, setAbortCountdown] = useState(0);
  const startedAt = useRef<number | null>(null);
  const abortTimer = useRef<number | null>(null);
  const split = useSplitRatio("atoms.split");
  const [focusPreview, setFocusPreview] = useState(false);

  const phase = snapshot?.phase ?? "idle";
  const active = phase !== "idle" && phase !== "done" && phase !== "failed";
  const latest = snapshot?.artifact?.version ?? 0;
  const draft = snapshot?.draft ?? null;
  const [lastDraft, setLastDraft] = useState<Draft | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  /** 刚发过一句：等它出现在对话里，就把它吸到可视区顶部。 */
  const pendingPin = useRef(false);
  /** true 时把粘底目标改成最后一条用户消息的顶部。 */
  const pinned = useRef(false);
  useEffect(() => {
    if (draft !== null) setLastDraft(draft);
  }, [draft]);
  const lanes = useMemo(() => snapshot?.lanes ?? [], [snapshot?.lanes]);
  const userCount = useMemo(
    () =>
      snapshot?.lanes
        .find((lane) => lane.role === "producer")
        ?.messages.filter((message) => message.kind === "user").length ?? 0,
    [snapshot?.lanes],
  );

  const visitedTitle = snapshot?.title ?? null;
  const visitedStyle = snapshot?.style ?? null;
  useEffect(() => {
    if (visitedTitle === null) return;
    rememberVisit({ id: projectId, title: visitedTitle, style: visitedStyle });
  }, [projectId, visitedTitle, visitedStyle]);

  useEffect(() => {
    if (follow && latest > 0) setVersion(latest);
  }, [latest, follow]);

  // 中止是拆掉进行中的工作，得先问一句。6 秒不确认就自动收回。
  useEffect(() => {
    if (!abortArmed) {
      if (abortTimer.current !== null) {
        clearTimeout(abortTimer.current);
        abortTimer.current = null;
      }
      return;
    }
    setAbortCountdown(6);
    const tick = setInterval(() => {
      setAbortCountdown((value) => {
        if (value <= 1) {
          setAbortArmed(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [abortArmed]);

  useEffect(() => {
    if (!active) setAbortArmed(false);
  }, [active]);

  function askAbort() {
    setAbortArmed(true);
  }

  function cancelAbort() {
    setAbortArmed(false);
  }

  async function confirmAbort() {
    setAbortArmed(false);
    try {
      await abortRun(projectId);
      refresh();
    } catch {
      // 中止失败让轮继续跑，静默即可。
    }
  }

  useEffect(() => {
    if (!active) {
      startedAt.current = null;
      return;
    }
    startedAt.current ??= Date.now();
    const timer = setInterval(() => {
      if (startedAt.current !== null) setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [active]);

  useEffect(() => {
    setSheet("auto");
    setVersion(0);
    setFollow(true);
    setLastDraft(null);
    setPlan(null);
    pendingPin.current = false;
    pinned.current = false;
  }, [projectId]);

  // 施工图按选中的版本取当时的方案，切版本就换一份。
  useEffect(() => {
    if (latest === 0) return;
    let stale = false;
    getPlan(projectId, version)
      .then((result) => {
        if (!stale) setPlan(result.plan);
      })
      .catch(() => {
        if (!stale) setPlan(null);
      });
    return () => {
      stale = true;
    };
  }, [projectId, version, latest]);

  /** 点版本：选中它，并把对话滚到写出这一版的那一轮。 */
  function pickVersion(next: number) {
    setVersion(next);
    setFollow(next === latest);
    const anchor = document.getElementById(`atoms-v${next}`);
    if (anchor === null) return;
    anchor.scrollIntoView({ behavior: "smooth", block: "center" });
    anchor.classList.remove("atoms-flash");
    void anchor.offsetWidth;
    anchor.classList.add("atoms-flash");
    setTimeout(() => anchor.classList.remove("atoms-flash"), 1700);
  }

  const showBuild = sheet === "build" || (sheet === "auto" && active && latest === 0);
  const canPreview = latest > 0 && version > 0;

  async function ask(text: string, images: UploadInput[] = [], override: StyleId | null = style) {
    pendingPin.current = true;
    setSending(true);
    setNotice(null);
    try {
      const result = await sendMessage(projectId, text, override, images);
      if (result.id !== projectId) {
        navigate(`/w/${result.id}`);
        return;
      }
      setFollow(true);
      setSheet("auto");
      setStyle(null);
        refresh();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSending(false);
    }
  }

  /** 点一个风格立刻重做一版，不用再去输入框提交。 */
  async function restyle(next: StyleId | null) {
    setStyle(next);
    if (next === null || active || sending) return;
    await ask(`换成「${STYLE_DIRECTIONS[next].name}」风格重做一版，功能保持不变。`, [], next);
  }

  function composer(stacked: boolean) {
    return (
      <>
        {notice !== null ? <p className="mb-1.5 px-1 text-[12px] text-alert">{notice}</p> : null}
        <Composer
        placeholder={
          snapshot !== null && !snapshot.owned
            ? "只读。追问一句会生成你自己的副本"
            : "追一句，例如「改成深色，加一个休息倒计时」"
        }
        submitLabel="继续"
        compact
        stacked={stacked}
        busy={active || sending}
        onSubmit={(text, images) => void ask(text, images)}
        trailing={
          <StyleMenu
            value={snapshot?.style ?? style}
            disabled={active || sending}
            onPick={(next) => void restyle(next)}
          />
        }
        />
      </>
    );
  }

  const title = snapshot?.title ?? "加载中";
  const direction = snapshot?.style != null ? STYLE_DIRECTIONS[snapshot.style] : null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <header className="shrink-0 border-b border-hairline">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2 sm:px-5">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase transition-colors duration-500 hover:text-ink"
          >
            ← Atoms
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-[18px] leading-tight tracking-[-0.02em]">{title}</h1>
            <p className="truncate font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
              {direction !== null ? `${direction.name} · ` : ""}
              {snapshot?.artifact != null
                ? `v${snapshot.artifact.version} · ${(snapshot.artifact.bytes / 1024).toFixed(1)} KB`
                : "尚无产物"}
              {snapshot?.seed ? " · 示例" : ""}
              {snapshot !== null && !snapshot.owned && !snapshot.seed ? " · 只读" : ""}
            </p>
          </div>
          <CrewRail phase={phase} lanes={lanes} round={snapshot?.round ?? 0} elapsed={active ? elapsed : null} />
          {active && snapshot?.owned && abortArmed ? (
            <span
              role="group"
              aria-label="确认中止"
              className="flex items-center gap-1.5 rounded-full border border-alert/50 bg-alert/10 px-1 py-1 pl-3"
            >
              <span className="font-mono text-[9.5px] tracking-[0.14em] text-alert uppercase">
                中止这轮？{abortCountdown}s
              </span>
              <button
                type="button"
                onClick={() => void confirmAbort()}
                autoFocus
                className="rounded-full bg-alert px-3 py-1 font-mono text-[9.5px] tracking-[0.14em] text-canvas uppercase transition-all duration-500 ease-mass hover:brightness-110 active:scale-[0.97]"
              >
                确认
              </button>
              <button
                type="button"
                onClick={cancelAbort}
                className="rounded-full px-2.5 py-1 font-mono text-[9.5px] tracking-[0.14em] text-muted uppercase transition-colors duration-500 hover:text-ink"
              >
                继续跑
              </button>
            </span>
          ) : active && snapshot?.owned ? (
            <button
              type="button"
              onClick={askAbort}
              className="rounded-full border border-alert/45 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-alert uppercase transition-all duration-500 ease-mass hover:bg-alert/12 active:scale-[0.97]"
            >
              中止
            </button>
          ) : null}
          <span className="font-mono text-[9.5px] tracking-[0.16em] text-muted uppercase">
            {link === "live" ? "已连接" : link === "retrying" ? "重连中" : "连接中"}
          </span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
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

      <div
        ref={split.container}
        style={{ "--split": `${split.ratio}%` } as CSSProperties}
        className="flex min-h-0 flex-1 flex-col lg:flex-row"
      >
        <div
          className={cn(
            "min-h-0 min-w-0 flex-1 flex-col border-hairline lg:w-[var(--split)] lg:flex-none lg:shrink-0 lg:border-r",
            focusPreview ? "lg:hidden" : "lg:flex",
            pane === "crew" ? "flex" : "hidden",
          )}
        >
          <Conversation
            className="min-h-0 flex-1"
            targetScrollTop={(target, { contentElement }) => {
              if (!pinned.current) return target;
              const nodes = contentElement.querySelectorAll("[data-atoms-user]");
              const last = nodes[nodes.length - 1];
              if (last === undefined) return target;
              return (
                last.getBoundingClientRect().top - contentElement.getBoundingClientRect().top - 12
              );
            }}
          >
            <PinToLastUser userCount={userCount} pending={pendingPin} pinned={pinned} />
            <ConversationContent className={cn("gap-3 px-4 py-4", active && "pb-[55vh]")}>
              {snapshot !== null ? <ChatThread snapshot={snapshot} projectId={projectId} /> : null}
              {error !== null ? (
                <p className="rounded-xl border border-alert/40 bg-alert/10 px-3 py-2 text-[12px] text-alert">{error}</p>
              ) : null}
            </ConversationContent>
            <span onPointerDown={() => (pinned.current = false)}>
              <ConversationScrollButton className="border-brass/50 bg-canvas/90 text-brass" />
            </span>
          </Conversation>
          <div className="hidden shrink-0 border-t border-hairline p-2.5 lg:block">{composer(true)}</div>
        </div>

        {focusPreview ? null : <SplitHandle handleProps={split.handleProps} onReset={split.reset} />}

        <section
          className={cn(
            "min-h-0 min-w-0 flex-1 flex-col px-3 py-2 lg:flex",
            pane === "preview" ? "flex" : "hidden",
          )}
        >
          <div className="bezel min-h-0 flex-1">
            <div className="bezel-core flex h-full min-h-0 flex-col overflow-hidden">
              <div className="flex h-9 shrink-0 flex-wrap items-center gap-2 border-b border-hairline px-3">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-chrome" />
                  <span className="h-2.5 w-2.5 rounded-full bg-chrome" />
                  <span className="h-2.5 w-2.5 rounded-full bg-chrome" />
                </span>
            <button
              type="button"
              onClick={() => setSheet("preview")}
              aria-pressed={!showBuild}
              disabled={!canPreview}
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-all duration-500 ease-mass disabled:opacity-35",
                !showBuild ? "border-brass/60 bg-brass/15 text-brass" : "border-hairline text-muted hover:text-ink",
              )}
            >
              预览
            </button>
            <button
              type="button"
              onClick={() => setSheet("build")}
              aria-pressed={showBuild}
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-all duration-500 ease-mass",
                showBuild ? "border-brass/60 bg-brass/15 text-brass" : "border-hairline text-muted hover:text-ink",
              )}
            >
              施工图
            </button>
            {(snapshot?.artifact?.versions ?? []).map((item) => (
                  <button
                    key={item}
                    type="button"
                    title={`看 v${item}，并跳到写出它的那一轮`}
                    onClick={() => pickVersion(item)}
                    aria-pressed={version === item}
                    className={cn(
                      "rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.14em] transition-all duration-500 ease-mass",
                      version === item ? "border-brass/60 bg-brass/15 text-brass" : "border-hairline text-muted hover:text-ink",
                    )}
                  >
                    v{item}
                  </button>
                ))}
            {canPreview && !showBuild ? (
              <a
                href={previewUrl(projectId, version)}
                target="_blank"
                rel="noreferrer"
                className="ml-auto font-mono text-[9.5px] tracking-[0.14em] text-muted uppercase transition-colors duration-500 hover:text-ink"
              >
                新标签页打开 ↗
              </a>
            ) : null}
                <button
                  type="button"
                  onClick={() => setFocusPreview((value) => !value)}
                  aria-pressed={focusPreview}
                  title={focusPreview ? "显示对话区" : "专注预览：收起对话区"}
                  className={cn(
                    "hidden h-6 w-6 items-center justify-center rounded-full border transition-all duration-500 ease-mass lg:flex",
                    focusPreview ? "border-brass/60 text-brass" : "border-hairline text-muted hover:text-ink",
                  )}
                >
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {focusPreview ? (
                      <path d="M5 2L2 7l3 5M9 2l3 5-3 5" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <path d="M2 2h10v10H2zM5 2v10" strokeLinecap="round" strokeLinejoin="round" />
                    )}
                  </svg>
                </button>
              </div>
              {showBuild && snapshot !== null ? (
                <BuildSheet
                  snapshot={snapshot}
                  draft={draft ?? lastDraft}
                  settled={!active}
                  plan={plan}
                  version={version || latest}
                />
              ) : canPreview ? (
                <iframe
                  key={`${projectId}-${version}`}
                  src={previewUrl(projectId, version)}
                  title={`${title} 预览`}
                  sandbox="allow-scripts allow-forms allow-pointer-lock"
                  className="min-h-0 w-full flex-1 border-0 bg-white"
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                  <p className="font-display text-[26px] tracking-[-0.02em] text-ink/80">还没有产物</p>
                  <p className="max-w-[42ch] text-[13px] leading-relaxed text-muted">
                    {snapshot?.modelReady === false
                      ? "模型未配置。回到首页看配置指引，或先打开画廊里的示例作品。"
                      : "在下面输入一句话，机组就开始干活。"}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <footer className="shrink-0 border-t border-hairline px-3 py-1.5 lg:hidden">{composer(true)}</footer>
      {focusPreview ? (
        <footer className="hidden shrink-0 border-t border-hairline px-4 py-1.5 lg:block">{composer(false)}</footer>
      ) : null}
    </div>
  );
}