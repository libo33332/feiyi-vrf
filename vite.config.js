import { resolve } from "node:path";
import { defineConfig } from "vite";
import { SCENES } from "./src/scenes.js";

export default defineConfig({
  base: "./",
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
