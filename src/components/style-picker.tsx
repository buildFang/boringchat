import { cn } from "@/lib/utils";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { StyleId } from "../shared/protocol";

interface Props {
  value: StyleId | null;
  onChange: (value: StyleId | null) => void;
  compact?: boolean;
}

export function StylePicker({ value, onChange, compact = false }: Props) {
  return (
    <div className={cn("flex flex-wrap", compact ? "gap-1.5" : "gap-2")}>
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={value === null}
        className={cn(
          "rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-all duration-500 ease-mass",
          value === null
            ? "border-brass/60 bg-brass/15 text-brass"
            : "border-hairline text-muted hover:border-ink/30 hover:text-ink",
        )}
      >
        自动
      </button>
      {Object.values(STYLE_DIRECTIONS).map((direction) => (
        <button
          key={direction.id}
          type="button"
          onClick={() => onChange(direction.id)}
          aria-pressed={value === direction.id}
          title={direction.blurb}
          className={cn(
            "group flex items-center gap-2 rounded-full border px-3 py-1.5 transition-all duration-500 ease-mass active:scale-[0.97]",
            value === direction.id
              ? "border-brass/60 bg-brass/15 text-ink"
              : "border-hairline text-muted hover:border-ink/30 hover:text-ink",
          )}
        >
          <span className="flex overflow-hidden rounded-full" aria-hidden="true">
            {direction.swatch.map((color) => (
              <span key={color} className="h-2.5 w-2.5" style={{ background: color }} />
            ))}
          </span>
          <span className="text-[12px] tracking-tight">{direction.name}</span>
        </button>
      ))}
    </div>
  );
}