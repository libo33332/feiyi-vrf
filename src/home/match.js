// 自然语言找方案，分两步：
// ① 理解：全部交给 AI（server/parse.mjs，DeepSeek），把整段对话转成「标准格式」{ node, invest, intent, saving }：
//    node 是沿《方案库索引》目录树定位到的分类路径（「空调 › 水系统 › 在机房 › 水冷机组」），invest 是投资档，intent 是想怎么做的标签。
//    不用本地关键词，AI 不通就提示重试；
// ② 匹配：只看 node 下面的方案（「同冷」这类没有自己方案的，换到它指向的那一项）→ 去掉和现状冲突的 → 按 intent 命中、投资档、节能率排先后。
import LIB from "../../data/match-rules.json";
import { apiUrl } from "../../app/base.ts";
import { TREE, SCHEMES, NODE, schemesUnder, rateOf } from "./model.js";

const RULE = Object.fromEntries(LIB.rules.map((r) => [r.dim, { ...r, hit: r.hit.map((x) => x.toLowerCase()) }]));
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求"];

// 分类路径 → 原文行号，和 server/parse.mjs 的 PATHS 同一个算法（去掉「产品方案 › 系统级」；投资档不占一层）
const SKIP = ["scheme", "ref", "pending", "invest"];
export const PATH_OF = {}; // 行号 → 路径
const NODE_OF = {}; // 路径 → 行号（同一条路径出现在几个投资档下面时，几个行号都记上）
(function walk(ns, up) {
  for (const n of ns) {
    if (n.k === "invest") walk(n.c || [], up);
    if (SKIP.includes(n.k)) continue;
    const path = [...up, n.t].join(" › ");
    PATH_OF[n.l] = path;
    (NODE_OF[path] ||= []).push(n.l);
    walk(n.c || [], [...up, n.t]);
  }
})(TREE[0].c[0].c, []);

// 某条路径下面的全部方案；没有自己方案的（「同冷」「同供暖」「同冷却塔风机」），换到同名或指向的那一项
function schemesAt(path) {
  const got = (p) => (NODE_OF[p] || []).flatMap((l) => schemesUnder(NODE[l]));
  let list = got(path);
  if (list.length) return list;
  const name = path.split(" › ").pop();
  const alias = { 风冷热泵: "空调 › 水系统 › 在户外 › 风冷热泵", 锅炉: "供暖 › 锅炉", 通风: "空调 › 水系统 › 在每层 › 水冷柜机 › 冷却塔", 低温冷站: "空调 › 水系统 › 在机房 › 水冷机组" };
  if (alias[name]) return got(alias[name]);
  const same = Object.keys(NODE_OF).find((p) => p !== path && p.split(" › ").pop() === name && got(p).length);
  if (same) return got(same);
  // 还是没有：往上一层找
  const up = path.split(" › ").slice(0, -1).join(" › ");
  return up ? schemesAt(up) : [];
}

// 每个方案参与 intent 比对的文字：方案名、配套产品、说明
const TEXT = Object.fromEntries(
  schemesUnder(TREE[0]).map((n) => {
    const s = SCHEMES[n.l] || { devices: [], notes: [] };
    return [n.l, { name: n.t.toLowerCase(), rest: (s.devices.map((d) => `${d.raw || d.name} ${d.name} ${d.use || ""}`).join(" ") + " " + s.notes.join(" ")).toLowerCase(), invest: s.invest || "" }];
  })
);

// 对话：整段对话交给 AI，返回累计的标准格式 + AI 的回复 { node, invest, intent, saving, stage, reply, options }；出错返回 null。
// nginx 那边请求体限 4KB：从最新一条往前留，超了就丢最早的
export async function chatAI(messages, ms = 35000) {
  const keep = [];
  let size = 20;
  for (const m of [...messages].reverse()) {
    const one = { role: m.role, text: String(m.text).slice(0, 600) };
    size += new TextEncoder().encode(JSON.stringify(one)).length + 1;
    if (size > 3800) break;
    keep.unshift(one);
  }
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(apiUrl("parse"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: keep }), signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    return {
      node: NODE_OF[j.node] ? j.node : "",
      invest: INVESTS.includes(j.invest) ? j.invest : "",
      intent: (j.intent || []).filter((x) => RULE[x]),
      saving: !!j.saving,
      stage: j.stage || "ask",
      reply: j.reply || "",
      options: j.options || [],
    };
  } catch {
    return null;
  }
}
// 首页快捷输入：每次都让 AI 现想 6 句（server/parse.mjs 的 examples），不用预制的；出错返回 []，首页就不显示快捷输入
export async function examplesAI(ms = 9000) {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(apiUrl("parse"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ examples: true }), signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return [];
    return ((await r.json()).examples || []).filter((x) => typeof x === "string").slice(0, 6);
  } catch {
    return [];
  }
}
// ② 匹配：返回 { list: [{ l, score, off }] }，第一个是推荐，后面是同一个分类下的其他方案；off 是不在用户说的投资档里
// 现状是前提，和它冲突的方案直接去掉：没有变频器就不推「已有变频器」的；已经有变频器就不推「定频加变频器」的
const NEEDS_VFD = /已有变频/, ADDS_VFD = /定频.*加变频|增加变频/;
export function match(std) {
  if (!std?.node) return { list: [] };
  let pool = schemesAt(std.node);
  if (std.intent.includes("现状 · 定频（还没有变频器）")) pool = pool.filter((n) => !NEEDS_VFD.test(n.t));
  if (std.intent.includes("现状 · 已有变频器")) pool = pool.filter((n) => !ADDS_VFD.test(n.t));
  const hits = std.intent.map((d) => RULE[d]).filter(Boolean);
  const scored = pool.map((n) => {
    const t = TEXT[n.l];
    let v = 0;
    for (const r of hits) v += r.hit.some((h) => t.name.includes(h)) ? 10 : r.hit.some((h) => t.rest.includes(h)) ? 6 : 0;
    // 投资档不硬筛：同档加分；做法对得上的跨档方案（想加变频、小投资里没有）还能排上来，卡片上标出投资档
    const off = !!std.invest && t.invest !== "未标注" && t.invest !== std.invest;
    if (std.invest) v += off ? -6 : 8; // 跨档的要做法对上两条以上才排到同档前面
    if (std.saving && t.invest === "非节能需求" && std.invest !== "非节能需求") v -= 8; // 要节能时，非节能需求类往后排
    v += (parseFloat(rateOf(n.l)) || 0) / 10; // 同分时节能率高的在前
    return { l: n.l, score: v, off };
  });
  return { list: scored.sort((a, b) => b.score - a.score || a.l - b.l) };
}
