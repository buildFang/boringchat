import { useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";

interface Props {
  placeholder: string;
  submitLabel: string;
  busy?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  onSubmit: (text: string) => void;
  hint?: string;
}

export function Composer({
  placeholder,
  submitLabel,
  busy = false,
  disabled = false,
  autoFocus = false,
  onSubmit,
  hint,
}: Props) {
  const [text, setText] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (value.length < 2 || disabled || busy) return;
    onSubmit(value);
    setText("");
  }

  return (
    <form onSubmit={submit} className="bezel">
      <div className="bezel-core flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <label className="sr-only" htmlFor="composer-input">
          {placeholder}
        </label>
        <textarea
          id="composer-input"
          value={text}
          autoFocus={autoFocus}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit(event);
          }}
          rows={2}
          maxLength={400}
          placeholder={placeholder}
          className="min-h-[56px] flex-1 resize-none bg-transparent text-[15px] leading-relaxed text-ink outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          disabled={disabled || busy || text.trim().length < 2}
          className={cn(
            "group flex shrink-0 items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-6 text-[14px] font-medium text-canvas",
            "transition-all duration-700 ease-mass active:scale-[0.98]",
            "disabled:cursor-not-allowed disabled:bg-raised disabled:text-muted",
          )}
        >
          <span>{busy ? "生成中" : submitLabel}</span>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas/10 transition-transform duration-700 ease-mass group-hover:translate-x-0.5 group-hover:-translate-y-px group-hover:scale-105 group-disabled:translate-none"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 11L11 3M11 3H5M11 3V9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      </div>
      {hint !== undefined ? <p className="px-5 pt-2 pb-1 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">{hint}</p> : null}
    </form>
  );
}