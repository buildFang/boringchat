import { Loader } from "./ai-elements/loader";
import { Shimmer } from "./ai-elements/shimmer";
import { cn } from "@/lib/utils";
import { CheckIcon, CircleIcon, XIcon } from "lucide-react";
import type { Lane, Phase } from "../shared/protocol";

const STEPS = [
  { key: "brief", role: "producer", label: "需求", who: "制作人" },
  { key: "design", role: "art-director", label: "风格", who: "视觉总监" },
  { key: "build", role: "engineer", label: "代码", who: "前端工程师" },
  { key: "review", role: "critic", label: "验收", who: "评审员" },
] as const;

type StepState = "waiting" | "working" | "done" | "failed";

function stateOf(step: (typeof STEPS)[number], phase: Phase, lanes: Lane[]): StepState {
  const lane = lanes.find((item) => item.role === step.role);
  if (lane?.status === "failed") return "failed";
  if (phase === "done") return "done";
  if (lane?.status === "working") return "working";
  if (lane !== undefined && lane.messages.length > 0) return "done";
  return "waiting";
}

interface Props {
  phase: Phase;
  lanes: Lane[];
  round: number;
  elapsed: number | null;
}

/** 四步流水线。当前步骤用 Shimmer + Loader，一眼看得出走到哪。 */
export function CrewRail({ phase, lanes, round, elapsed }: Props) {
  const states = STEPS.map((step) => stateOf(step, phase, lanes));
  const activeIndex = states.findIndex((state) => state === "working");
  const doneCount = states.filter((state) => state === "done").length;
  const failed = states.includes("failed") || phase === "failed";

  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
      {STEPS.map((step, index) => {
        const state = states[index];
        const isCurrent = index === activeIndex;
        return (
          <div key={step.key} className="flex items-center">
            {index > 0 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mx-1.5 h-px w-5 transition-colors duration-700 sm:w-8",
                  states[index - 1] === "done" ? "bg-brass/60" : "bg-hairline",
                )}
              />
            ) : null}
            <div
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 transition-all duration-700 ease-mass",
                isCurrent
                  ? "border-brass/60 bg-brass/12"
                  : state === "done"
                    ? "border-hairline bg-transparent"
                    : state === "failed"
                      ? "border-alert/50 bg-alert/10"
                      : "border-hairline/60 opacity-55",
              )}
            >
              <span className="flex h-4 w-4 items-center justify-center" aria-hidden="true">
                {state === "working" ? (
                  <Loader size={13} className="text-brass" />
                ) : state === "done" ? (
                  <CheckIcon size={13} className="text-signal" />
                ) : state === "failed" ? (
                  <XIcon size={13} className="text-alert" />
                ) : (
                  <CircleIcon size={9} className="text-muted" />
                )}
              </span>
              <span className="flex flex-col leading-none">
                {isCurrent ? (
                  <Shimmer className="text-[12px] font-medium" duration={1.6}>
                    {step.label}
                  </Shimmer>
                ) : (
                  <span
                    className={cn(
                      "text-[12px]",
                      state === "done" ? "text-ink/80" : state === "failed" ? "text-alert" : "text-muted",
                    )}
                  >
                    {step.label}
                  </span>
                )}
                <span className="mt-0.5 font-mono text-[8.5px] tracking-[0.14em] text-muted uppercase">
                  {step.who}
                </span>
              </span>
              {isCurrent && elapsed !== null ? (
                <span className="ml-1 font-mono text-[10px] text-brass tabular-nums">{elapsed}s</span>
              ) : null}
            </div>
          </div>
        );
      })}
      <div className="ml-auto flex items-center gap-3 pl-2">
        {phase === "revise" ? (
          <span className="rounded-full border border-brass/50 px-2.5 py-1 font-mono text-[9.5px] tracking-[0.14em] text-brass uppercase">
            返修中
          </span>
        ) : null}
        {round > 0 ? (
          <span className="font-mono text-[9.5px] tracking-[0.14em] text-muted uppercase">第 {round + 1} 轮</span>
        ) : null}
        <span
          className={cn(
            "font-mono text-[9.5px] tracking-[0.14em] uppercase",
            failed ? "text-alert" : phase === "done" ? "text-signal" : "text-muted",
          )}
        >
          {failed ? "失败" : `${doneCount} / 4`}
        </span>
      </div>
    </div>
  );
}