import { cn } from "@/lib/utils";
import { Moon, Sun } from "lucide-react";
import type { Theme } from "../theme";

interface Props {
  theme: Theme;
  onToggle: () => void;
  className?: string;
}

/** 亮暗切换：细线日与月，不依赖图标库。 */
export function ThemeToggle({ theme, onToggle, className }: Props) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? "切到亮色" : "切到暗色"}
      aria-pressed={dark}
      title={dark ? "切到亮色" : "切到暗色"}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full border border-hairline text-muted",
        "transition-all duration-500 ease-mass hover:border-ink/25 hover:text-ink active:scale-[0.97]",
        className,
      )}
    >
      {dark ? <Sun size={14} strokeWidth={1.5} /> : <Moon size={14} strokeWidth={1.5} />}
    </button>
  );
}