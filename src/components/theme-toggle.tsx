import { cn } from "@/lib/utils";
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
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="8" cy="8" r="3.2" />
            <path
              d="M8 1.4v1.6M8 13v1.6M1.4 8h1.6M13 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M13.2 9.7A5.6 5.6 0 0 1 6.3 2.8a5.6 5.6 0 1 0 6.9 6.9Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </button>
  );
}