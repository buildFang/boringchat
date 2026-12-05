import { ArrowUpRight, ImagePlus, X } from "lucide-react";
import { useId, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { UploadInput } from "../shared/protocol";

const MAX_IMAGES = 3;
const MAX_EDGE = 1024;
const MAX_BASE64 = 600_000;

interface Attachment extends UploadInput {
  key: string;
  preview: string;
  name: string;
}

/** 客户端先压再传：长边 1024，质量递减到 base64 落在上限内。 */
async function compress(file: File): Promise<UploadInput> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("画布不可用");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55, 0.4]) {
    const url = canvas.toDataURL("image/webp", quality);
    const data = url.slice(url.indexOf(",") + 1);
    if (data.length <= MAX_BASE64) return { mimeType: "image/webp", data };
  }
  throw new Error("这张图压不到上限以内，换一张小一点的。");
}

interface Props {
  placeholder: string;
  submitLabel: string;
  busy?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  allowImages?: boolean;
  /** 紧凑模式：单行起步、随内容长高，用在寸土寸金的工作台底部。 */
  compact?: boolean;
  /** 窄列布局：输入框在上，动作行在下。 */
  stacked?: boolean;
  /** 动作行左侧的附加控件，例如风格菜单。 */
  trailing?: ReactNode;
  onSubmit: (text: string, images: UploadInput[]) => void;
  hint?: string;
}

export function Composer({
  placeholder,
  submitLabel,
  busy = false,
  disabled = false,
  autoFocus = false,
  allowImages = true,
  compact = false,
  stacked = false,
  trailing,
  onSubmit,
  hint,
}: Props) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const inputId = useId();

  async function addFiles(files: File[]) {
    setError(null);
    const room = MAX_IMAGES - attachments.length;
    if (room <= 0) {
      setError(`一次最多带 ${MAX_IMAGES} 张图。`);
      return;
    }
    const picked = files.filter((file) => file.type.startsWith("image/")).slice(0, room);
    if (picked.length === 0) {
      setError("只接受图片文件。");
      return;
    }
    try {
      const next = await Promise.all(
        picked.map(async (file, index) => {
          const image = await compress(file);
          return {
            ...image,
            key: `${Date.now()}-${index}-${file.name}`,
            preview: `data:${image.mimeType};base64,${image.data}`,
            name: file.name,
          };
        }),
      );
      setAttachments((current) => [...current, ...next].slice(0, MAX_IMAGES));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (!allowImages) return;
    const files = Array.from(event.clipboardData.files);
    if (files.length > 0) {
      event.preventDefault();
      void addFiles(files);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    if (!allowImages) return;
    event.preventDefault();
    setDragging(false);
    void addFiles(Array.from(event.dataTransfer.files));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (disabled || busy) return;
    if (value.length < 2 && attachments.length === 0) return;
    onSubmit(value, attachments.map(({ mimeType, data }) => ({ mimeType, data })));
    setText("");
    setAttachments([]);
    setError(null);
  }

  const ready = !disabled && !busy && (text.trim().length >= 2 || attachments.length > 0);
  const inline = compact && !stacked;

  const attachButton = allowImages ? (
    <>
      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={(event) => {
          void addFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={disabled || busy || attachments.length >= MAX_IMAGES}
        aria-label="添加参考图"
        title="添加参考图（也可以直接粘贴或拖进来）"
        className={cn(
          "flex items-center justify-center rounded-full border border-hairline text-muted transition-colors duration-300",
          "hover:border-hairline-strong hover:text-ink disabled:opacity-35",
          compact ? "h-8 w-8" : "h-9 w-9",
        )}
      >
        <ImagePlus size={15} strokeWidth={1.5} />
      </button>
    </>
  ) : null;

  const submitButton = (
    <button
      type="submit"
      disabled={!ready}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg bg-core text-[14px] font-medium text-white",
        compact ? "h-8 pl-4" : "h-10 pl-5",
        stacked && "ml-auto",
        "transition-colors duration-300 hover:bg-core-hover active:scale-[0.98]",
        "disabled:cursor-not-allowed disabled:bg-raised disabled:text-muted",
      )}
    >
      <span>{busy ? "生成中" : submitLabel}</span>
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center justify-center rounded-full bg-white/16 transition-transform duration-300 group-hover:translate-x-0.5",
          compact ? "h-6 w-6" : "h-7 w-7",
        )}
      >
        <ArrowUpRight size={14} strokeWidth={1.6} />
      </span>
    </button>
  );

  return (
    <form onSubmit={submit} className={cn("flex flex-col", compact ? "gap-1" : "gap-2")}>
      <div
        onDragOver={(event) => {
          if (!allowImages) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "prompt-box flex flex-col",
          compact ? "gap-1.5 p-1.5" : "gap-2.5 p-3",
          dragging && "ring-1 ring-ink/50",
        )}
      >
        {attachments.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {attachments.map((attachment) => (
              <span key={attachment.key} className="group relative">
                <img
                  src={attachment.preview}
                  alt={attachment.name}
                  className="h-14 w-14 rounded-md border border-hairline object-cover"
                />
                <button
                  type="button"
                  aria-label={`移除 ${attachment.name}`}
                  onClick={() => setAttachments((current) => current.filter((item) => item.key !== attachment.key))}
                  className="absolute -top-1.5 -end-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-hairline bg-surface text-muted transition-colors duration-300 hover:text-alert"
                >
                  <X size={10} strokeWidth={2} />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        <label className="sr-only" htmlFor={inputId}>
          {placeholder}
        </label>
        <textarea
          id={inputId}
          value={text}
          autoFocus={autoFocus}
          onChange={(event) => setText(event.target.value)}
          onPaste={onPaste}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit(event);
          }}
          rows={inline ? 1 : 2}
          maxLength={400}
          placeholder={placeholder}
          className={cn(
            "w-full resize-none bg-transparent leading-relaxed text-ink outline-none placeholder:text-muted/60",
            inline ? "min-h-[30px] max-h-[104px] py-1 text-[14px]" : "min-h-[52px] text-[15px]",
          )}
          style={inline ? { height: "auto" } : undefined}
          onInput={(event) => {
            if (!inline) return;
            const element = event.currentTarget;
            element.style.height = "auto";
            element.style.height = `${Math.min(104, element.scrollHeight)}px`;
          }}
        />

        <div className={cn("flex items-center", compact ? "gap-1.5" : "gap-3")}>
          {trailing}
          {attachButton}
          {inline ? submitButton : <div className="ml-auto">{submitButton}</div>}
        </div>
      </div>
      {error !== null ? <p className="px-1 text-[12px] text-alert">{error}</p> : null}
      {hint !== undefined ? <p className="px-1 text-[12px] text-muted">{hint}</p> : null}
    </form>
  );
}
