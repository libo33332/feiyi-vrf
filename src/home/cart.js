// 配置清单的计算（和界面无关），首页方案详情右栏的配置清单（Cart.jsx）用。
// 数量按原文的配套规则算（「每2台水泵一个」= 水泵台数 ÷ 2 向上取整），也可以手动改。
// 单价不在网页里（2026-11-11 起，免得谁都能在网页文件里看到全部价格）：登录后由接口按账号折扣算好给过来（auth.js 的 usePrices），这里只拿来乘。
//   data/prices.json 是模拟价，只在接口第一次启动时导入服务器的数据库，网页不再引它。
import { SCHEMES, rateOf, selfRateOf } from "./model.js";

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
export const yuan = (v) => "¥" + v.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

// 方案（原文行号 l）的清单：原文把用量写进设备名括号里的（「电动阀（每台一个）」），用括号里的当规则
// 「进回水温度+变送器 · 每个水系统一套」按支算：一套 = 进水、回水各 1 支，数量 ×2（2026-11-11 用户：和 3D 里画的、标的一致）
const SETS = [[/^进回水温度/, 2, "进、回水各 1 支"]];
export function cartOf(l) {
  const s = SCHEMES[l];
  const items = (s?.devices || []).map((d) => {
    const rule = d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1] || "";
    const [, mult = 1, tip = ""] = SETS.find(([re]) => re.test(d.raw || d.name)) ?? [];
    return { ...d, key: d.id || d.name, rule, ...parseRule(rule), mult, tip };
  });
  return { scheme: s, items, notes: s?.notes || [], bases: [...new Set(items.map((x) => x.base).filter(Boolean))] };
}
// 项目规模默认值：点位数默认 800，其余默认 1
export const scaleOf = (scale, b) => scale[b] ?? (/点/.test(b) ? 800 : 1);
export const autoQty = (x, scale) => (x.base ? Math.ceil(scaleOf(scale, x.base) / x.per) : 1) * (x.mult || 1);
// 价格键 key：对上产品库的用产品库型号（和产品库卡片、产品详情页同一个价），对不上的用原文设备名；后台「价格」按同一套键列
export const priceOf = (x, prices) => prices?.[x.key];
// 方案库配置清单里每个价格键：显示的名字、图、方案原文的写法、用在哪几条方案（后台价格表用，第一次用到才算）
let uses = null;
export function priceUses() {
  if (uses) return uses;
  uses = {};
  for (const l of Object.keys(SCHEMES))
    for (const x of cartOf(l).items) {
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
const START = { 306: { 风管机: 2 }, 309: { 风管机: 2 } };
export function startOf(l) {
  const d = { ...START[l] };
  for (const x of cartOf(l).items) if (/点/.test(x.base)) d[x.base] = Math.min(d[x.base] ?? Infinity, x.per);
  return d;
}
export function loadCart(l) {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY(l)) || "{}");
    return { scale: { ...startOf(l), ...v.scale }, manual: v.manual || {} };
  } catch {
    return { scale: startOf(l), manual: {} };
  }
}
export function saveCart(l, { scale, manual }) {
  try {
    sessionStorage.setItem(KEY(l), JSON.stringify({ scale, manual }));
  } catch {
    /* 隐私模式等存不了：只是回来时数不在了，不影响计算 */
  }
}
