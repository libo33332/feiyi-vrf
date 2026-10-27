import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        airCooled: resolve(import.meta.dirname, "exhibits/air-cooled/index.html"),
        products: resolve(import.meta.dirname, "products/index.html"),
      },
    },
  },
});
