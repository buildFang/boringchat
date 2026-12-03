import { cn } from "@/lib/utils";
import { STYLE_DIRECTIONS } from "../shared/styles";
import type { StyleId } from "../shared/protocol";

interface Props {
  value: StyleId | null;
  onChange: (value: StyleId | null) => void;
  compact?: boolean;
}

/** v0 胶囊：白面 + 发丝线 + 全圆。选中时反色，不靠彩度区分。 */
export function StylePicker({ value, onChange, compact = false }: Props) {
  return (
    <div className={cn("flex flex-wrap", compact ? "gap-1.5" : "gap-2")}>
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={value === null}
        className={cn(
          "h-8 rounded-full border px-3.5 text-[13px] transition-colors duration-300",
          value === null
            ? "border-ink bg-ink text-canvas"
            : "border-hairline bg-surface text-muted hover:border-hairline-strong hover:text-ink",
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
            "flex h-8 items-center gap-2 rounded-full border px-3 transition-colors duration-300",
            value === direction.id
              ? "border-ink bg-ink text-canvas"
              : "border-hairline bg-surface text-muted hover:border-hairline-strong hover:text-ink",
          )}
        >
          <span className="flex overflow-hidden rounded-full" aria-hidden="true">
            {direction.swatch.map((color) => (
              <span key={color} className="h-2 w-2" style={{ background: color }} />
            ))}
          </span>
          <span>{direction.name}</span>
        </button>
      ))}
    </div>
  );
}
