import { CodeBlock } from "./ai-elements/code-block";
import { Loader } from "./ai-elements/loader";
import { Shimmer } from "./ai-elements/shimmer";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { Draft, Phase, Plan, Snapshot } from "../shared/protocol";

const PHASE_COPY: Record<Phase, string> = {
  idle: "等待开始",
  brief: "制作人正在把一句话拆成可判定的需求",
  design: "视觉总监正在定风格与 design tokens",
  build: "前端工程师正在写单文件 HTML",
  review: "评审员正在逐条对照需求验收",
  revise: "按评审意见返修",
  done: "已完成",
  failed: "这一轮没有走完",
};

function Skeleton({ palette }: { palette: [string, string, string] }) {
  const [bg, fg, accent] = palette;
  return (
    <div
      className="relative h-full min-h-[240px] overflow-hidden rounded-xl p-5"
      style={{ background: bg }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <div className="h-3 w-28 rounded-full" style={{ background: fg, opacity: 0.75 }} />
        <div className="h-2 w-16 rounded-full" style={{ background: fg, opacity: 0.3 }} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="h-2 w-20 rounded-full" style={{ background: accent, opacity: 0.8 }} />
          <div className="mt-3 h-14 w-full rounded-lg" style={{ background: fg, opacity: 0.85 }} />
          <div className="mt-3 h-1.5 w-full rounded-full" style={{ background: fg, opacity: 0.18 }} />
          <div className="mt-2 h-1.5 w-2/3 rounded-full" style={{ background: accent, opacity: 0.55 }} />
        </div>
        <div className="space-y-2">
          <div className="h-8 w-full rounded-lg" style={{ background: accent, opacity: 0.85 }} />
          <div className="h-8 w-full rounded-lg" style={{ background: fg, opacity: 0.14 }} />
          <div className="h-8 w-full rounded-lg" style={{ background: fg, opacity: 0.14 }} />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="rounded-lg p-3" style={{ background: fg, opacity: 0.08 }}>
            <div className="h-1.5 w-10 rounded-full" style={{ background: fg, opacity: 0.5 }} />
            <div className="mt-2 h-4 w-8 rounded" style={{ background: fg, opacity: 0.6 }} />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 -translate-x-full animate-[sweep_2.4s_cubic-bezier(.32,.72,0,1)_infinite] bg-gradient-to-r from-transparent via-[var(--color-chrome)] to-transparent" />
    </div>
  );
}

interface Props {
  snapshot: Snapshot;
  draft: Draft | null;
  /** 这一轮不在跑了：停表、停转圈。 */
  settled: boolean;
  /** 选中版本当时的施工图。 */
  plan: Plan | null;
  version: number;
}

/** 生成中的预览区：风格骨架 + 实时代码流，而不是一块静止的空态。 */
export function BuildSheet({ snapshot, draft, settled, plan, version }: Props) {
  const style = plan?.style ?? snapshot.style;
  const direction = style !== null ? STYLE_DIRECTIONS[style] : null;
  const signature = plan?.signature ?? snapshot.design?.signature ?? null;
  const briefItems = plan?.briefItems ?? snapshot.brief?.items ?? [];
  const tokens = plan?.tokens ?? snapshot.design?.tokens ?? null;
  const palette: [string, string, string] = direction?.swatch ?? ["#131315", "#ededea", "#c8a96a"];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-2">
          {settled ? null : <Loader size={14} className="text-brass" />}
          {settled ? (
            <span className="text-[13px] text-ink/80">
              {version > 0 ? `v${version} 的施工图` : "这一轮已写完"}
            </span>
          ) : (
            <Shimmer className="text-[13px]" duration={2}>
              {PHASE_COPY[snapshot.phase]}
            </Shimmer>
          )}
        </span>
        {direction !== null ? (
          <span className="flex items-center gap-2">
            <span className="flex overflow-hidden rounded-full" aria-hidden="true">
              {direction.swatch.map((color) => (
                <span key={color} className="h-2.5 w-2.5" style={{ background: color }} />
              ))}
            </span>
            <span className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase">{direction.name}</span>
          </span>
        ) : null}
        {draft !== null ? (
          <span className="ml-auto min-w-[132px] text-right font-mono text-[10px] tracking-[0.14em] text-brass tabular-nums">
            {(draft.bytes / 1024).toFixed(1)} KB · {draft.lines} 行
          </span>
        ) : null}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <Skeleton palette={palette} />
          {signature !== null ? (
            <div className="rounded-xl border border-hairline bg-canvas/50 p-3">
              <p className="font-mono text-[9.5px] tracking-[0.18em] text-muted uppercase">标志性细节</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink/80">{signature}</p>
            </div>
          ) : null}
          {tokens !== null && tokens !== "" ? (
            <details className="rounded-xl border border-hairline bg-canvas/50 p-3">
              <summary className="cursor-pointer font-mono text-[9.5px] tracking-[0.18em] text-muted uppercase">
                design tokens
              </summary>
              <pre className="mt-2 max-h-56 overflow-auto font-mono text-[10.5px] leading-[1.65] whitespace-pre-wrap text-muted">
                {tokens}
              </pre>
            </details>
          ) : null}
          {briefItems.length > 0 ? (
            <div className="rounded-xl border border-hairline bg-canvas/50 p-3">
              <p className="font-mono text-[9.5px] tracking-[0.18em] text-muted uppercase">
                需求 {briefItems.length} 条
              </p>
              <ol className="mt-1.5 space-y-1">
                {briefItems.slice(0, 4).map((item, index) => (
                  <li key={item} className="flex gap-2 text-[11.5px] leading-relaxed text-muted">
                    <span className="font-mono text-[9.5px] text-brass">{String(index + 1).padStart(2, "0")}</span>
                    <span className="line-clamp-1">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>

        <div className="flex min-h-0 min-w-0 flex-col">
          {draft !== null ? (
            <CodeBlock
              code={draft.tail}
              language={settled ? `html · v${version || snapshot.artifact?.version || 1}` : "html · 正在写"}
              className="min-h-0 min-w-0 flex-1 [&_pre]:max-h-none [&_pre]:h-full [&_pre]:whitespace-pre [&_code]:block [&_code]:w-max [&_code]:min-w-full"
            />
          ) : (
            <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-hairline px-6 text-center">
              <p className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">代码流</p>
              <p className="max-w-[30ch] text-[12px] leading-relaxed text-muted/80">
                {settled
                  ? "这一版没有留下代码流。切到预览看成品。"
                  : "工程师开始写 HTML 后，这里会实时显示正在写的那一段。"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}