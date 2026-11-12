import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { SCENES } from "./src/scenes.js";
import authDev, { AUTH_TARGET } from "./tools/vite-auth-dev.mjs";

// 两个 React 程序，网址和原来的多页面一样（入口 html 都由 build-scenes.mjs 生成）：
// - 首页 index.html → src/home/（飞奕方案库：方案库 / AI 找方案 / 产品库 / 场景库，React + Tailwind CSS v4）；
// - 产品页 products/index.html、场景页 exhibits/<文件夹>/index.html → app/（新框架；场景代码在进场景时才加载，不用 iframe）。
// 首页和产品页、场景页之间都是整页跳转，Tailwind 的样式只在首页加载，不会影响场景页。
export default defineConfig({
  base: "./",
  resolve: { alias: { "@": resolve(import.meta.dirname, "src") } }, // shadcn 组件用 @/ 引用 src/
  // 本机开发：/api/parse 默认转到线上的 AI 接口（本机不用 DeepSeek Key 也能用）；
  // 本机起了 server/parse.mjs 想用本机的（比如改提示词时），用 PARSE_API=http://127.0.0.1:8787 npm run dev
  // 其余 /api/…（登录、价格、分享、后台）转给本机的登录服务（npm run auth）；它没开时由 tools/vite-auth-dev.mjs 直接回 503（代理按书写顺序匹配，/api/parse 要写在前面）
  server: {
    proxy: {
      "/api/parse": process.env.PARSE_API
        ? process.env.PARSE_API
        : { target: "https://3d.feiyikj.cn", changeOrigin: true, rewrite: (p) => "/baibaoxiang" + p },
      "/api": { target: AUTH_TARGET },
    },
  },
  plugins: [react(), tailwindcss(), authDev()],
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        login: resolve(import.meta.dirname, "login/index.html"), // 登录页（手写的入口，不由 build-scenes.mjs 生成）
        products: resolve(import.meta.dirname, "products/index.html"),
        ...Object.fromEntries(SCENES.map((s) => [s.slug, resolve(import.meta.dirname, `exhibits/${s.slug}/index.html`)])),
      },
    },
  },
});
