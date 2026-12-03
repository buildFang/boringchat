import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";
import { Markdown } from "../markdown";

/**
 * AI Elements 的 Message，裁到本项目用得上的三件：Message / MessageContent /
 * MessageResponse。原版的分支切换、动作条、附件依赖 button-group 与 tooltip，
 * 这里用不到，一并去掉，少两个 radix 组件。
 */
export type MessageProps = HTMLAttributes<HTMLDivElement> & {
  from: "user" | "assistant";
};

export const Message = ({ className, from, ...props }: MessageProps) => (
  <div
    className={cn(
      "group flex w-full max-w-[92%] gap-3",
      from === "user" ? "is-user ml-auto justify-end" : "is-assistant",
      className,
    )}
    {...props}
  />
);

export type MessageContentProps = HTMLAttributes<HTMLDivElement>;

export const MessageContent = ({ children, className, ...props }: MessageContentProps) => (
  <div
    className={cn(
      "flex min-w-0 flex-col gap-2 text-[13px] leading-[1.7]",
      "group-[.is-user]:rounded-xl group-[.is-user]:border group-[.is-user]:border-hairline group-[.is-user]:bg-surface group-[.is-user]:px-3.5 group-[.is-user]:py-2.5 group-[.is-user]:text-ink",
      "group-[.is-assistant]:text-ink/90",
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

export type MessageResponseProps = {
  children: string;
  className?: string;
};

export const MessageResponse = ({ children, className }: MessageResponseProps) => (
  <div className={cn("min-w-0 [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5", className)}>
    <Markdown>{children}</Markdown>
  </div>
);