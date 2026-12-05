import { createModels, createProvider, type Models, type Provider } from "@earendil-works/pi-ai/models";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import { anthropicMessagesApi } from "@earendil-works/pi-ai/api/anthropic-messages.lazy";
import type { Model } from "@earendil-works/pi-ai";
import { createAI } from "agents/models/pi-ai";
import { createDemoProvider, DEMO_MODEL_ID, DEMO_PROVIDER_ID } from "./demo-provider";

export interface ModelEnv {
  AI?: Ai;
  ATOMS_MODEL?: string;
  ATOMS_MODEL_BASE_URL?: string;
  ATOMS_MODEL_API_KEY?: string;
  ATOMS_MODEL_API?: string;
  ATOMS_DEMO?: string;
}

export interface ModelSetup {
  models: Models;
  ready: boolean;
  demo: boolean;
  provider: string | null;
  modelId: string | null;
  /** Pi 的 { provider, modelId }，交给 conversation 的 agent.model。 */
  ref: { provider: string; modelId: string } | null;
}

const COMPAT_PROVIDER_ID = "atoms-compat";
const DEFAULT_COMPAT_MODEL = "glm-4.7";

type WireApi = "openai-completions" | "anthropic-messages";

/** 显式声明优先；否则 base URL 里带 /anthropic 的按 Anthropic Messages 走。 */
function wireApi(baseUrl: string, declared: string | undefined): WireApi {
  if (declared === "anthropic-messages" || declared === "openai-completions") return declared;
  return baseUrl.includes("/anthropic") ? "anthropic-messages" : "openai-completions";
}

function compatProvider(baseUrl: string, apiKey: string, modelId: string, api: WireApi): Provider {
  const model: Model<WireApi> = {
    id: modelId,
    name: modelId,
    api,
    provider: COMPAT_PROVIDER_ID,
    baseUrl,
    input: ["text", "image"],
    // Anthropic wire 上必须显式给出思考预算。不给的话端点按自己的默认放开思考，
    // 一次生成能思考十几分钟。pi 的 low 档对应 2048 token 预算。
    reasoning: api === "anthropic-messages",
    contextWindow: 131_072,
    maxTokens: 65_536,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  };

  return createProvider({
    id: COMPAT_PROVIDER_ID,
    name: "boringchat 兼容端点",
    baseUrl,
    auth: {
      apiKey: {
        name: "boringchat 兼容端点 API key",
        resolve: async () => ({ auth: { apiKey }, source: "ATOMS_MODEL_API_KEY" }),
      },
    },
    models: [model],
    api: api === "anthropic-messages" ? anthropicMessagesApi() : openAICompletionsApi(),
  });
}

export function setupModels(env: ModelEnv): ModelSetup {
  const models = createModels();
  const modelId = env.ATOMS_MODEL?.trim() || null;

  if (env.ATOMS_MODEL_BASE_URL && env.ATOMS_MODEL_API_KEY) {
    const id = modelId ?? DEFAULT_COMPAT_MODEL;
    const baseUrl = env.ATOMS_MODEL_BASE_URL.replace(/\/+$/, "");
    models.setProvider(
      compatProvider(baseUrl, env.ATOMS_MODEL_API_KEY, id, wireApi(baseUrl, env.ATOMS_MODEL_API)),
    );
    return {
      models,
      ready: true,
      demo: false,
      provider: COMPAT_PROVIDER_ID,
      modelId: id,
      ref: { provider: COMPAT_PROVIDER_ID, modelId: id },
    };
  }

  if (env.AI && modelId && (modelId.startsWith("@cf/") || /^[a-z0-9-]+\/.+/.test(modelId))) {
    const ai = createAI({ binding: env.AI });
    models.setProvider(ai.provider);
    return { models, ready: true, demo: false, provider: "cloudflare", modelId, ref: { provider: "cloudflare", modelId } };
  }

  if (env.ATOMS_DEMO !== "0") {
    const demo = createDemoProvider();
    models.setProvider(demo.provider);
    return {
      models,
      ready: true,
      demo: true,
      provider: DEMO_PROVIDER_ID,
      modelId: DEMO_MODEL_ID,
      ref: { provider: DEMO_PROVIDER_ID, modelId: DEMO_MODEL_ID },
    };
  }

  return { models, ready: false, demo: false, provider: null, modelId: null, ref: null };
}