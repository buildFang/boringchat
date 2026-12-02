import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/utils";

const MIN = 24;
const MAX = 68;
const DEFAULT = 34;

function clamp(value: number): number {
  return Math.min(MAX, Math.max(MIN, value));
}

/** 左右分栏的比例，记在 localStorage，拖拽与键盘都能调。 */
export function useSplitRatio(storageKey: string) {
  const [ratio, setRatio] = useState(DEFAULT);
  const container = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      if (Number.isFinite(saved) && saved >= MIN && saved <= MAX) setRatio(saved);
    } catch {
      // 隐私模式下读不到就用默认值。
    }
  }, [storageKey]);

  const commit = useCallback(
    (value: number) => {
      const next = clamp(value);
      setRatio(next);
      try {
        localStorage.setItem(storageKey, String(next));
      } catch {
        // 存不下不影响本次会话。
      }
    },
    [storageKey],
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const box = container.current?.getBoundingClientRect();
      if (box === undefined || box.width === 0) return;
      setRatio(clamp(((event.clientX - box.left) / box.width) * 100));
    },
    [],
  );

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      commit(ratio);
    },
    [commit, ratio],
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowLeft") commit(ratio - 2);
      else if (event.key === "ArrowRight") commit(ratio + 2);
      else if (event.key === "Home") commit(DEFAULT);
      else return;
      event.preventDefault();
    },
    [commit, ratio],
  );

  return {
    ratio,
    container,
    reset: () => commit(DEFAULT),
    handleProps: {
      role: "separator" as const,
      "aria-orientation": "vertical" as const,
      "aria-valuenow": Math.round(ratio),
      "aria-valuemin": MIN,
      "aria-valuemax": MAX,
      "aria-label": "调节对话区与预览区的宽度",
      tabIndex: 0,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onKeyDown,
    },
  };
}

export function SplitHandle({ handleProps, onReset }: { handleProps: Record<string, unknown>; onReset: () => void }) {
  return (
    <div
      {...handleProps}
      onDoubleClick={onReset}
      title="拖动调节宽度，双击复位"
      className={cn(
        "group hidden w-2 shrink-0 cursor-col-resize items-center justify-center lg:flex",
        "focus-visible:outline-none",
      )}
    >
      <span className="h-14 w-[3px] rounded-full bg-hairline transition-colors duration-300 group-hover:bg-brass/70 group-focus-visible:bg-brass" />
    </div>
  );
}