// 「找方案」的 AI 理解接口，POST /api/parse，两种用法：
//   { text }：一句话 → 标准格式 { tags, systems, models, saving }；
//   { messages: [{ role: "user" | "assistant", text }] }：对话 → 从整段对话累计出标准格式，信息不够时再加 { ask: 追问, options: [快捷回答] }，够了 ask 为 null。
// 只做「把用户的话转成标准格式」这一步，词表全部来自 data/match-rules.json（标签 = rules 的 dim，类型 = systems 的键），
// 匹配仍在网页本地做；这里出错或超时，网页自动退回本地规则理解。
// DeepSeek 的 API Key 只放在服务器环境变量 DEEPSEEK_API_KEY 里，不进仓库、不进网页。
// 运行：DEEPSEEK_API_KEY=… node server/parse.mjs（默认端口 8787，PORT 可改）；nginx 把 /baibaoxiang/api/ 转到这里。
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const LIB = JSON.parse(readFileSync(new URL("../data/match-rules.json", import.meta.url), "utf8"));
const TAGS = LIB.rules.map((r) => r.dim);
const SYSTEMS = Object.keys(LIB.systems);
const KEY = process.env.DEEPSEEK_API_KEY;
const PORT = +process.env.PORT || 8787;
if (!KEY) (console.error("缺少环境变量 DEEPSEEK_API_KEY"), process.exit(1));

const PROMPT = `你是暖通空调节能方案库的需求解析器。把用户的一句话需求转成 JSON，只输出 JSON，不要解释。
字段：
- tags：从下面的标签词表里挑出用户这句话涉及的标签，只能原样使用词表里的字符串，没有就是 []。
  理解口语和言外之意，例如「预算少 / 先试试」→ 预算 · 小投资；「老水泵想加变频」→ 设备 · 水泵、动作 · 变频、现状 · 定频（还没有变频器）；「不想上云」→ 约束 · 本地部署。
- systems：用户明确说到的空调 / 热源类型，只能从 [${SYSTEMS.join("、")}] 里选；没说就是 []，不要猜。
- models：用户提到的产品型号（如 FQ24、W01G），没有就是 []。
- saving：用户是否表达了节能、省电、降费的诉求，true / false。
标签词表：${TAGS.join("、")}`;

const CHAT = `${PROMPT}
现在是多轮对话，按整段对话（用户说过的所有话）累计出上面的字段。另外判断信息够不够锁定方案：
- 要知道「是什么系统」（systems 有值，或 tags 里有专业 / 系统 / 设备类标签，如 冷却塔、风机盘管、多联机）和「想做什么」（tags 里有动作 / 目标 / 策略 / 现状类标签，或 saving 为 true）这两样才算够；预算没说不算缺。
- 不够：ask 写一句简短、口语的追问（只问最缺的一样，不超过 30 字），options 给 2～5 个可直接点的短回答（每个不超过 10 字，用词贴近标签词表）。
- 够了：ask 为 null，options 为 []。
- 用户已经追问过 2 次还说不清，也算够，ask 为 null。
输出 JSON：{ "tags": [], "systems": [], "models": [], "saving": false, "ask": null, "options": [] }`;

async function deepseek(system, messages) {
  const r = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: "deepseek-chat", temperature: 0, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, ...messages] }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`DeepSeek ${r.status}`);
  return JSON.parse((await r.json()).choices[0].message.content);
}
// 只留词表里有的，防止模型自己编
const clean = (j) => ({
  tags: (j.tags || []).filter((x) => TAGS.includes(x)),
  systems: (j.systems || []).filter((x) => SYSTEMS.includes(x)),
  models: (j.models || []).filter((x) => typeof x === "string").slice(0, 5),
  saving: !!j.saving,
});
const parse = async (text) => clean(await deepseek(PROMPT, [{ role: "user", content: text.slice(0, 300) }]));
async function chat(messages) {
  const msgs = messages.slice(-12).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.text || "").slice(0, 300) }));
  const j = await deepseek(CHAT, msgs);
  const ask = typeof j.ask === "string" && j.ask.trim() ? j.ask.trim().slice(0, 60) : null;
  return { ...clean(j), ask, options: ask ? (j.options || []).filter((x) => typeof x === "string").map((x) => x.slice(0, 16)).slice(0, 5) : [] };
}

createServer(async (req, res) => {
  const send = (code, body) => (res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }), res.end(JSON.stringify(body)));
  if (req.method !== "POST" || !req.url.endsWith("/api/parse")) return send(404, { error: "not found" });
  let body = "";
  for await (const c of req) if ((body += c).length > 8000) return send(413, { error: "too long" });
  try {
    const b = JSON.parse(body);
    if (Array.isArray(b.messages) && b.messages.length) return send(200, await chat(b.messages));
    const text = String(b.text || "").trim();
    if (!text) return send(400, { error: "empty" });
    send(200, await parse(text));
  } catch (e) {
    send(502, { error: String(e.message || e) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`parse api on 127.0.0.1:${PORT}`));
