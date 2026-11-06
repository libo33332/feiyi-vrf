import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { SCENES } from "./src/scenes.js";

// 首页 index.html 是新框架（React，app/ 目录）；旧的产品展厅页和 17 个场景页照旧打包，新框架里用嵌入的方式打开，迁移完一个去掉一个。
export default defineConfig({
  base: "./",
  plugins: [react()],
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
