import type { Config, Plan, ProjectCard, Snapshot, StyleId, UploadInput } from "../shared/protocol";

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      payload !== null && typeof payload === "object" && "detail" in payload
        ? String(payload.detail)
        : `请求失败（${response.status}）`;
    throw new ApiError(response.status, detail);
  }
  return payload as T;
}

export function getConfig(): Promise<Config> {
  return call<Config>("/api/config");
}

export function listProjects(): Promise<{ projects: ProjectCard[] }> {
  return call("/api/projects");
}

export function createProject(
  prompt: string,
  style: StyleId | null,
  images: UploadInput[] = [],
): Promise<{ id: string; started: boolean; reason: string | null }> {
  return call("/api/projects", { method: "POST", body: JSON.stringify({ prompt, style, images }) });
}

export function getState(id: string): Promise<Snapshot> {
  return call<Snapshot>(`/api/projects/${id}/state`);
}

export function sendMessage(
  id: string,
  text: string,
  style: StyleId | null,
  images: UploadInput[] = [],
): Promise<{ accepted: boolean; id: string }> {
  return call(`/api/projects/${id}/messages`, { method: "POST", body: JSON.stringify({ text, style, images }) });
}

export function abortRun(id: string): Promise<{ aborted: boolean }> {
  return call(`/api/projects/${id}/abort`, { method: "POST" });
}

export function deleteProject(id: string): Promise<{ deleted: boolean }> {
  return call(`/api/projects/${id}`, { method: "DELETE" });
}

export function previewUrl(id: string, version: number): string {
  return version > 0 ? `/api/preview/${id}?v=${version}` : `/api/preview/${id}`;
}

export function imageUrl(id: string, imageId: string): string {
  return `/api/projects/${id}/image/${imageId}`;
}

export function getPlan(id: string, version: number): Promise<{ version: number; plan: Plan | null }> {
  return call(`/api/projects/${id}/plan${version > 0 ? `?v=${version}` : ""}`);
}
