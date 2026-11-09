// 自然语言找方案，分两步：
// ① 理解：把用户的话转成「标准格式」——从语义库 data/match-rules.json 的词表里挑出的标签（位置、专业、系统、设备、动作、现状、预算……）、
//    锁定的空调类型、提到的型号。有 AI 接口（server/parse.mjs，DeepSeek）就让 AI 转，没有或出错就用本地规则转（说到 say 里的词就打上那个标签）；
// ② 匹配：拿标准格式在浏览器本地给 78 个方案打分，打分照《方案库索引.html》的「智能找方案」：
//    标签命中（分类 / 方案名 / 投资档 / 设备）+ 原话的字面覆盖 + 字对相似度 + 型号精确命中；先在锁定的空调类型里比，比不出来再放开。
import LIB from "../../data/match-rules.json";
import { TREE, SCHEMES, NODE, PARENT, schemesUnder } from "./model.js";

const norm = (s) => String(s || "").toLowerCase().replace(/[\s，,。.、/／;；!！?？:：()（）「」"'“”]+/g, "");
const bigrams = (s) => {
  const t = norm(s), out = new Set();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
};
const RULES = LIB.rules.map((r) => ({ ...r, say: r.say.map(norm), hit: r.hit.map((x) => x.toLowerCase()) }));
const RULE = Object.fromEntries(RULES.map((r) => [r.dim, r]));
export const TAGS = RULES.map((r) => r.dim); // 标准格式的标签词表
export const SYSTEMS = Object.keys(LIB.systems); // 可锁定的空调类型
export const EXAMPLES = LIB.examples;

// 每个方案参与比对的文字
const crumbsOf = (l) => {
  const out = [];
  for (let p = PARENT[l]; p != null; p = PARENT[p]) out.unshift(NODE[p].t);
  return out;
};
const ITEMS = schemesUnder(TREE[0]).map((n) => {
  const s = SCHEMES[n.l] || { devices: [], notes: [] };
  const crumbs = crumbsOf(n.l).slice(2); // 去掉「产品方案 › 系统级」
  const devices = s.devices.map((d) => `${d.raw || d.name} ${d.name} ${d.use || ""}`).join(" ") + " " + s.notes.join(" ");
  const all = [...crumbs, n.t, s.invest, s.indicator, devices].join(" ");
  return {
    l: n.l,
    crumbs,
    f: { crumbs: crumbs.join(" ").toLowerCase(), name: n.t.toLowerCase(), invest: (s.invest || "").toLowerCase(), devices: devices.toLowerCase(), all: norm(all) },
    bg: bigrams(all),
    s,
  };
});

// ① 本地规则理解：标准格式 { tags, systems, models, saving }
export function parseLocal(text) {
  const q = norm(text);
  return {
    tags: RULES.filter((r) => r.say.some((k) => q.includes(k))).map((r) => r.dim),
    systems: SYSTEMS.filter((k) => LIB.systems[k].some((w) => q.includes(norm(w)))),
    models: [...new Set((q.match(/[a-z]{1,3}\d{1,3}[a-z]{0,2}/g) || []).filter((m) => m.length >= 3))],
    saving: LIB.generic.some((k) => q.includes(norm(k))) || /节能|省电|降耗/.test(q), // 有没有明确的节能诉求
  };
}
// AI 接口：返回同样的标准格式；只收词表里有的，超时 / 出错返回 null（调用方退回本地理解）
export async function parseAI(text, ms = 6000) {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch("api/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    return {
      tags: (j.tags || []).filter((x) => RULE[x]),
      systems: (j.systems || []).filter((x) => LIB.systems[x]),
      models: (j.models || []).map((m) => String(m).toLowerCase()),
      saving: !!j.saving,
    };
  } catch {
    return null;
  }
}

// 对话：整段对话交给 AI，返回累计的标准格式 + AI 的回复 { …std, stage, reply, options }；出错返回 null。
// nginx 那边请求体限 4KB：从最新一条往前留，超了就丢最早的
export async function chatAI(messages, ms = 9000) {
  const keep = [];
  let size = 20;
  for (const m of [...messages].reverse()) {
    const one = { role: m.role, text: String(m.text).slice(0, 150) };
    size += new TextEncoder().encode(JSON.stringify(one)).length + 1;
    if (size > 3800) break;
    keep.unshift(one);
  }
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch("api/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: keep }), signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    return {
      tags: (j.tags || []).filter((x) => RULE[x]),
      systems: (j.systems || []).filter((x) => LIB.systems[x]),
      models: (j.models || []).map((m) => String(m).toLowerCase()),
      saving: !!j.saving,
      stage: j.stage || "ask",
      reply: j.reply || "",
      options: j.options || [],
    };
  } catch {
    return null;
  }
}
// 没有 AI 时按整段对话累计标准格式：最新一句说了别的系统 / 设备（「换成多联机」），就用新的替换掉之前说的系统类信息
export function parseTalk(userLines) {
  let std = parseLocal("");
  for (const line of userLines) {
    const cur = parseLocal(line);
    const kind = (x) => /^(专业|系统|设备|场景|位置)/.test(x);
    const swap = cur.systems.length || cur.tags.some(kind);
    std = {
      tags: [...new Set([...(swap ? std.tags.filter((x) => !kind(x)) : std.tags), ...cur.tags])],
      systems: swap ? cur.systems : std.systems,
      models: [...new Set([...std.models, ...cur.models])],
      saving: std.saving || cur.saving,
    };
  }
  return std;
}

// 没有 AI 时的本地对话：先接住打招呼 / 闲聊 / 道谢，再看信息够不够（先问是什么系统，再问想做什么）。
// 返回 { stage, reply, options }，stage 同 AI：chat / ask / done
const KIND = /^(专业|系统|设备|场景|位置)/, DO = /^(动作|目标|策略|现状|约束)/;
const GREET = /^(你好|您好|hi|hello|嗨|哈喽|在吗|在不在)/i, THANKS = /^(谢谢|多谢|好的|好|ok|行|收到|明白)/i, WHO = /你是谁|你能做什么|怎么用|能干嘛|干什么的/;
const SYS_OPTS = ["水冷机组", "风冷热泵", "多联机", "冷却塔"], DO_OPTS = ["省电节能", "远程集中控制", "加变频", "分户计费"];
export function localTurn(std, last, asked, hadResult, prevStd) {
  const t = last.trim();
  const fresh = JSON.stringify(std) !== JSON.stringify(prevStd); // 这句话有没有带来新信息
  if (!fresh && (GREET.test(t) || WHO.test(t)))
    return { stage: "chat", reply: hadResult ? "还在呢。想换个条件，或者再看看别的系统？" : "你好，我是飞奕方案顾问。说说你的项目：什么空调系统、想解决什么问题，我帮你在方案库里挑。", options: hadResult ? ["预算再少点", "要能远程控制", "换个系统"] : SYS_OPTS };
  if (!fresh && THANKS.test(t)) return { stage: "chat", reply: "不客气，点上面的方案卡片能看 3D 演示和配置清单。还有别的项目也可以接着问。", options: [] };
  // 给出方案后用户点了快捷选项 / 补充了条件（哪怕和之前累计的重复），都按新条件重新推荐，不再说「没新条件」
  if (hadResult && (parseLocal(t).tags.length || /换一个|换个|别的|其他/.test(t))) return { stage: "done", reply: "", options: [] };
  if (!fresh && hadResult) return { stage: "chat", reply: "这句我没听出新的条件。可以说说预算、现在有没有变频器、要不要远程控制，我再帮你调整。", options: ["预算再少点", "要能远程控制", "已经有变频器"] };
  const hasKind = std.systems.length || std.tags.some((x) => KIND.test(x)), hasDo = std.saving || std.tags.some((x) => DO.test(x));
  if (asked < 2 && !hasKind) return { stage: "ask", reply: hasDo ? "明白。是什么系统？主机或设备是哪种？" : "说说是什么系统？主机或设备是哪种？", options: SYS_OPTS };
  if (asked < 2 && !hasDo) return { stage: "ask", reply: "主要想解决什么问题？", options: DO_OPTS };
  return { stage: "done", reply: "", options: [] };
}

// ② 按标准格式打分；text 是原话，只用来算字面覆盖、相似度（辅助分）
export function match(std, text) {
  if (!std || !(std.tags.length || std.systems.length || std.models.length || norm(text))) return { list: [], systems: [] };
  const q = norm(text), qbg = bigrams(q), qsize = qbg.size || 1;
  const hits = std.tags.map((d) => RULE[d]).filter(Boolean);
  const generic = std.saving && !hits.some((r) => !/^预算|^类型/.test(r.dim)); // 只说了要节能，没说具体做什么
  const score = (it) => {
    let v = 0;
    const why = [];
    for (const r of hits) {
      let w = 0;
      if (r.hit.some((t) => it.f.crumbs.includes(t))) w = r.w;
      else if (r.hit.some((t) => it.f.name.includes(t))) w = r.w * 1.15;
      else if (r.hit.some((t) => it.f.invest.includes(t))) w = r.w;
      else if (r.hit.some((t) => it.f.devices.includes(t))) w = r.w * 0.65;
      if (w) (v += w), why.push(r.dim);
    }
    let cover = 0;
    qbg.forEach((g) => it.f.all.includes(g) && cover++);
    v += (cover / qsize) * 12; // 字面覆盖只作辅助，权重高了层级文字长的方案会压过真正的动作方案
    let dice = 0;
    it.bg.forEach((g) => qbg.has(g) && dice++);
    v += it.bg.size ? (dice / (qsize + it.bg.size)) * 8 : 0;
    for (const m of std.models) if (it.f.all.includes(m)) (v += 8), why.push("型号 " + m.toUpperCase());
    if (generic) v += (it.s.metric ? 4 : 0) + (it.s.invest === "小投资" ? 2.5 : 0);
    if (std.saving && it.s.invest === "非节能需求") v -= 6; // 明确要节能时，非节能需求类往后排
    return { l: it.l, score: v, why: [...new Set(why)], crumbs: it.crumbs };
  };
  const run = (list) => {
    const all = list.map(score).filter((x) => x.score > 0.6).sort((a, b) => b.score - a.score || a.l - b.l);
    if (!all.length) return [];
    const top = all[0].score;
    return all.filter((x) => x.score >= Math.max(1.5, top * 0.28)).slice(0, 12).map((x) => ({ ...x, pct: Math.max(8, Math.round((x.score / top) * 100)) }));
  };
  const inType = std.systems.length ? ITEMS.filter((it) => std.systems.some((k) => it.crumbs.includes(k))) : [];
  const res = (inType.length && run(inType)) || [];
  return { list: res.length ? res : run(ITEMS), systems: res.length ? std.systems : [] };
}
