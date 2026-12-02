import { lazy, Suspense, type ReactNode } from "react";

const Streamdown = lazy(() => import("streamdown").then((module) => ({ default: module.Streamdown })));

/**
 * Markdown 渲染按需加载。streamdown 的 unified 管线不小，
 * 首屏不该为它买单；加载完成前先按纯文本显示，内容不丢。
 */
export function Markdown({ children }: { children: string }): ReactNode {
  return (
    <Suspense fallback={<span className="whitespace-pre-wrap">{children}</span>}>
      <Streamdown>{children}</Streamdown>
    </Suspense>
  );
}