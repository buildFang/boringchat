import { Reasoning, ReasoningContent, ReasoningTrigger } from "./ai-elements/reasoning";
import { Tool, ToolContent, ToolHeader, ToolOutput } from "./ai-elements/tool";
import { Loader } from "./ai-elements/loader";
import { Shimmer } from "./ai-elements/shimmer";
import { cn } from "@/lib/utils";
import { Markdown } from "./markdown";
import type { ToolUIPart } from "ai";
import { ROLE_TITLES, type Lane, type LaneMessage } from "../shared/protocol";

const TOOL_TITLES: Record<string, string> = {
  write_brief: "提交需求清单",
  write_design: "提交风格与 tokens",
  read_app: "读当前产物",
  write_app: "写入 index.html",
  write_review: "提交验收结论",
};

const PENDING_SUMMARIES = new Set(["调用中", "正在写参数", "运行中", "等待中"]);

function toolState(message: Extract<LaneMessage, { kind: "tool" }>): ToolUIPart["state"] {
  if (message.summary === "正在写参数") return "input-streaming";
  if (PENDING_SUMMARIES.has(message.summary)) return "input-available";
  return message.ok ? "output-available" : "output-error";
}

const STATUS_TEXT = {
  waiting: "待命",
  working: "进行中",
  done: "完成",
  failed: "失败",
} as const;

export function LaneCard({ lane }: { lane: Lane }) {
  const working = lane.status === "working";
  return (
    <section
      className={cn(
        "bezel transition-all duration-700 ease-mass",
        working && "ring-1 ring-brass/35",
      )}
    >
      <div className="bezel-core p-4">
        <header className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-[13.5px] tracking-tight text-ink">
            {working ? <Loader size={13} className="text-brass" /> : null}
            {ROLE_TITLES[lane.role]}
          </h3>
          {working ? (
            <Shimmer className="font-mono text-[9.5px] tracking-[0.18em] uppercase" duration={1.8}>
              {STATUS_TEXT[lane.status]}
            </Shimmer>
          ) : (
            <span
              className={cn(
                "font-mono text-[9.5px] tracking-[0.18em] uppercase",
                lane.status === "failed" ? "text-alert" : lane.status === "done" ? "text-signal" : "text-muted",
              )}
            >
              {STATUS_TEXT[lane.status]}
            </span>
          )}
        </header>

        <div className="mt-3 space-y-2.5">
          {lane.messages.length === 0 ? (
            <p className="text-[12px] text-muted/60">还没有动作。</p>
          ) : null}

          {lane.messages.map((message, index) => {
            const key = `${message.kind}-${message.at}-${index}`;

            if (message.kind === "thinking") {
              return (
                <Reasoning key={key} isStreaming={working} defaultOpen={working} className="mb-0">
                  <ReasoningTrigger />
                  <ReasoningContent>{message.text.slice(-4000)}</ReasoningContent>
                </Reasoning>
              );
            }

            if (message.kind === "tool") {
              const state = toolState(message);
              return (
                <Tool key={key} className="mb-0 border-hairline bg-canvas/50">
                  <ToolHeader
                    type={`tool-${message.name}`}
                    title={TOOL_TITLES[message.name] ?? message.name}
                    state={state}
                    className="px-3 py-2"
                  />
                  <ToolContent className="px-3">
                    <ToolOutput
                      output={PENDING_SUMMARIES.has(message.summary) ? undefined : message.summary}
                      errorText={message.ok ? undefined : message.summary}
                      className="p-0 pb-3"
                    />
                  </ToolContent>
                </Tool>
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
              <div key={key} className="text-[12.5px] leading-[1.7] text-ink/90">
                <Markdown>{message.text}</Markdown>
                {message.streaming ? (
                  <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-brass align-middle" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}