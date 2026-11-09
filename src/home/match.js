// 自然语言找方案：按 data/match-rules.json 的语义库在浏览器本地打分，不联网。
// 打分照《方案库索引.html》的「智能找方案」：规则命中（分类 / 方案名 / 投资档 / 设备）+ 字面覆盖 + 字对相似度 + 型号精确命中；
// 先定空调类型（说了「多联机」就只在氟系统里比），比不出来再放开。
import LIB from "../../data/match-rules.json";
import { TREE, SCHEMES, NODE, PARENT, schemesUnder } from "./model.js";

const norm = (s) => String(s || "").toLowerCase().replace(/[\s，,。.、/／;；!！?？:：()（）「」"'“”]+/g, "");
const bigrams = (s) => {
  const t = norm(s), out = new Set();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
};
const RULES = LIB.rules.map((r) => ({ ...r, say: r.say.map(norm), hit: r.hit.map((x) => x.toLowerCase()) }));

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

export const EXAMPLES = LIB.examples;

export function match(query) {
  const q = norm(query);
  if (!q) return { list: [], systems: [], dims: [] };
  const qbg = bigrams(q), qsize = qbg.size || 1;
  const hits = RULES.filter((r) => r.say.some((k) => q.includes(k)));
  const generic = LIB.generic.some((k) => q.includes(norm(k)));
  const models = (q.match(/[a-z]{1,3}\d{1,3}[a-z]{0,2}/g) || []).filter((m) => m.length >= 3);
  // 先定空调类型
  const systems = Object.entries(LIB.systems).filter(([, ws]) => ws.some((w) => q.includes(norm(w)))).map(([k]) => k);
  const score = (it) => {
    let v = 0;
    const why = [];
    for (const r of hits) {
      let w = 0, where = "";
      if (r.hit.some((t) => it.f.crumbs.includes(t))) (w = r.w), (where = "分类");
      else if (r.hit.some((t) => it.f.name.includes(t))) (w = r.w * 1.15), (where = "方案名");
      else if (r.hit.some((t) => it.f.invest.includes(t))) (w = r.w), (where = "投资档");
      else if (r.hit.some((t) => it.f.devices.includes(t))) (w = r.w * 0.65), (where = "配套");
      if (w) (v += w), why.push(r.dim);
    }
    let cover = 0;
    qbg.forEach((g) => it.f.all.includes(g) && cover++);
    v += (cover / qsize) * 12; // 字面覆盖只作辅助，权重高了层级文字长的方案会压过真正的动作方案
    let dice = 0;
    it.bg.forEach((g) => qbg.has(g) && dice++);
    v += it.bg.size ? (dice / (qsize + it.bg.size)) * 8 : 0;
    for (const m of models) if (it.f.all.includes(m)) (v += 8), why.push("型号 " + m.toUpperCase());
    if (generic) (v += (it.s.metric ? 4 : 0) + (it.s.invest === "小投资" ? 2.5 : 0)), why.push("通用节能诉求");
    if (/节能|省电|降耗|省能耗|省电费/.test(q) && it.s.invest === "非节能需求") v -= 6; // 明确要节能时，非节能需求类往后排
    return { l: it.l, score: v, why: [...new Set(why)], crumbs: it.crumbs };
  };
  const run = (list) => {
    const all = list.map(score).filter((x) => x.score > 0.6).sort((a, b) => b.score - a.score || a.l - b.l);
    if (!all.length) return [];
    const top = all[0].score;
    return all.filter((x) => x.score >= Math.max(1.5, top * 0.28)).slice(0, 12).map((x) => ({ ...x, pct: Math.max(8, Math.round((x.score / top) * 100)) }));
  };
  const inType = systems.length ? ITEMS.filter((it) => systems.some((k) => it.crumbs.includes(k) || it.f.crumbs.includes(k.toLowerCase()))) : [];
  const res = (inType.length && run(inType)) || [];
  return { list: res.length ? res : run(ITEMS), systems: res.length ? systems : [], dims: [...new Set(hits.map((r) => r.dim))] };
}
