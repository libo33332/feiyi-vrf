import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { SCENES } from "./src/scenes.js";

export default defineConfig({
  base: "./",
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
