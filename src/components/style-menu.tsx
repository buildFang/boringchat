import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { cn } from "@/lib/utils";
import { STYLE_DIRECTIONS, STYLE_LIST } from "../shared/styles";
import type { StyleId } from "../shared/protocol";

/** 未指定风格时的中性色板：灰、深灰、近黑。 */
const NEUTRAL_SWATCH = ["#e4e4e7", "#4d4d4d", "#171717"];

interface Props {
  value: StyleId | null;
  disabled?: boolean;
  /** 展开菜单顶部的说明；默认面向「重做一版」的语境。 */
  hint?: string;
  /** 可用时的悬停提示；默认面向「重做一版」。 */
  triggerTitle?: string;
  /** 传入时菜单带「自动」项，点它回调空风格，交给角色自己定。 */
  onAuto?: () => void;
  onPick: (style: StyleId) => void;
}

/** 换风格：按钮上带当前风格，展开是一张色板菜单，点一个立刻重做一版。首页的首版风格选择也收在这同一个入口里。 */
export function StyleMenu({
  value,
  disabled = false,
  hint = "点一个，立刻用它重做一版",
  triggerTitle = "换个风格重做一版",
  onAuto,
  onPick,
}: Props) {
  const [open, setOpen] = useState(false);
  const current = value !== null ? STYLE_DIRECTIONS[value] : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        title={disabled ? "生成中，等这一轮结束再换" : triggerTitle}
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-full border px-2.5 transition-colors duration-300 disabled:opacity-40",
          open
            ? "border-ink bg-ink text-canvas"
            : "border-hairline bg-surface text-muted hover:border-hairline-strong hover:text-ink",
        )}
      >
        <span className="flex overflow-hidden rounded-full" aria-hidden="true">
          {(current?.swatch ?? NEUTRAL_SWATCH).map((color) => (
            <span key={color} className="h-2 w-2" style={{ background: color }} />
          ))}
        </span>
        <span className="max-w-[72px] truncate text-[12px]">{current?.name ?? "风格"}</span>
        <ChevronDown size={11} strokeWidth={1.5} aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="w-[268px] p-2">
        <p className="px-1.5 pb-2 text-[12px] text-muted">{hint}</p>
        <div className="grid grid-cols-2 gap-1">
          {onAuto !== undefined ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onAuto();
              }}
              className={cn(
                "col-span-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors duration-300",
                value === null ? "bg-ink text-canvas" : "text-muted hover:bg-raised hover:text-ink",
              )}
            >
              <span className="flex shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                {NEUTRAL_SWATCH.map((color) => (
                  <span key={color} className="h-2 w-2" style={{ background: color }} />
                ))}
              </span>
              <span className="text-[12px]">自动</span>
            </button>
          ) : null}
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
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors duration-300",
                value === direction.id
                  ? "bg-ink text-canvas"
                  : "text-muted hover:bg-raised hover:text-ink",
              )}
            >
              <span className="flex shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                {direction.swatch.map((color) => (
                  <span key={color} className="h-2 w-2" style={{ background: color }} />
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
