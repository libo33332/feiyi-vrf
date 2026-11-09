// 「一句话找方案」的 AI 理解接口：POST /api/parse { text } → 标准格式 { tags, systems, models, saving }。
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

async function parse(text) {
  const r = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: "deepseek-chat",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: PROMPT }, { role: "user", content: text.slice(0, 300) }],
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`DeepSeek ${r.status}`);
  const j = JSON.parse((await r.json()).choices[0].message.content);
  // 只留词表里有的，防止模型自己编
  return {
    tags: (j.tags || []).filter((x) => TAGS.includes(x)),
    systems: (j.systems || []).filter((x) => SYSTEMS.includes(x)),
    models: (j.models || []).filter((x) => typeof x === "string").slice(0, 5),
    saving: !!j.saving,
  };
}

createServer(async (req, res) => {
  const send = (code, body) => (res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }), res.end(JSON.stringify(body)));
  if (req.method !== "POST" || !req.url.endsWith("/api/parse")) return send(404, { error: "not found" });
  let body = "";
  for await (const c of req) if ((body += c).length > 4000) return send(413, { error: "too long" });
  try {
    const text = String(JSON.parse(body).text || "").trim();
    if (!text) return send(400, { error: "empty" });
    send(200, await parse(text));
  } catch (e) {
    send(502, { error: String(e.message || e) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`parse api on 127.0.0.1:${PORT}`));
