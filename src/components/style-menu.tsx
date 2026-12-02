import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { cn } from "@/lib/utils";
import { STYLE_DIRECTIONS, STYLE_LIST } from "../shared/styles";
import type { StyleId } from "../shared/protocol";

interface Props {
  value: StyleId | null;
  disabled?: boolean;
  onPick: (style: StyleId) => void;
}

/** 换风格：按钮上带当前风格，展开是一张色板菜单，点一个立刻重做一版。 */
export function StyleMenu({ value, disabled = false, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const current = value !== null ? STYLE_DIRECTIONS[value] : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        title={disabled ? "生成中，等这一轮结束再换" : "换个风格重做一版"}
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-full border px-2.5 transition-all duration-500 ease-mass active:scale-[0.97] disabled:opacity-40",
          open ? "border-brass/60 text-brass" : "border-hairline text-muted hover:border-ink/30 hover:text-ink",
        )}
      >
        <span className="flex overflow-hidden rounded-full" aria-hidden="true">
          {(current?.swatch ?? ["#2a2a2e", "#8d8d86", "#ededea"]).map((color) => (
            <span key={color} className="h-2.5 w-2.5" style={{ background: color }} />
          ))}
        </span>
        <span className="max-w-[72px] truncate text-[11.5px]">{current?.name ?? "风格"}</span>
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M2 4l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="w-[268px] p-2">
        <p className="px-1.5 pb-1.5 font-mono text-[9.5px] tracking-[0.16em] text-muted uppercase">
          点一个，立刻用它重做一版
        </p>
        <div className="grid grid-cols-2 gap-1">
          {STYLE_LIST.map((direction) => (
            <button
              key={direction.id}
              type="button"
              onClick={() => {
                setOpen(false);
                onPick(direction.id);
              }}
              title={direction.blurb}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors duration-300",
                value === direction.id ? "bg-brass/15 text-ink" : "text-muted hover:bg-white/5 hover:text-ink",
              )}
            >
              <span className="flex shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                {direction.swatch.map((color) => (
                  <span key={color} className="h-2.5 w-2.5" style={{ background: color }} />
                ))}
              </span>
              <span className="truncate text-[12px]">{direction.name}</span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}