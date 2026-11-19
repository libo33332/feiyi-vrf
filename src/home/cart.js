// 交付清单（2026-11-13 前叫配置清单）的计算（和界面无关），首页方案详情右栏的交付清单（Cart.jsx）用。
// 数量按原文的配套规则算（「每2台水泵一个」= 水泵台数 ÷ 2 向上取整），也可以手动改。
// 单价不在网页里（2026-11-11 起，免得谁都能在网页文件里看到全部价格）：登录后由接口按账号折扣算好给过来（auth.js 的 usePrices），这里只拿来乘。
//   data/prices.json 是模拟价，只在接口第一次启动时导入服务器的数据库，网页不再引它。
import { SCHEMES, rateOf, selfRateOf, installationEquipmentOf } from "./model.js";
import { SCENE_SCALES, minimumSceneScale } from '../../data/scene-scales.js';

export { rateOf, selfRateOf };

// 配套规则 → { base: 按什么算（"" 表示每个项目固定 1）, per: 每几个配一个 }
export function parseRule(text) {
  const t = (text || "").replace(/^.*[，,]/, "").replace(/（.*?）|\(.*?\)/g, "").trim(); // 「集中摆放使用，每4个外机系统一个」取逗号后面
  if (!t || /^每个项目一套$|计量总电量|单独计费版|项目一个$/.test(t)) return { base: "", per: 1 };
  if (/^每(个|台)一(个|套)$/.test(t)) return { base: "主机", per: 1 }; // 「WTEE（每台一个）」：原文指每台机组
  let m = t.match(/^每个项目每(\d+)个点/);
  if (m) return { base: "点位数", per: +m[1] };
  m = !/^常用/.test(t) && t.match(/^每(\d*)(?:个|台)?(.+?)(?:装)?(?:一个|一套|对应一个)/) || t.match(/^(?:接内机电脑板|内机插头套插|柜机内部)?每(\d*)(?:个|台)?(.+?)一个/);
  if (m) return { base: m[2].replace(/^典型/, "典型").replace(/^(冷机|机组)$/, "主机"), per: +(m[1] || 1) };
  m = t.match(/^(常用.+?)(?:对应)?一个|^(原.+?)对位替换/);
  if (m) return { base: m[1] || m[2], per: 1 };
  return { base: "", per: 1 };
}
export const UNIT = (base) => (/点/.test(base) ? "个" : /系统|项目|分区|房间|区域|会议室|支管|组空|BA|温控器/.test(base) ? "个" : "台");

// 方案（原文行号 l）的清单：原文把用量写进设备名括号里的（「电动阀（每台一个）」），用括号里的当规则
// 「进回水温度+变送器 · 每个水系统一套」按支算：一套 = 进水、回水各 1 支，数量 ×2（2026-11-11 用户：和 3D 里画的、标的一致）
const SETS = [[/^进回水温度/, 2, "进、回水各 1 支"]];
// 一行清单。calc（只有 ways 里的设备写）：{ n } 固定个数、{ base, per } 每几个配一个、{ max: [[按什么, 每几个], …] } 取最多的那个；不写就按配套规则的文字算
// wayKey：有两种装法的方案，手动改的数按装法分开记（key 是价格键，mk 是手动数量的键）
function itemOf(d, wayKey, line) {
  const rule = d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1] || "";
  const [, mult = 1, tip = ""] = SETS.find(([re]) => re.test(d.raw || d.name)) ?? [];
  const c = d.calc;
  const calc = !c ? parseRule(rule) : c.max ? { base: "", per: 1, max: c.max } : c.base ? { base: c.base, per: c.per || 1 } : { base: "", per: 1, fix: c.n ?? 1 };
  if (Number(line) === 59 && calc.base === "阀门") calc.base = "分区支管";
  if (Number(line) === 221 && calc.base === "原风机") calc.base = "风机";
  if (Number(line) === 206 && /比例.*阀/.test(d.raw || d.name)) {
    calc.base = '阀门';
    calc.per = 1;
  }
  const key = d.origin ? `installation:${d.name}` : d.id || d.priceKey || d.name;
  return { ...d, key, mk: wayKey ? `${wayKey}:${key}` : key, way: wayKey || "", rule, ...calc, mult, tip: d.tip || tip };
}
// way：第几种装法（0 起；没有 ways 的方案不管它）。bases 是两种装法合起来的项目规模，换装法时左边填的数不变
// pick：选型第几个（0 起，默认 0；12、24 两条的室内温度计，data/index-tree.json 的 pick）：清单里 of 那一行换成选中的产品，配套规则、算法照原来那行
export const pickOf = (l) => SCHEMES[l]?.pick || null;
const swap = (devices, pk, i) => {
  const o = pk?.opts[Math.max(0, Math.min(i, pk.opts.length - 1))];
  return o ? devices.map((d) => (d.raw === pk.of ? { ...o.dev, use: d.use, calc: d.calc } : d)) : devices;
};
export function cartOf(l, way = 0, pick = 0) {
  const s = SCHEMES[l];
  const ways = s?.ways || null;
  const w = ways ? ways[Math.max(0, Math.min(way, ways.length - 1))] : null;
  const equipment = installationEquipmentOf(l);
  const items = [...swap(w ? w.devices : s?.devices || [], s?.pick, pick), ...equipment].map((device) => itemOf(device, w?.key, l));
  const all = ways ? ways.flatMap((way) => [...way.devices, ...equipment].map((device) => itemOf(device, way.key, l))) : items;
  const bases = [...new Set([...(SCENE_SCALES[l] ?? []).map(spec => spec.name), ...all.flatMap((x) => [x.base, ...(x.max || []).map(([b]) => b)]).filter(Boolean)])];
  return { scheme: s, items, notes: s?.notes || [], bases, ways };
}
// 项目规模默认值：点位数默认 800，其余默认 1
export const scaleOf = (scale, b) => scale[b] ?? (/点/.test(b) ? 800 : 1);
export const autoQty = (x, scale) =>
  (x.max ? Math.max(...x.max.map(([b, per]) => Math.ceil(scaleOf(scale, b) / per))) : x.base ? Math.ceil(scaleOf(scale, x.base) / x.per) : (x.fix ?? 1)) * (x.mult || 1);
// 价格键 key：对上产品库的用产品库型号（和产品库卡片、产品详情页同一个价），对不上的用原文设备名；后台「价格」按同一套键列
export const priceOf = (x, prices) => prices?.[x.key];
// 方案库配置清单里每个价格键：显示的名字、图、方案原文的写法、用在哪几条方案（后台价格表用，第一次用到才算）
let uses = null;
export function priceUses() {
  if (uses) return uses;
  uses = {};
  for (const l of Object.keys(SCHEMES))
    for (const x of (SCHEMES[l].ways || [null]).flatMap((_, i) => (SCHEMES[l].pick?.opts || [null]).flatMap((_, k) => cartOf(l, i, k).items))) { // 有两种装法的两套都算上（开关电源、空气开关、云平台这些只在 ways 里）；选型的每一种也都算上
      const u = (uses[x.key] ??= { name: x.name, img: x.img, raws: new Set(), schemes: new Set() });
      u.raws.add((x.raw || x.name).replace(/[（(].*$/, "").trim());
      u.schemes.add(l);
    }
  return uses;
}
export const totalOf = (items, qty, prices) => items.reduce((a, x) => a + qty(x) * (priceOf(x, prices) || 0), 0);

// 填过的项目规模、手动改过的数量，按方案记在本次浏览里（sessionStorage）：去看了 3D 再回来、换个方案再回来，数还在；关掉浏览器就清掉
// 键名带 v2（11-11）：之前记下的手动数量可能和项目规模对不上（改数量后再改规模不会重算的旧写法），换个键名一次清掉
const KEY = (l) => `bbx-cart:v2:${l}`;
// 打开一条方案时「项目规模」先填什么（2026-11-14 合并 10 号风管机方案库时按 PR #50 的说明加；没列到的照旧：点位数 800、其余 1）：
//   点位数：按这一条的配套规则「每个项目每 N 个点一个」填 N，一打开正好配 1 个（FQ11 每 800 点还是 800；FQ12 每 200 点填 200，现在是 228、309 两条）
//   主备机轮换（306、309）：至少 2 台风管机才谈得上轮换，3D 配套数量也从 2 台起，右边跟它一致
//   01 方案库小投资四条（8、12、18、24，2026-11-16 第二轮互查）：3D ①～④ 演示的是 2 台主机（1#、2#）、冷冻泵 1#、2#、3F / 4F 两间客房，
//     ⑤ 配套数量也从这些数起（exhibits/new-build/plans/a1～a4.js 的 calc def）；右边原来默认 1，发进 3D 以后小卡写「W01P × 1」、⑤ 只画 1 台泵，和演示对不上，所以右边跟 3D 一样
const START = { 8: { 主机: 2 }, 12: { 主机: 2, 典型房间: 2 }, 18: { 水泵: 2 }, 24: { 主机: 2, 典型房间: 2, 水泵: 2 }, 242: { 房间: 4 }, 306: { 风管机: 2 }, 309: { 风管机: 2 } };
export function startOf(l) {
  const d = { ...START[l] };
  for (const x of cartOf(l).items) if (/点/.test(x.base)) d[x.base] = Math.min(d[x.base] ?? Infinity, x.per);
  return d;
}
export function loadCart(l) {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY(l)) || "{}");
    const scale = { ...startOf(l), ...v.scale };
    for (const spec of SCENE_SCALES[l] ?? []) scale[spec.name] = Math.max(minimumSceneScale(l, spec.name, scale), Math.min(spec.max, Math.round(Number(scale[spec.name]) || spec.def)));
    const linked = new Set(cartOf(l, v.way ?? 0, v.pick ?? 0).items.filter(item => SCENE_SCALES[l]?.some(spec => spec.name === item.base)).map(item => item.mk));
    const manual = Object.fromEntries(Object.entries(v.manual || {}).filter(([key]) => !linked.has(key)));
    return { scale, manual, way: Number.isInteger(v.way) ? v.way : 0, pick: Number.isInteger(v.pick) ? v.pick : 0 };
  } catch {
    return { scale: startOf(l), manual: {}, way: 0, pick: 0 };
  }
}
export function saveCart(l, { scale, manual, way = 0, pick = 0 }) {
  try {
    sessionStorage.setItem(KEY(l), JSON.stringify({ scale, manual, way, pick }));
  } catch {
    /* 隐私模式等存不了：只是回来时数不在了，不影响计算 */
  }
}
