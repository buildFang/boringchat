import { useEffect } from "react";
import {
  DynamicContainer,
  DynamicIsland,
  DynamicIslandProvider,
  DynamicTitle,
  useDynamicIslandSize,
  type SizePresets,
} from "./ui/dynamic-island";
import { PHASE_LABELS, type Phase } from "../shared/protocol";

const SIZE_BY_PHASE: Record<Phase, SizePresets> = {
  idle: "compactLong",
  brief: "long",
  design: "long",
  build: "long",
  review: "long",
  revise: "long",
  done: "compactLong",
  failed: "long",
};

function Resizer({ phase }: { phase: Phase }) {
  const { setSize } = useDynamicIslandSize();
  useEffect(() => {
    setSize(SIZE_BY_PHASE[phase]);
  }, [phase, setSize]);
  return null;
}

export function PhaseIsland({ phase, round }: { phase: Phase; round: number }) {
  const active = phase !== "idle" && phase !== "done" && phase !== "failed";
  const tone = phase === "failed" ? "text-alert" : phase === "done" ? "text-signal" : "text-brass";
  return (
    <div className="h-11 w-[220px]">
      <DynamicIslandProvider initialSize="compactLong">
        <Resizer phase={phase} />
        <DynamicIsland id="atoms-phase">
          <DynamicContainer className="flex h-full items-center justify-center gap-2.5 px-4">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? "animate-pulse bg-brass" : phase === "failed" ? "bg-alert" : "bg-signal"}`}
            />
            <DynamicTitle className={`font-mono text-[11px] tracking-[0.16em] uppercase ${tone}`}>
              {PHASE_LABELS[phase]}
              {active ? ` · 第 ${round + 1} 轮` : ""}
            </DynamicTitle>
          </DynamicContainer>
        </DynamicIsland>
      </DynamicIslandProvider>
    </div>
  );
}