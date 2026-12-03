import { useCallback, useEffect, useState } from "react";
import { useTheme } from "./theme";
import { Home } from "./client/home";
import { Workbench } from "./client/workbench";

function currentPath(): string {
  return window.location.pathname;
}

export function App() {
  const { theme, toggle } = useTheme();
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    window.history.pushState({}, "", to);
    setPath(to);
  }, []);

  const match = /^\/w\/([^/]+)$/.exec(path);
  return (
    <>
      <div className="grain" aria-hidden="true" />
      {match === null ? (
        <Home navigate={navigate} theme={theme} onToggleTheme={toggle} />
      ) : (
        <Workbench projectId={decodeURIComponent(match[1])} navigate={navigate} theme={theme} onToggleTheme={toggle} />
      )}
    </>
  );
}