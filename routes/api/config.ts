import { defineHandler } from "void";
import { env } from "void/env";
import type { Config } from "../../src/shared/protocol";
import { STYLE_LIST } from "../../src/shared/styles";
import { setupModels } from "../../src/server/models";

export const GET = defineHandler((c): Config => {
  const setup = setupModels({
    AI: c.env.AI,
    ATOMS_MODEL: env.ATOMS_MODEL,
    ATOMS_MODEL_BASE_URL: env.ATOMS_MODEL_BASE_URL,
    ATOMS_MODEL_API_KEY: env.ATOMS_MODEL_API_KEY,
    ATOMS_MODEL_API: env.ATOMS_MODEL_API,
    ATOMS_DEMO: env.ATOMS_DEMO,
  });
  return {
    modelReady: setup.ready,
    demo: setup.demo,
    provider: setup.provider,
    modelId: setup.modelId,
    styles: STYLE_LIST.map((item) => ({ id: item.id, name: item.name, blurb: item.blurb })),
  };
});