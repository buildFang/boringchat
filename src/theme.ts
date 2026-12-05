import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const KEY = "atoms.theme";

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // 隐私模式下读不到就用默认暗色。
  }
  return "dark";
}

function apply(theme: Theme) {
  document.documentElement.classList.toggle("theme-dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

/** 全局主题，默认暗色（Linear 暗色画布），记在 localStorage。 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial);

  useEffect(() => {
    apply(theme);
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // 存不下只影响下次启动的初值。
    }
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  }, []);

  return { theme, toggle };
}

/** 首帧之前就把主题挂到 <html> 上，避免刷新时闪一下暗色。 */
export function applyStoredThemeEarly() {
  apply(initial());
}