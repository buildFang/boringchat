import { Message, MessageContent, MessageResponse } from "./ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "./ai-elements/reasoning";
import { Tool, ToolContent, ToolHeader, ToolOutput } from "./ai-elements/tool";
import { Loader } from "./ai-elements/loader";
import { Shimmer } from "./ai-elements/shimmer";
import { imageUrl } from "../client/api";
import { ROLE_TITLES, type Lane, type LaneMessage, type RoleId, type Snapshot } from "../shared/protocol";

const TOOL_TITLES: Record<string, string> = {
  write_brief: "提交需求清单",
  write_design: "提交风格与 tokens",
  read_app: "读当前产物",
  write_app: "写入 index.html",
  write_review: "提交验收结论",
  read_url: "读参考网页",
};

const PENDING = new Set(["调用中", "正在写参数", "运行中", "等待中"]);

/** 一个角色的一次运行 = 一个块，里面可以有一条或多条消息。 */
interface Run {
  key: string;
  role: RoleId | "user";
  at: number;
  messages: LaneMessage[];
}

/**
 * 按「角色一次运行」分组，而不是把四条泳道的消息逐条交错。
 * 用户消息开启新的一段：追问之后同一个角色会再出现一次。
 * 角色之间的内部指令不进聊天，只留用户真正说的话。
 */
function buildRuns(lanes: Lane[]): Run[] {
  const runs: Run[] = [];
  for (const lane of lanes) {
    let current: Run | null = null;
    lane.messages.forEach((message, index) => {
      if (message.kind === "user") {
        current = null;
        if (lane.role === "producer") {
          runs.push({ key: `user-${index}`, role: "user", at: message.at, messages: [message] });
        }
        return;
      }
      if (current === null) {
        current = { key: `${lane.role}-${index}`, role: lane.role, at: message.at, messages: [] };
        runs.push(current);
      }
      current.messages.push(message);
    });
  }
  return runs.sort((a, b) => a.at - b.at);
}

function ToolBody({ name, summary, snapshot }: { name: string; summary: string; snapshot: Snapshot }) {
  if (name === "write_brief" && snapshot.brief !== null) {
    return (
      <ol className="space-y-1.5 pb-1">
        {snapshot.brief.items.map((item, index) => (
          <li key={item} className="flex gap-2.5 text-[12px] leading-relaxed text-ink/85">
            <span className="font-mono text-[9.5px] text-brass">{String(index + 1).padStart(2, "0")}</span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (name === "write_design" && snapshot.design !== null) {
    return (
      <div className="space-y-2 pb-1">
        <p className="text-[12px] leading-relaxed text-ink/85">{snapshot.design.signature}</p>
        <pre className="max-h-52 overflow-auto rounded-lg border border-hairline bg-canvas px-2.5 py-2 font-mono text-[10.5px] leading-[1.6] whitespace-pre-wrap text-muted">
          {snapshot.design.tokens}
        </pre>
      </div>
    );
  }
  if (name === "write_review" && snapshot.review !== null) {
    return (
      <ul className="space-y-1.5 pb-1">
        {snapshot.review.notes.length === 0 ? (
          <li className="text-[12px] text-signal">全部需求满足，无套路。</li>
        ) : null}
        {snapshot.review.notes.map((note) => (
          <li key={note} className="text-[12px] leading-relaxed text-ink/85">
            {note}
          </li>
        ))}
      </ul>
    );
  }
  return <ToolOutput output={summary} errorText={undefined} className="p-0 pb-2" />;
}

function Body({
  message,
  snapshot,
  working,
}: {
  message: LaneMessage;
  snapshot: Snapshot;
  working: boolean;
}) {
  if (message.kind === "user") return null;
  if (message.kind === "thinking") {
    return (
      <Reasoning isStreaming={working} defaultOpen={working} className="mb-0">
        <ReasoningTrigger />
        <ReasoningContent>{message.text.slice(-4000)}</ReasoningContent>
      </Reasoning>
    );
  }
  if (message.kind === "tool") {
    return (
      <Tool
        id={message.version !== null ? `atoms-v${message.version}` : undefined}
        className="mb-0 scroll-mt-4 border-hairline bg-canvas/40"
      >
        <ToolHeader
          type={`tool-${message.name}`}
          title={TOOL_TITLES[message.name] ?? message.name}
          state={
            message.summary === "正在写参数"
              ? "input-streaming"
              : PENDING.has(message.summary)
                ? "input-available"
                : message.ok
                  ? "output-available"
                  : "output-error"
          }
          className="px-3 py-2"
        />
        <ToolContent className="px-3">
          {PENDING.has(message.summary) ? (
            <p className="pb-2 font-mono text-[10.5px] text-muted">{message.summary}</p>
          ) : !message.ok ? (
            <ToolOutput output={undefined} errorText={message.summary} className="p-0 pb-2" />
          ) : (
            <ToolBody name={message.name} summary={message.summary} snapshot={snapshot} />
          )}
        </ToolContent>
      </Tool>
    );
  }
  if (message.kind === "notice") {
    return (
      <p className="rounded-xl border border-alert/35 bg-alert/8 px-3 py-2 text-[11.5px] text-alert">
        {message.text}
      </p>
    );
  }
  return (
    <Message from="assistant" className="max-w-full">
      <MessageContent>
        <MessageResponse>{message.text}</MessageResponse>
        {message.streaming ? (
          <span className="inline-block h-3 w-1.5 animate-pulse bg-brass align-middle" />
        ) : null}
      </MessageContent>
    </Message>
  );
}

export function ChatThread({ snapshot, projectId }: { snapshot: Snapshot; projectId: string }) {
  const runs = buildRuns(snapshot.lanes);
  const working = snapshot.lanes.find((lane) => lane.status === "working");

  return (
    <>
      {runs.length === 0 ? (
        <p className="px-1 py-6 text-center text-[12.5px] text-muted/70">
          还没有对话。在下面说一句话，机组就开始干活。
        </p>
      ) : null}

      {runs.map((run) => {
        if (run.role === "user") {
          const message = run.messages[0];
          if (message === undefined || message.kind !== "user") return null;
          return (
            <Message
              key={run.key}
              from="user"
              data-atoms-user=""
              className="max-w-[86%] scroll-mt-3"
            >
              <MessageContent>
                {message.text !== "" ? <MessageResponse>{message.text}</MessageResponse> : null}
                {message.images.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {message.images.map((image) => (
                      <a key={image.id} href={imageUrl(projectId, image.id)} target="_blank" rel="noreferrer">
                        <img
                          src={imageUrl(projectId, image.id)}
                          alt="参考图"
                          loading="lazy"
                          className="h-14 w-14 rounded-lg border border-hairline object-cover transition-transform duration-500 ease-mass hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                ) : null}
              </MessageContent>
            </Message>
          );
        }

        const role = run.role;
        const isWorking = working?.role === role;
        return (
          <section key={run.key} className="flex flex-col gap-2">
            <p className="flex items-center gap-2 font-mono text-[9.5px] tracking-[0.2em] text-brass/80 uppercase">
              {ROLE_TITLES[role]}
              {isWorking ? <Loader size={11} className="text-brass" /> : null}
            </p>
            {run.messages.map((message, index) => (
              <Body key={`${run.key}-${index}`} message={message} snapshot={snapshot} working={isWorking} />
            ))}
          </section>
        );
      })}

      {working !== undefined ? (
        <div className="flex items-center gap-2 pt-1">
          <Loader size={13} className="text-brass" />
          <Shimmer className="font-mono text-[10px] tracking-[0.16em] uppercase" duration={1.8}>
            {`${ROLE_TITLES[working.role]} 正在工作`}
          </Shimmer>
        </div>
      ) : null}

      {snapshot.failure !== null ? (
        <p className="rounded-xl border border-alert/40 bg-alert/10 px-3 py-2 text-[12px] text-alert">
          {snapshot.failure}
        </p>
      ) : null}
    </>
  );
}
