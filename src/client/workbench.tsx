import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Composer } from "../components/composer";
import { CrewRail } from "../components/crew-rail";
import { BuildSheet } from "../components/build-sheet";
import { LaneCard } from "../components/lane";
import { StylePicker } from "../components/style-picker";
import { SplitHandle, useSplitRatio } from "../components/split";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "../components/ai-elements/conversation";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Draft, StyleId, UploadInput } from "../shared/protocol";
import { abortRun, previewUrl, sendMessage } from "./api";
import { useSession } from "./use-session";
import { rememberVisit } from "./recent";
import { cn } from "@/lib/utils";

interface Props {
  projectId: string;
  navigate: (to: string) => void;
}

export function Workbench({ projectId, navigate }: Props) {
  const { snapshot, link, error, refresh } = useSession(projectId);
  const [version, setVersion] = useState(0);
  const [follow, setFollow] = useState(true);
  const [pane, setPane] = useState<"crew" | "preview">("preview");
  const [sheet, setSheet] = useState<"auto" | "preview" | "build">("auto");
  const [style, setStyle] = useState<StyleId | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [askStyle, setAskStyle] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);
  const split = useSplitRatio("atoms.split");
  const [focusPreview, setFocusPreview] = useState(false);

  const phase = snapshot?.phase ?? "idle";
  const active = phase !== "idle" && phase !== "done" && phase !== "failed";
  const latest = snapshot?.artifact?.version ?? 0;
  const draft = snapshot?.draft ?? null;
  const [lastDraft, setLastDraft] = useState<Draft | null>(null);
  useEffect(() => {
    if (draft !== null) setLastDraft(draft);
  }, [draft]);
  const lanes = useMemo(() => snapshot?.lanes ?? [], [snapshot?.lanes]);

  const visitedTitle = snapshot?.title ?? null;
  const visitedStyle = snapshot?.style ?? null;
  useEffect(() => {
    if (visitedTitle === null) return;
    rememberVisit({ id: projectId, title: visitedTitle, style: visitedStyle });
  }, [projectId, visitedTitle, visitedStyle]);

  useEffect(() => {
    if (follow && latest > 0) setVersion(latest);
  }, [latest, follow]);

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
  }, [projectId]);

  const showBuild = sheet === "build" || (sheet === "auto" && active && latest === 0);
  const canPreview = latest > 0 && version > 0;

  async function ask(text: string, images: UploadInput[] = [], override: StyleId | null = style) {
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
      setAskStyle(false);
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
    setAskStyle(false);
    await ask(`换成「${STYLE_DIRECTIONS[next].name}」风格重做一版，功能保持不变。`, [], next);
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
          {active && snapshot?.owned ? (
            <button
              type="button"
              onClick={() => abortRun(projectId).then(refresh).catch(() => undefined)}
              className="rounded-full border border-alert/45 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-alert uppercase transition-all duration-500 ease-mass hover:bg-alert/12 active:scale-[0.97]"
            >
              中止
            </button>
          ) : null}
          <span className="font-mono text-[9.5px] tracking-[0.16em] text-muted uppercase">
            {link === "live" ? "已连接" : link === "retrying" ? "重连中" : "连接中"}
          </span>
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
            "min-h-0 min-w-0 flex-1 border-hairline lg:w-[var(--split)] lg:flex-none lg:shrink-0 lg:border-r",
            focusPreview ? "lg:hidden" : "lg:block",
            pane === "crew" ? "block" : "hidden",
          )}
        >
          <Conversation className="h-full">
            <ConversationContent className="gap-3 p-4">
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

              {lanes.map((lane) => (
                <LaneCard key={lane.role} lane={lane} projectId={projectId} />
              ))}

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
                <p className="rounded-2xl border border-alert/40 bg-alert/10 px-4 py-3 text-[12.5px] text-alert">
                  {snapshot.failure}
                </p>
              ) : null}
              {error !== null ? (
                <p className="rounded-2xl border border-alert/40 bg-alert/10 px-4 py-3 text-[12.5px] text-alert">{error}</p>
              ) : null}
            </ConversationContent>
            <ConversationScrollButton className="border-brass/50 bg-canvas/90 text-brass" />
          </Conversation>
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
                  <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/12" />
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
            {!showBuild
              ? (snapshot?.artifact?.versions ?? []).map((item) => (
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
                ))
              : null}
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
                <BuildSheet snapshot={snapshot} draft={draft ?? lastDraft} settled={draft === null && lastDraft !== null} />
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

      <footer className="shrink-0 border-t border-hairline px-4 py-1.5 sm:px-5">
        {notice !== null ? <p className="mb-2 text-[12.5px] text-alert">{notice}</p> : null}
        {askStyle ? (
          <div className="mb-2.5">
            <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">
              {active ? "生成中，等这一轮结束再换" : "点一个风格，立刻用它重做一版"}
            </p>
            <StylePicker value={style} onChange={(next) => void restyle(next)} compact />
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
              compact
              busy={active || sending}
              onSubmit={(text, images) => void ask(text, images)}
            />
          </div>
          <button
            type="button"
            onClick={() => setAskStyle((value) => !value)}
            aria-pressed={askStyle}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-all duration-500 ease-mass active:scale-[0.97]",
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