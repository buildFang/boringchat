import { defineConfig } from "void/config";

export default defineConfig({
  worker: {
    compatibility_date: "2026-02-24",
    compatibility_flags: ["nodejs_compat"],
  },
  inference: {
    appType: "void",
    bindings: { db: true, ai: true },
  },
  cloudflare: {
    name: "atoms-demo",
    routes: [{ pattern: "boringchat.io", custom_domain: true }],
    workers_dev: true,
    preview_urls: true,
  },
});