// 本机开发时接上登录服务（server/auth.mjs，npm run auth 起在 127.0.0.1:8788），vite.config.js 用：
//   - /api/…（AI 找方案的 /api/parse 除外，它照旧转线上）转给登录服务；登录服务没开时直接回 503，不在终端刷代理报错——
//     不碰登录的同事照常 npm run dev 开发场景，页面照常能用，只是配置清单没有价格、右上角没有登录按钮；
//   - 登录服务开着时，打开页面前先问它的 /gate，和线上 nginx 的 auth_request 一样：没登录跳登录页、没权限 403、客户分享码只放行那一页。
import { connect } from "node:net";
import { request } from "node:http";

const AUTH = { host: "127.0.0.1", port: Number(process.env.AUTH_PORT) || 8788 };
let seen = { t: 0, up: false };
function up() {
  if (Date.now() - seen.t < 2000) return Promise.resolve(seen.up);
  return new Promise((done) => {
    const s = connect(AUTH);
    const end = (v) => (s.destroy(), (seen = { t: Date.now(), up: v }), done(v));
    s.once("connect", () => end(true));
    s.once("error", () => end(false));
    s.setTimeout(300, () => end(false));
  });
}
const gate = (req) =>
  new Promise((done) => {
    const g = request({ ...AUTH, path: "/gate", headers: { "x-original-uri": req.url, cookie: req.headers.cookie || "" } }, (r) => (r.resume(), done(r.statusCode)));
    g.on("error", () => done(200));
    g.end();
  });
const isPage = (path) => {
  const last = path.split("/").pop();
  return !last || last.endsWith(".html") || !last.includes(".");
};

export const AUTH_TARGET = `http://${AUTH.host}:${AUTH.port}`;
export default function authDev() {
  return {
    name: "bbx-auth-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url || "").split("?")[0];
        if (path.startsWith("/api/") && !path.startsWith("/api/parse")) {
          if (await up()) return next(); // 交给 vite.config.js 里的代理
          res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
          return res.end(JSON.stringify({ error: "本机没开登录服务（npm run auth）" }));
        }
        const html = req.method === "GET" && String(req.headers.accept || "").includes("text/html");
        if (!html || !isPage(path) || /^\/(@|src\/|node_modules\/)/.test(path) || !(await up())) return next();
        const code = await gate(req);
        if (code === 401) return res.writeHead(302, { Location: "/login/#next=" + req.url }), res.end();
        if (code === 403) return res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }), res.end("这个账号没有权限看这一页");
        next();
      });
    },
  };
}
