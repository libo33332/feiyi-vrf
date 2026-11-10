import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { SCENES } from "./src/scenes.js";

export default defineConfig({
  base: "./",
  resolve: { alias: { "@": resolve(import.meta.dirname, "src") } }, // shadcn 组件用 @/ 引用 src/
  // 本机开发：/api 默认转到线上的 AI 接口（本机不用 DeepSeek Key 也能用）；
  // 本机起了 server/parse.mjs 想用本机的（比如改提示词时），用 PARSE_API=http://127.0.0.1:8787 npm run dev
  server: {
    proxy: {
      "/api": process.env.PARSE_API
        ? process.env.PARSE_API
        : { target: "https://3d.feiyikj.cn", changeOrigin: true, rewrite: (p) => "/baibaoxiang" + p },
    },
  },
  plugins: [react(), tailwindcss()], // 首页（src/home/）用 React + Tailwind；场景页、产品展厅不用
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        products: resolve(import.meta.dirname, "products/index.html"),
        ...Object.fromEntries(SCENES.map((s) => [s.slug, resolve(import.meta.dirname, `exhibits/${s.slug}/index.html`)])),
      },
    },
  },
});
