import { DurableObject } from "cloudflare:workers";
import { defineDurableObject } from "void/durable";
import {
  Harness,
  LiveDoc,
  ROOT_CONVERSATION_ID,
  createRegistry,
} from "@earendil-works/pi-durable";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { PiHarness } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import {
  ROLE_IDS,
  isFontKey,
  isStyleId,
  type ArtifactInfo,
  type Phase,
  type Snapshot,
  type StyleId,
  type UploadInput,
  type Plan,
} from "../src/shared/protocol";
import { ArtifactDoc, BriefDoc, CrewDoc, DesignDoc, MetaDoc, UploadsDoc } from "../src/server/docs";
import { CrewExtension, CrewTask } from "../src/server/crew-task";
import { ROLE_EXTENSIONS } from "../src/server/extensions";
import { setupModels } from "../src/server/models";
import { decodeConversationId, decodeTaskId } from "../src/server/ids";
import { projectDraft, projectLane, type RoleView } from "../src/server/project-view";

const context = BACKGROUND_CONTEXT;


/** 存储里的 style 可能是任何版本的 id,投影前统一过一遍,未知 id 按 null 出门,渲染层才不会崩。 */
function asStyleId(value: unknown): StyleId | null {
  return isStyleId(value) ? value : null;
}

/** 版本施工图同理:风格 id 未知的施工图整份不给,客户端退回当前快照。 */
function asPlan(plan: Plan | undefined | null): Plan | null {
  return plan !== undefined && plan !== null && isStyleId(plan.style) ? plan : null;
}

export interface ProjectEnv {
  AI?: Ai;
  ATOMS_MODEL?: string;
  ATOMS_MODEL_BASE_URL?: string;
  ATOMS_MODEL_API_KEY?: string;
}

export interface InitInput {
  prompt: string;
  title: string;
  style: StyleId | null;
  seed: boolean;
  html?: string;
  brief?: { title: string; items: string[] };
  design?: { style: StyleId; fontKeys: string[]; tokens: string; signature: string };
}

export interface SubmitResult {
  accepted: boolean;
  reason?: string;
}

const ACTIVE_PHASES: readonly Phase[] = ["brief", "design", "build", "review", "revise"];

class AtomsProjectObject extends DurableObject<ProjectEnv> {
  setup = setupModels(this.env);
  registry = createRegistry();

  harness = new PiHarness({
    harness: ({ storage, context: openContext, onWake }) => {
      this.registry.install(CrewExtension);
      for (const role of ROLE_IDS) this.registry.install(ROLE_EXTENSIONS[role]);
      return Harness.open(
        storage,
        {
          models: this.setup.models,
          registry: this.registry,
          onWake,
          settings: {
            retry: { maxRetries: 2 },
            afterFailedRun: "withdraw",
            progress: { partialIntervalMs: 250, outputIntervalMs: 250 },
          },
        },
        openContext,
      );
    },
    defaults: {
      model: this.setup.ref
        ? { provider: this.setup.ref.provider, id: this.setup.ref.modelId }
        : undefined,
      thinkingLevel: "low",
    },
  });

  lifecycle = Lifecycle.install(this).use(this.harness);

  /** 宿主兜底：闹钟响时把 Pi 的调度器再推一次。 */
  async onAlarm(): Promise<void> {
    const pi = await this.harness.pi();
    pi.resume();
  }

  async init(input: InitInput): Promise<void> {
    await this.lifecycle.start();
    await this.harness.root({ agent: { extensions: [] } });
    const pi = await this.harness.pi();
    await pi.commit(async (tx) => {
      const meta = await tx.doc(MetaDoc, ROOT_CONVERSATION_ID);
      if (meta.createdAt !== 0) return;
      meta.prompt = input.prompt;
      meta.title = input.title;
      meta.style = input.style;
      meta.seed = input.seed;
      meta.createdAt = Date.now();
      const crew = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
      crew.requestedStyle = input.style;
      if (input.html !== undefined) {
        const artifact = await tx.doc(ArtifactDoc, ROOT_CONVERSATION_ID);
        artifact.version = 1;
        artifact.html = input.html;
        artifact.bytes = new TextEncoder().encode(input.html).byteLength;
        artifact.updatedAt = Date.now();
      }
      if (input.brief !== undefined) {
        const brief = await tx.doc(BriefDoc, ROOT_CONVERSATION_ID);
        brief.title = input.brief.title;
        brief.items = input.brief.items;
      }
      if (input.design !== undefined) {
        const design = await tx.doc(DesignDoc, ROOT_CONVERSATION_ID);
        design.style = input.design.style;
        design.fontKeys = input.design.fontKeys.filter(isFontKey);
        design.tokens = input.design.tokens;
        design.signature = input.design.signature;
      }
    }, context);
  }

  async submit(text: string, requestedStyle: StyleId | null, images: UploadInput[] = []): Promise<SubmitResult> {
    await this.lifecycle.start();
    if (!this.setup.ready) return { accepted: false, reason: "no_model" };

    const pi = await this.harness.pi();
    const crew = await pi.snapshot(CrewDoc, ROOT_CONVERSATION_ID, context);
    if (crew !== undefined && ACTIVE_PHASES.includes(crew.phase)) {
      return { accepted: false, reason: "busy" };
    }

    const round = (crew?.round ?? -1) + 1;
    const avoidStyles = crew?.avoidStyles ?? [];

    const imageIds = images.length === 0 ? [] : await pi.commit(async (tx) => {
      const uploads = await tx.doc(UploadsDoc, ROOT_CONVERSATION_ID);
      const added = images.map((image, index) => ({
        id: `u${Date.now().toString(36)}-${index}`,
        mimeType: image.mimeType,
        bytes: Math.round((image.data.length * 3) / 4),
        data: image.data,
        at: Date.now(),
      }));
      uploads.items = [...uploads.items, ...added].slice(-8);
      return added.map((item) => item.id);
    }, context);

    // 兜底闹钟：任务提交后对象若被驱逐，闹钟把它叫醒。
    await this.ctx.storage.setAlarm(Date.now() + 15_000);

    const taskId = await pi.commit(async (tx) => {
      const doc = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
      const id = await tx.createTask(
        CrewTask,
        { prompt: text, round, requestedStyle, avoidStyles, model: this.setup.ref, imageIds },
        { ownership: { kind: "conversation" }, conversationId: ROOT_CONVERSATION_ID },
      );
      doc.taskId = id;
      doc.phase = "brief";
      doc.failure = null;
      return id;
    }, context);

    pi.resume();
    void taskId;
    return { accepted: true };
  }

  async abort(): Promise<boolean> {
    await this.lifecycle.start();
    const pi = await this.harness.pi();
    const crew = await pi.snapshot(CrewDoc, ROOT_CONVERSATION_ID, context);
    const running = decodeTaskId(crew?.taskId ?? 0);
    if (running !== null) await pi.abortTask(running, context);
    for (const role of ROLE_IDS) {
      const id = decodeConversationId(crew?.sessions[role] ?? 0);
      if (id !== null) await this.harness.abort({ session: String(id) });
    }
    await pi.commit(async (tx) => {
      const doc = await tx.doc(CrewDoc, ROOT_CONVERSATION_ID);
      doc.phase = "idle";
      doc.taskId = 0;
    }, context);
    return true;
  }

  async snapshot(owned: boolean): Promise<Snapshot> {
    await this.lifecycle.start();
    const pi = await this.harness.pi();
    const [meta, brief, design, crew, artifact] = await Promise.all([
      pi.snapshot(MetaDoc, ROOT_CONVERSATION_ID, context),
      pi.snapshot(BriefDoc, ROOT_CONVERSATION_ID, context),
      pi.snapshot(DesignDoc, ROOT_CONVERSATION_ID, context),
      pi.snapshot(CrewDoc, ROOT_CONVERSATION_ID, context),
      pi.snapshot(ArtifactDoc, ROOT_CONVERSATION_ID, context),
    ]);

    let draft: ReturnType<typeof projectDraft> = null;
    const lanes = await Promise.all(
      ROLE_IDS.map(async (role) => {
        const conversationId = decodeConversationId(crew?.sessions[role] ?? 0);
        if (conversationId === null) return projectLane(role, undefined);
        const [entries, live] = await Promise.all([
          this.harness.messages({ session: String(conversationId) }),
          pi.snapshot(LiveDoc, conversationId, context),
        ]);
        const view: RoleView = { entries, live };
        if (role === "engineer") draft = projectDraft(view);
        return projectLane(role, view);
      }),
    );

    const info: ArtifactInfo | null =
      artifact !== undefined && artifact.version > 0
        ? {
            version: artifact.version,
            bytes: artifact.bytes,
            updatedAt: artifact.updatedAt,
            versions: [artifact.version, ...artifact.previous.map((item) => item.version)],
          }
        : null;

    return {
      projectId: this.ctx.id.name ?? this.ctx.id.toString(),
      title: meta?.title ?? "未命名",
      prompt: meta?.prompt ?? "",
      seed: meta?.seed ?? false,
      owned,
      style: asStyleId(design?.tokens ? design.style : (meta?.style ?? null)),
      phase: crew?.phase ?? "idle",
      round: crew?.round ?? 0,
      lanes,
      brief: brief !== undefined && brief.items.length > 0 ? brief : null,
      design: design !== undefined && design.tokens !== "" && isStyleId(design.style) ? design : null,
      review: crew?.review ?? null,
      artifact: info,
      failure: crew?.failure ?? null,
      modelReady: this.setup.ready,
      draft,
    };
  }

  async artifact(version: number): Promise<string | null> {
    await this.lifecycle.start();
    const pi = await this.harness.pi();
    const artifact = await pi.snapshot(ArtifactDoc, ROOT_CONVERSATION_ID, context);
    if (artifact === undefined || artifact.version === 0) return null;
    if (version === 0 || version === artifact.version) return artifact.html;
    return artifact.previous.find((item) => item.version === version)?.html ?? null;
  }

  async card(): Promise<{ title: string; version: number; updatedAt: number; style: StyleId | null }> {
    await this.lifecycle.start();
    const pi = await this.harness.pi();
    const [meta, artifact, design] = await Promise.all([
      pi.snapshot(MetaDoc, ROOT_CONVERSATION_ID, context),
      pi.snapshot(ArtifactDoc, ROOT_CONVERSATION_ID, context),
      pi.snapshot(DesignDoc, ROOT_CONVERSATION_ID, context),
    ]);
    return {
      title: meta?.title ?? "未命名",
      version: artifact?.version ?? 0,
      updatedAt: artifact?.updatedAt ?? meta?.createdAt ?? 0,
      style: asStyleId(design?.tokens ? design.style : (meta?.style ?? null)),
    };
  }

  async plan(version: number): Promise<{ version: number; plan: Plan | null } | null> {
    await this.lifecycle.start();
    const pi = await this.harness.pi();
    const artifact = await pi.snapshot(ArtifactDoc, ROOT_CONVERSATION_ID, context);
    if (artifact === undefined || artifact.version === 0) return null;
    if (version === 0 || version === artifact.version) {
      return { version: artifact.version, plan: asPlan(artifact.plan) };
    }
    const found = artifact.previous.find((item) => item.version === version);
    return found === undefined ? null : { version: found.version, plan: asPlan(found.plan) };
  }

  async image(imageId: string): Promise<{ mimeType: string; data: string } | null> {
    await this.lifecycle.start();
    const pi = await this.harness.pi();
    const uploads = await pi.snapshot(UploadsDoc, ROOT_CONVERSATION_ID, context);
    const found = uploads?.items.find((item) => item.id === imageId);
    return found === undefined ? null : { mimeType: found.mimeType, data: found.data };
  }

  /**
   * 停掉这个项目的后台重试，不碰任何内容。
   * 存储损坏时 Pi 打不开，唤醒作业会每隔几秒重试一次，空转烧钱还刷屏。
   * 这里只删调度行——它是宿主自己的表，下次提交任务时会自动重建。
   * 刻意不调 lifecycle.start()：那会去开 Pi，而开 Pi 正是崩的地方。
   */
  async stopRetry(): Promise<{ removed: number }> {
    const before = this.ctx.storage.sql
      .exec("SELECT COUNT(*) AS n FROM cf_agents_jobs")
      .one();
    this.ctx.storage.sql.exec("DELETE FROM cf_agents_jobs");
    await this.ctx.storage.deleteAlarm();
    return { removed: Number(before.n) };
  }

  /**
   * 重置：不开 Pi 直接清空存储，再按原需求重建。
   * 开 Pi 正是崩的地方，所以 wipe 那条路走不通时用这一条。
   * deleteAll 连同调度作业一起清掉，然后 abort 让下一次请求拿到全新实例。
   */
  async resetStorage(): Promise<InitInput | null> {
    const input = this.readMetaFromSql();
    if (input === null) return null;
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm();
    // 存储已空，实例上还挂着旧 Pi 的订阅。强制重启拿一个干净实例。
    this.ctx.abort("atoms: reset");
    return input;
  }

  /** 不经过 Pi，直接按存储里的 base + delta 重放 atoms.meta。 */
  readMetaFromSql(): InitInput | null {
    const rows = Array.from(
      this.ctx.storage.sql.exec(
        `SELECT d.id AS documentId, r.kind AS revKind, r.content AS content
         FROM pi_documents d JOIN pi_document_revisions r ON r.document_id = d.id
         WHERE d.kind = '"atoms.meta"' ORDER BY d.id, r.seq`,
      ) as Iterable<{ documentId: number; revKind: string; content: string }>,
    );
    const groups = new Map<number, { base: boolean; meta: Record<string, unknown> }>();
    for (const row of rows) {
      const group = groups.get(row.documentId) ?? { base: false, meta: {} };
      if (row.revKind === "base") {
        group.base = true;
        group.meta = JSON.parse(row.content);
      } else if (group.base) {
        for (const op of JSON.parse(row.content) as [string, [string], unknown][]) {
          if (op[0] === "s") group.meta[op[1][0]] = op[2];
        }
      }
      groups.set(row.documentId, group);
    }
    for (const group of groups.values()) {
      if (!group.base || typeof group.meta.prompt !== "string" || group.meta.prompt === "") continue;
      return {
        prompt: group.meta.prompt,
        title: typeof group.meta.title === "string" ? group.meta.title : "未命名",
        style: asStyleId(group.meta.style),
        seed: group.meta.seed === true,
      };
    }
    return null;
  }

  async wipe(): Promise<void> {
    await this.harness.dispose();
    await this.ctx.storage.deleteAll();
  }

  /**
   * 给打不开的项目用：不碰 Pi，直接清掉整个存储。
   * wipe() 要先 dispose，那会去开 Pi，而开 Pi 正是崩的地方。
   * 刻意不调 lifecycle.start()——原生 RPC 不过它的分发，Pi 不会因此开机。
   */
  async deleteStorage(): Promise<void> {
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm();
  }
}

export const AtomsProject = defineDurableObject({
  name: "atoms-project",
  class: AtomsProjectObject,
});

export default AtomsProject;