import {
  configure,
  defineExtension,
  defineTask,
  ROOT_CONVERSATION_ID,
  type ConversationId,
  type TaskRuntime,
  type RunningTask,
} from "@earendil-works/pi-durable";
import type { Context } from "@earendil-works/chord/context";
import type { RoleId, StyleId } from "../shared/protocol";
import { ROLE_INSTRUCTIONS, ROLE_MAX_TURNS } from "../shared/roles";
import { CrewDoc, MetaDoc } from "./docs";
import { decodeConversationId } from "./ids";
import { ROLE_EXTENSIONS } from "./extensions";

export interface CrewInput {
  prompt: string;
  round: number;
  requestedStyle: StyleId | null;
  avoidStyles: StyleId[];
  model: { provider: string; modelId: string } | null;
}

export type CrewState =
  | { phase: "brief"; attempt: number }
  | { phase: "design"; attempt: number }
  | { phase: "build"; attempt: number }
  | { phase: "review"; attempt: number }
  | { phase: "revise"; attempt: number }
  | { phase: "done"; attempt: number };

type Runtime = TaskRuntime<CrewInput, CrewState, null, object>;
type Running = RunningTask<CrewInput, CrewState, null>;

async function ensureSession(
  runtime: Runtime,
  role: RoleId,
  input: CrewInput,
  context: Context,
): Promise<ConversationId> {
  const crew = await runtime.snapshot(CrewDoc, ROOT_CONVERSATION_ID, context);
  const existing = decodeConversationId(crew?.sessions[role] ?? 0);
  if (existing !== null) return existing;

  let created: ConversationId | null = null;
  await runtime.commit(async (tx) => {
    const conversation = await tx.createConversation({ ownership: { kind: "ownerless" } });
    created = conversation.id;
    await configure(tx, conversation.id, {
      model: input.model ?? undefined,
      thinkingLevel: "low",
      extensions: [ROLE_EXTENSIONS[role]],
      instructions: ROLE_INSTRUCTIONS[role],
      maxTurns: ROLE_MAX_TURNS[role],
    });
    const doc = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
    doc.sessions[role] = conversation.id;
    return undefined;
  }, context);
  if (created === null) throw new Error("会话创建失败");
  return created;
}

async function fail(runtime: Runtime, message: string, context: Context): Promise<void> {
  await runtime.commit(async (tx) => {
    const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
    crew.phase = "failed";
    crew.failure = message;
    return { status: "terminal", outcome: { status: "completed", result: null } };
  }, context);
}

/** 向一个角色提交一次输入并等它答完。requestId 让崩溃后重跑找到同一次提交。 */
async function ask(
  runtime: Runtime,
  task: Running,
  role: RoleId,
  content: string,
  context: Context,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const id = await ensureSession(runtime, role, task.input, context);
  const handle = await runtime.conversation(id, context);
  if (handle === undefined) return { ok: false, error: `角色 ${role} 的会话不存在。` };

  const requestId = `${task.input.round}:${role}:${task.state.checkpoint.attempt}`;
  const submission = await handle.submit({ type: "input", content, requestId }, context);
  const settled = await submission.wait(context);
  if (settled.status !== "done") {
    return { ok: false, error: `角色 ${role} 没有给出回答（${settled.reason ?? "unknown"}）。` };
  }
  return { ok: true, text: "" };
}

async function advance(
  runtime: Runtime,
  next: CrewState,
  context: Context,
): Promise<void> {
  await runtime.commit(async (tx) => {
    const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
    crew.phase = next.phase;
    return { status: "running", checkpoint: next };
  }, context);
}

export const CrewTask = defineTask<CrewInput, CrewState, null>({
  name: "atoms.crew",
  version: 1,
  initial: () => ({ phase: "brief", attempt: 0 }),

  phases: {
    async brief(task, runtime, context) {
      await runtime.commit(async (tx) => {
        const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
        crew.round = task.input.round;
        crew.phase = "brief";
        crew.failure = null;
        crew.review = null;
        crew.requestedStyle = task.input.requestedStyle;
        crew.avoidStyles = task.input.avoidStyles;
        const meta = await tx.doc(MetaDoc, ROOT_CONVERSATION_ID);
        if (task.input.round === 0) meta.prompt = task.input.prompt;
        return undefined;
      }, context);

      const result = await ask(runtime, task, "producer", task.input.prompt, context);
      if (!result.ok) return fail(runtime, result.error, context);
      await advance(runtime, { phase: "design", attempt: task.state.checkpoint.attempt }, context);
    },

    async design(task, runtime, context) {
      const result = await ask(
        runtime,
        task,
        "art-director",
        "为这个应用选定风格方向并提交 design tokens。",
        context,
      );
      if (!result.ok) return fail(runtime, result.error, context);
      await advance(runtime, { phase: "build", attempt: task.state.checkpoint.attempt }, context);
    },

    async build(task, runtime, context) {
      const result = await ask(
        runtime,
        task,
        "engineer",
        task.state.checkpoint.attempt === 0
          ? "按需求清单与 design tokens 写出完整的单文件 HTML，调用 write_app 提交。"
          : "按评审意见修改，调用 write_app 提交完整的新版本。",
        context,
      );
      if (!result.ok) return fail(runtime, result.error, context);
      await advance(runtime, { phase: "review", attempt: task.state.checkpoint.attempt }, context);
    },

    async review(task, runtime, context) {
      const result = await ask(
        runtime,
        task,
        "critic",
        "逐条对照需求清单验收产物，调用 write_review 提交结论。",
        context,
      );
      if (!result.ok) return fail(runtime, result.error, context);

      const crew = await runtime.snapshot(CrewDoc, ROOT_CONVERSATION_ID, context);
      const verdict = crew?.review?.verdict ?? "pass";
      if (verdict === "pass" || task.state.checkpoint.attempt >= 1) {
        await advance(runtime, { phase: "done", attempt: task.state.checkpoint.attempt }, context);
        return;
      }
      await advance(runtime, { phase: "revise", attempt: task.state.checkpoint.attempt }, context);
    },

    async revise(task, runtime, context) {
      await advance(runtime, { phase: "build", attempt: task.state.checkpoint.attempt + 1 }, context);
    },

    async done(_task, runtime, context) {
      await runtime.commit(async (tx) => {
        const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
        crew.phase = "done";
        crew.taskId = 0;
        return { status: "terminal", outcome: { status: "completed", result: null } };
      }, context);
    },
  },

  async abort(_task, runtime, context) {
    await runtime.commit(async (tx) => {
      const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
      crew.phase = "idle";
      crew.taskId = 0;
      return { status: "terminal", outcome: { status: "aborted" } };
    }, context);
  },
});

/** 让 Harness 认识 atoms.crew 这个任务种类。角色会话不选它。 */
export const CrewExtension = defineExtension({ name: "atoms.crew", tasks: [CrewTask] });
