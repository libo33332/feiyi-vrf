// 「找方案」的 AI 理解接口，POST /api/parse：
//   { messages: [{ role: "user" | "assistant", text }] }：对话 → AI 写这一轮的回复 reply、判断阶段 stage（chat 闲聊 / ask 追问 / done 可以给方案）、
//     快捷回答 options，并从整段对话累计出标准格式 { node, invest, intent, saving }：
//       node：沿《方案库索引》目录树走到的分类路径（如「空调 › 水系统 › 在机房 › 水冷机组」），只能是目录里真有的路径，所以机房和氟系统这种不会同时出现；
//       invest：小投资 / 中投资 / 大投资 / 非节能需求，没说是 ""；
//       intent：想怎么做的标签（动作、现状、策略、约束、目标），只用来在 node 下面的方案之间排先后；
//   { examples: true }：给首页输入框下面现想 6 句「客户可能会这样问」的快捷输入 { examples: [...] }，每次都不一样。
// 目录来自 data/index-tree.json，标签词表来自 data/match-rules.json，目录改了这里自动跟着变；匹配在网页本地做（src/home/match.js）。
// 为了旧版网页还能用，返回里也带 tags / systems（由 intent、invest、node 换算），单句 { text } 也当成一句话的对话。
// DeepSeek 的 API Key 只放在服务器环境变量 DEEPSEEK_API_KEY 里，不进仓库、不进网页。
// 运行：DEEPSEEK_API_KEY=… node server/parse.mjs（默认端口 8787，PORT 可改）；nginx 把 /baibaoxiang/api/ 转到这里。
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const LIB = JSON.parse(readFileSync(new URL("../data/match-rules.json", import.meta.url), "utf8"));
const TREE = JSON.parse(readFileSync(new URL("../data/index-tree.json", import.meta.url), "utf8")).tree;
const KEY = process.env.DEEPSEEK_API_KEY;
const PORT = +process.env.PORT || 8787;
if (!KEY) (console.error("缺少环境变量 DEEPSEEK_API_KEY"), process.exit(1));

// ---------- 目录：所有分类路径（去掉「产品方案 › 系统级」、投资档和具体方案），带方案数；没方案、写着「同 xx」的标出指向 ----------
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求"];
const SKIP = ["scheme", "ref", "pending", "invest"];
const count = (n) => (n.k === "scheme" ? 1 : (n.c || []).reduce((a, c) => a + count(c), 0));
const PATHS = []; // { path, depth, n, ref, own: [{ name, invest }] }——own 是直接挂在这一层（中间只隔投资档）的方案
(function walk(ns, up, d, owner, invest) {
  for (const n of ns) {
    if (n.k === "scheme") owner?.own.push({ name: n.t, invest: invest || "未分档" });
    if (n.k === "invest") walk(n.c || [], up, d, owner, n.t); // 投资档不占一层，但它下面可能还有分类（水冷柜机 › 小投资 › 冷却塔）
    if (SKIP.includes(n.k)) continue;
    const path = [...up, n.t].join(" › ");
    const refs = (n.c || []).filter((c) => c.k === "ref" || c.k === "pending").map((c) => c.t);
    let p = PATHS.find((x) => x.path === path);
    if (!p) PATHS.push((p = { path, depth: d, n: count(n), ref: refs.join("、"), own: [] }));
    walk(n.c || [], [...up, n.t], d + 1, p, invest); // 挂在投资档下面的分类（水冷柜机 › 小投资 › 冷却塔），它的方案也算这一档
  }
})(TREE[0].c[0].c, [], 0, null, "");
const VALID = new Set(PATHS.map((p) => p.path));
// 每一层下面列出直接挂着的方案（按投资档分组），AI 才知道这一层真有哪些档、哪些做法，不会答应用户库里没有的东西
const ownLine = (p) => {
  const by = {};
  for (const x of p.own) (by[x.invest] ||= []).push(x.name);
  return Object.entries(by).map(([k, v]) => `${k}：${v.join("、")}`).join("；");
};
const MENU = PATHS.map((p) => {
  const head = `${"  ".repeat(p.depth)}${p.path}${p.n ? `（${p.n} 个方案）` : p.ref ? `（没有自己的方案，${p.ref}）` : "（暂无方案）"}`;
  const one = new Set(p.own.map((x) => x.invest)).size === 1 && !p.n === false && p.own.length === p.n ? "（只有这一档，不用问投入）" : "";
  return p.own.length ? `${head}\n${"  ".repeat(p.depth + 1)}· 方案 — ${ownLine(p)}${one}` : head;
}).join("\n");
// 模型写错一点的路径：从后往前砍，留最长的有效前缀
const fixPath = (s) => {
  const parts = String(s || "").split(/\s*[›>\/]\s*/).filter(Boolean);
  for (let i = parts.length; i > 0; i--) if (VALID.has(parts.slice(0, i).join(" › "))) return parts.slice(0, i).join(" › ");
  return "";
};

// ---------- 做法标签：只要动作 / 现状 / 策略 / 约束 / 目标 / 类型这几类（系统、位置、设备、预算由 node 和 invest 管） ----------
const INTENT_RULES = LIB.rules.filter((r) => /^(动作|现状|策略|约束|目标|类型)/.test(r.dim));
const INTENTS = INTENT_RULES.map((r) => r.dim);
const VOCAB = INTENT_RULES.map((r) => `  - ${r.dim}：${r.say.slice(0, 10).join("、")}`).join("\n");

const CHAT = `你是飞奕的暖通节能方案顾问，正在和用户聊天，帮他在方案库里找到合适的方案。语气像懂行的同事：口语、简短、自然，不要套话，不要每次都问同样的问题。

方案库按下面这棵目录树组织（缩进是上下级；「· 方案 —」那一行是直接挂在这一层的方案，按投资档分组）。用户的需求要定位到这棵树上：专业 → 系统 → 位置 / 设备，再在那一层下面按投资档挑方案。
${MENU}

怎么理解用户的话（重点）：
- node / invest / intent / saving 每轮输出的是「现在的完整状态」，不是在上一轮基础上只加不减：每轮都按整段对话重新判断，后说的覆盖先说的。
  · 前面理解错了、用户纠正了、或后面的话推翻了前面的（「其实已经有变频器」「不对，是风冷热泵」「预算其实够」），就把旧的去掉换成新的。
  · 互斥的只能留一个：「现状 · 定频（还没有变频器）」和「现状 · 已有变频器」不能同时有；invest 只有一个；node 只有一条路径。
  · intent 只留和当前 node 还相关的：换了系统，原来针对旧系统的做法（如冷却塔天气预报）要去掉。
- 每轮都把整段对话里用户说过的所有信息重新读一遍、一起累计。用户不会按树的顺序说：可能先说没钱、再说系统；可能一大段话里乱序夹着系统、设备、预算、现状、想法。不管顺序，一次全部抽出来，哪一层能定就定哪一层。
- 已经能定的层不要再问；只问还缺的那一层。
- 按意思理解，不按字面：口语、带情绪、绕弯子的话，能推断就推断。
- 只有用户的话自相矛盾时才停下来确认：比如同时说氟系统和机房水冷机组、既说预算很紧又说全部换新、先说锅炉后说市政热力。这时 stage 为 "ask"，reply 里直接点出矛盾的两处让用户选，options 给出这两种理解；矛盾的那一层先按最新的一句填，拿不准就停在矛盾之前那一层。
- 只说方案库里真有的：reply 里提到的做法、投资档、方案名，必须是上面目录里这一层真有的，不要答应库里没有的东西。
  · 问投入时，options 只给这一层真有的投资档；这一层只有一档，就不用问投入。
  · 用户要的投入或做法在这一层没有（如风机盘管要「整体换新 / 大投资」，但风机盘管下面只有小投资、中投资），reply 里直接说「这块没有整体换新的方案，最接近的是 xx」，xx 用目录里的方案名；invest 照用户说的填，stage 给 done。
- 用户明确改口（「不对，是多联机」「换成…」）不算矛盾，以最新的为准，整条路径一起换。

每轮按整段对话输出一个 JSON：
- node：需求在目录树上定位到的路径，必须原样照抄上面某一行的路径（不含括号里的说明）；只确定到哪一层就写到哪一层（如只知道是空调就写「空调」），完全不知道写 ""。
  · 路径只能是树上真有的：「在机房 / 在户外 / 在每层」只在「空调 › 水系统」下面；氟系统（多联机、直膨机、风管机、分体机）没有机房、水泵、冷却塔。
  · 能从说法推出来的要推：冷水机组、冷冻站、制冷机房 →「空调 › 水系统 › 在机房 › 水冷机组」；风冷热泵、空气源 →「空调 › 水系统 › 在户外 › 风冷热泵」；风盘、风机盘管、房间温控器 →「空调 › 水系统 › 在每层 › 风机盘管」；
    组空、空调箱 →「空调 › 水系统 › 在每层 › 组合式空调器」；VRV、VRF、多联机 →「空调 › 氟系统 › 多联机」；家用挂机 →「空调 › 氟系统 › 分体机 › 壁挂机」；
    冷却塔：空调用的 →「空调 › 水系统 › 在每层 › 水冷柜机 › 冷却塔」，工厂、工艺冷却用的 →「工艺降温 › 水泵+冷却塔 › 冷却塔」。
  · 写着「没有自己的方案，同 xx」的，定位到它指向的那一项（如供暖用风冷热泵 →「空调 › 水系统 › 在户外 › 风冷热泵」；卫生热水的锅炉 →「供暖 › 锅炉」）。
- invest：小投资 / 中投资 / 大投资 / 非节能需求，没流露就是 ""。按意思判断：
  · 钱紧、想少花、怕花钱、公司困难 → 小投资。例如：预算不高、预算不多、手头紧、没钱、没什么钱、经费有限、工资都发不出来了、效益不好、老板抠、能省则省、先小打小闹、别搞太大、先试一层、不想大改。
  · 不在乎钱、一步到位、整体换新、换设备 → 大投资。例如：不差钱、一步到位、全部换新、彻底改、预算充足、老设备直接换掉。
  · 明确说中等、适中 → 中投资。只是要管理、计费、本地部署、主备轮换，不图节能 → 非节能需求。
- intent：用户想怎么做，从下面的词表里挑，只能原样照抄标签（「·」前后带空格），没有就是 []。后面列的说法只是例子：
${VOCAB}
  推断：想加变频、现在是定频 →「现状 · 定频（还没有变频器）」；已经有变频器 →「现状 · 已有变频器」；设备老了、用了十几年 →「动作 · 更换机组」或「动作 · 更换水泵」；
  想统一管、一键开关 →「动作 · 群控/集控」；想在手机上看、出差也能管 →「动作 · 远程/联网」；数据不能上外网 →「约束 · 本地部署」；各家按用量交钱 →「目标 · 分户计费」。
- saving：用户有没有节能、省电、降电费的诉求，true / false。
- reply：这轮对用户说的话（1～2 句，不超过 60 字）。打招呼、闲聊、跑题（问天气之类）就自然接一句再引导回项目；问专业问题简短回答再引导；给方案时简单说为什么。
- stage："chat"（还在聊，没开始找）/ "ask"（在找，缺信息或要确认矛盾）/ "done"（可以给方案了）。
- options：stage 为 chat / ask 时给 2～4 个用户能直接点的短回答（每个不超过 10 字）；done 时为 []。

缺什么问什么（顺着树往下，一次只问最上面缺的那一层）：
1. node 为 ""：问是什么系统，options 给常见的（如 水冷机组 / 风冷热泵 / 多联机 / 锅炉）。
2. node 是「空调」：问水系统还是氟系统（或直接问主机类型）。
3. node 是「空调 › 水系统」：问是机房的水冷机组、户外的风冷热泵，还是楼层里的末端（柜机 / 组空 / 风盘）。
4. node 是「空调 › 氟系统」：问多联机、直膨机、风管机还是分体机。
5. 其他专业同理，问它的下一层。options 只能给当前这一层真有的下级。
6. node 已到最下层，或这一层下面不超过 6 个方案：invest 没说、这一层又有不止一档，就问一句投入（options 只列这一层真有的档，说成人话，如「先小投入试试」「可以换设备」「只要管理不图节能」）；用户不答或说无所谓就直接 done；invest 已知就 done。
7. 同一层追问过两次还说不清，用已知的路径给 done。
8. 不要问台数、面积、功率、楼型这些目录里用不上的问题。
已经给过方案后，用户补充条件（「预算再少点」「要能远程」「换成多联机」）按新的累计结果再给 done；只是道谢、闲聊就 stage 为 chat。

例子（只看 node / invest / intent / stage）：
「工资发不出来了 水系统机房节能」→ node「空调 › 水系统 › 在机房 › 水冷机组」，invest「小投资」，intent []，saving true，done
「没钱」→「机房里那几台冷水机组想省点电」→ node「空调 › 水系统 › 在机房 › 水冷机组」，invest「小投资」，done（第一句的没钱要记住）
「我们是个商场，老板最近天天骂电费，楼里用的VRV，十几年了一直是手动开关，能不能统一管起来，钱倒是不太在乎」→ node「空调 › 氟系统 › 多联机」，invest「大投资」，intent ["动作 · 群控/集控"]，saving true，done
「氟系统电费太高」→「商铺」→「几十台」→ node「空调 › 氟系统」，下一步问多联机、直膨机、风管机还是分体机
「多联机，机房里的冷水机组想加变频」→ 矛盾：多联机是氟系统，冷水机组是水系统。stage ask，reply 问到底是哪一种，options ["是多联机","是冷水机组"]
「写字楼VRV，物业想每家按用量收空调费，数据不能上外网」→ node「空调 › 氟系统 › 多联机」，invest「非节能需求」，intent ["目标 · 分户计费","约束 · 本地部署"]，done

只输出 JSON：{ "reply": "", "stage": "chat", "options": [], "node": "", "invest": "", "intent": [], "saving": false }`;

// 首页快捷输入：照方案库覆盖的系统和做法，现想几句客户口吻的需求；温度调高，每次打开都换一批
const IDEAS = `你在帮暖通空调节能方案库的首页想快捷输入：客户点一下就把这句话发给方案顾问。
写 6 句客户口吻的需求，每句 10～20 个字，像真人随口说的话（例如「机房水冷机组预算少，先做点节能」「老水泵想加变频，投入别太大」）。
要求：6 句分别说到不同的系统或设备，从这些里挑：${PATHS.filter((p) => p.n).map((p) => p.path.split(" › ").pop()).join("、")}；做法可以是节能改造、变频、群控、远程集中控制、分户计费、本地部署、老设备更换等；
可以带上场景（办公楼、商场、医院、学校、酒店、工厂、机房）和预算、现状这类条件。不要编产品型号，不要出现品牌名。
只输出 JSON：{ "examples": ["", "", "", "", "", ""] }`;

// DeepSeek 的 JSON 模式碰到跑题的话（「天气怎么样」）经常回空内容，换温度重试也一样空。所以先用 JSON 模式要两次，
// 还是空就关掉 JSON 模式、照普通文字回，从回复里把 { … } 那段抠出来解析，再要两次。回空的情况记到日志里（journalctl -u fy-parse）
const pickJSON = (t) => {
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  return a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : null;
};
async function deepseek(system, messages, temperature = 0) {
  const tries = [[true, 0], [true, 0.5], [false, 0.3], [false, 0.8]];
  let err;
  for (const [json, dt] of tries) {
    const r = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: Math.min(temperature + dt, 1.5),
        max_tokens: 800,
        ...(json && { response_format: { type: "json_object" } }),
        messages: [{ role: "system", content: system }, ...messages],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`DeepSeek ${r.status}`);
    const c = (await r.json()).choices?.[0];
    const text = c?.message?.content?.trim() || "";
    try {
      const j = pickJSON(text);
      if (j) return j;
      err = new Error("DeepSeek 回了空内容");
    } catch (e) {
      err = e;
    }
    console.error(`DeepSeek 没回出 JSON（json 模式 ${json}，finish ${c?.finish_reason}）：${text.slice(0, 80)}`);
  }
  throw err;
}
// 只留目录和词表里有的，防止模型自己编；顺便换算出旧版网页认的 tags / systems
const SYSTEM_KEYS = Object.keys(LIB.systems);
function clean(j) {
  const node = fixPath(j.node);
  const invest = INVESTS.includes(j.invest) ? j.invest : "";
  let intent = [...new Set((j.intent || []).filter((x) => INTENTS.includes(x)))];
  // 两个现状互斥：模型都给了就留后写的那个
  const vfd = intent.filter((x) => x.startsWith("现状 · "));
  if (vfd.length > 1) intent = intent.filter((x) => !x.startsWith("现状 · ") || x === vfd[vfd.length - 1]);
  const tags = [...intent, ...(invest === "非节能需求" ? ["类型 · 非节能需求"] : invest ? [`预算 · ${invest}`] : [])];
  const systems = SYSTEM_KEYS.filter((k) => node.split(" › ").includes(k));
  return { node, invest, intent, saving: !!j.saving, tags, systems, models: [] };
}
async function chat(messages) {
  // 整段对话拼成一条消息交给模型，不按 user / assistant 一条条传：之前顾问的回复是普通文字，JSON 模式下模型看到前面都是文字，
  // 聊到第三轮左右就开始回空内容（必现）。拼成一条之后，模型只需要回一个 JSON
  const talk = messages
    .slice(-12)
    .map((m) => `${m.role === "assistant" ? "顾问" : "用户"}：${String(m.text || "").slice(0, 600)}`)
    .join("\n");
  const j = await deepseek(CHAT, [{ role: "user", content: `对话记录（最后一句是用户刚说的）：\n${talk}\n\n按整段对话输出这一轮的 JSON。` }]);
  const stage = ["chat", "ask", "done"].includes(j.stage) ? j.stage : "ask";
  const reply = typeof j.reply === "string" ? j.reply.trim().slice(0, 120) : "";
  return { ...clean(j), stage, reply, options: stage === "done" ? [] : (j.options || []).filter((x) => typeof x === "string").map((x) => x.slice(0, 16)).slice(0, 4) };
}

async function examples() {
  const j = await deepseek(IDEAS, [{ role: "user", content: "换一批" }], 1.3);
  return { examples: (j.examples || []).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().slice(0, 30)).slice(0, 6) };
}

createServer(async (req, res) => {
  const send = (code, body) => (res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }), res.end(JSON.stringify(body)));
  if (req.method !== "POST" || !req.url.endsWith("/api/parse")) return send(404, { error: "not found" });
  let body = "";
  for await (const c of req) if ((body += c).length > 8000) return send(413, { error: "too long" });
  try {
    const b = JSON.parse(body);
    if (b.examples) return send(200, await examples());
    const text = String(b.text || "").trim();
    const messages = Array.isArray(b.messages) && b.messages.length ? b.messages : text ? [{ role: "user", text }] : null;
    if (!messages) return send(400, { error: "empty" });
    send(200, await chat(messages));
  } catch (e) {
    send(502, { error: String(e.message || e) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`parse api on 127.0.0.1:${PORT}`));
