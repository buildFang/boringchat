export const ROLE_IDS = ["producer", "art-director", "engineer", "critic"] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export const STYLE_IDS = [
  "swiss-industrial",
  "editorial-serif",
  "neo-brutalist",
  "quiet-luxury",
  "terminal-crt",
  "soft-tactile",
] as const;
export type StyleId = (typeof STYLE_IDS)[number];

export const FONT_KEYS = [
  "display-heavy",
  "editorial-serif",
  "grotesk",
  "body-sans",
  "mono",
] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const PHASES = [
  "idle",
  "brief",
  "design",
  "build",
  "review",
  "revise",
  "done",
  "failed",
] as const;
export type Phase = (typeof PHASES)[number];

/** 聊天里带的参考图。数据不进快照，按 id 从 /api/projects/:id/image/:imageId 取。 */
export interface ImageRef {
  id: string;
  mimeType: string;
}

export interface UploadInput {
  mimeType: string;
  data: string;
}

export type LaneMessage =
  | { kind: "user"; at: number; text: string; images: ImageRef[] }
  | { kind: "assistant"; at: number; text: string; streaming: boolean }
  | { kind: "tool"; at: number; name: string; summary: string; ok: boolean; version: number | null }
  | { kind: "thinking"; at: number; text: string }
  | { kind: "notice"; at: number; text: string };

export interface Lane {
  role: RoleId;
  status: "waiting" | "working" | "done" | "failed";
  messages: LaneMessage[];
}

export interface Brief {
  title: string;
  items: string[];
}

export interface Design {
  style: StyleId;
  fontKeys: FontKey[];
  tokens: string;
  signature: string;
}

export interface Review {
  verdict: "pass" | "revise";
  notes: string[];
}

/** 某一版产物当时的施工图：风格、tokens、需求。切版本时按它展示。 */
export type Plan = {
  style: StyleId;
  fontKeys: FontKey[];
  tokens: string;
  signature: string;
  briefTitle: string;
  briefItems: string[];
};

export interface ArtifactInfo {
  version: number;
  bytes: number;
  updatedAt: number;
  versions: number[];
}

/** 工程师正在写的那份 HTML：字节数与尾部片段，供预览区实时显示。 */
export interface Draft {
  bytes: number;
  tail: string;
  lines: number;
}

export interface Snapshot {
  projectId: string;
  title: string;
  prompt: string;
  seed: boolean;
  owned: boolean;
  style: StyleId | null;
  phase: Phase;
  round: number;
  lanes: Lane[];
  brief: Brief | null;
  design: Design | null;
  review: Review | null;
  artifact: ArtifactInfo | null;
  failure: string | null;
  modelReady: boolean;
  draft: Draft | null;
}

export interface ProjectCard {
  id: string;
  title: string;
  prompt: string;
  style: StyleId | null;
  seed: boolean;
  version: number;
  updatedAt: number;
}

export interface Config {
  modelReady: boolean;
  demo: boolean;
  provider: string | null;
  modelId: string | null;
  styles: { id: StyleId; name: string; blurb: string }[];
}

export const ROLE_TITLES: Record<RoleId, string> = {
  producer: "制作人",
  "art-director": "视觉总监",
  engineer: "前端工程师",
  critic: "评审员",
};

export const PHASE_LABELS: Record<Phase, string> = {
  idle: "待命",
  brief: "写需求",
  design: "定风格",
  build: "写代码",
  review: "验收",
  revise: "返修",
  done: "已完成",
  failed: "失败",
};

export function isStyleId(value: unknown): value is StyleId {
  return typeof value === "string" && (STYLE_IDS as readonly string[]).includes(value);
}

export function isFontKey(value: unknown): value is FontKey {
  return typeof value === "string" && (FONT_KEYS as readonly string[]).includes(value);
}

export function isRoleId(value: unknown): value is RoleId {
  return typeof value === "string" && (ROLE_IDS as readonly string[]).includes(value);
}