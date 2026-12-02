import { defineConfig } from "vite";
import { voidPlugin } from "void";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [voidPlugin(), react(), tailwindcss()],
  // 后台 Durable Object 的错误不该盖住整个界面。错误照常打进终端，
  // 只是不弹全屏遮罩——那个遮罩每隔几秒重现一次，根本没法用应用。
  server: { hmr: { overlay: false } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});