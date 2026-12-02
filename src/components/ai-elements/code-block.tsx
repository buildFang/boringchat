"use client";

import { cn } from "@/lib/utils";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";

/**
 * AI Elements 的 CodeBlock 原本用 shiki 做语法高亮。
 * 这里换成等宽 pre：产物是 HTML 与 JSON，高亮收益不抵 shiki 的体积。
 * 对外 API 与原版一致，tool.tsx 不用改。
 */
export type CodeBlockProps = ComponentProps<"div"> & {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
};

export function CodeBlock({ code, language, className, showLineNumbers = false, ...props }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // 剪贴板不可用时静默失败，复制只是便利功能。
    }
  }

  const lines = code.split("\n");

  return (
    <div
      className={cn("group/code relative overflow-hidden rounded-lg border border-hairline bg-canvas", className)}
      {...props}
    >
      <div className="flex items-center justify-between border-b border-hairline px-3 py-1.5">
        <span className="font-mono text-[9.5px] tracking-[0.16em] text-muted uppercase">{language ?? "text"}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="复制"
          className="text-muted transition-colors duration-300 hover:text-ink"
        >
          {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
        </button>
      </div>
      <pre className="max-h-72 overflow-auto px-3 py-2.5 font-mono text-[11px] leading-[1.65] text-ink/80">
        <code>
          {showLineNumbers
            ? lines.map((line, index) => `${String(index + 1).padStart(3, " ")}  ${line}`).join("\n")
            : code}
        </code>
      </pre>
    </div>
  );
}