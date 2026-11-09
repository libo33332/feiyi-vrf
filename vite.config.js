import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { SCENES } from "./src/scenes.js";

// 整个网站是一个 React 程序（app/）。index.html、products/index.html、exhibits/<文件夹>/index.html 都是它的入口（build-scenes.mjs 生成），
// 网址和原来的多页面一样；进哪个网址，新框架就画哪个页面。场景代码在进场景时才加载。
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
