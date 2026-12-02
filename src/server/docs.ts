import { defineDoc } from "@earendil-works/pi-durable";
import type { FontKey, Phase, Plan, StyleId } from "../shared/protocol";

export type MetaDoc = {
  prompt: string;
  title: string;
  style: StyleId | null;
  seed: boolean;
  createdAt: number;
};

export type BriefDoc = {
  title: string;
  items: string[];
};

export type DesignDoc = {
  style: StyleId;
  fontKeys: FontKey[];
  tokens: string;
  signature: string;
};

export type ArtifactVersion = {
  version: number;
  html: string;
  bytes: number;
  updatedAt: number;
  plan: Plan | null;
};

export type ArtifactDoc = {
  version: number;
  html: string;
  bytes: number;
  updatedAt: number;
  plan: Plan | null;
  previous: ArtifactVersion[];
};

export type ReviewDoc = {
  verdict: "pass" | "revise";
  notes: string[];
};

export type UploadItem = {
  id: string;
  mimeType: string;
  bytes: number;
  data: string;
  at: number;
};

export type UploadsDoc = {
  items: UploadItem[];
};

export type CrewDoc = {
  /** 0 表示这个角色还没有会话。 */
  sessions: { producer: number; "art-director": number; engineer: number; critic: number };
  round: number;
  phase: Phase;
  review: ReviewDoc | null;
  failure: string | null;
  avoidStyles: StyleId[];
  requestedStyle: StyleId | null;
  taskId: number;
};

export const MetaDoc = defineDoc<MetaDoc>({
  kind: "atoms.meta",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  checkpointWhen: () => false,
  initial: () => ({ prompt: "", title: "未命名", style: null, seed: false, createdAt: 0 }),
});

export const BriefDoc = defineDoc<BriefDoc>({
  kind: "atoms.brief",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  checkpointWhen: () => false,
  initial: () => ({ title: "", items: [] }),
});

export const DesignDoc = defineDoc<DesignDoc>({
  kind: "atoms.design",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  checkpointWhen: () => false,
  initial: () => ({ style: "editorial-serif", fontKeys: [], tokens: "", signature: "" }),
});

export const ArtifactDoc = defineDoc<ArtifactDoc>({
  kind: "atoms.artifact",
  version: 2,
  // v1 没有 plan 字段。读旧数据时补上，别让下游拿到 undefined。
  migrate(value) {
    const old = value as unknown as ArtifactDoc;
    return {
      ...old,
      plan: old.plan ?? null,
      previous: (old.previous ?? []).map((item) => ({ ...item, plan: item.plan ?? null })),
    };
  },
  scope: "conversation",
  history: "latest",
  fork: "initial",
  checkpointWhen: () => false,
  initial: () => ({ version: 0, html: "", bytes: 0, updatedAt: 0, plan: null, previous: [] }),
});

export const UploadsDoc = defineDoc<UploadsDoc>({
  kind: "atoms.uploads",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  checkpointWhen: () => false,
  initial: () => ({ items: [] }),
});

export const CrewDoc = defineDoc<CrewDoc>({
  kind: "atoms.crew",
  version: 1,
  scope: "conversation",
  history: "latest",
  fork: "initial",
  checkpointWhen: () => false,
  initial: () => ({
    sessions: { producer: 0, "art-director": 0, engineer: 0, critic: 0 },
    round: -1,
    phase: "idle",
    review: null,
    failure: null,
    avoidStyles: [],
    requestedStyle: null,
    taskId: 0,
  }),
});