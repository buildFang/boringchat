import { defineEnv, string } from "void/env";

export default defineEnv({
  ATOMS_MODEL: string().optional(),
  ATOMS_MODEL_BASE_URL: string().optional(),
  ATOMS_MODEL_API_KEY: string().optional(),
  ATOMS_MODEL_API: string().optional(),
  ATOMS_DEMO: string().optional(),
});