import type { ConversationId, TaskId } from "@earendil-works/pi-durable";

/**
 * Pi 用正整数分配 ID，品牌只存在于类型层。文档里存的是 JSON 数字，
 * 读回来时在这里校验一次，之后内部代码信任类型。0 表示「还没有」。
 */
export function decodeConversationId(value: number): ConversationId | null {
  if (!Number.isInteger(value) || value <= 0) return null;
  return value as ConversationId;
}

export function decodeTaskId(value: number): TaskId | null {
  if (!Number.isInteger(value) || value <= 0) return null;
  return value as TaskId;
}