// 配置清单的计算（和界面无关）：首页方案库右栏（Cart.jsx）、从方案库跳进场景后场景页右边（app/ui/PlanCart.tsx）共用这一份。
// 数量按原文的配套规则算（「每2台水泵一个」= 水泵台数 ÷ 2 向上取整），也可以手动改；单价只读，来自 data/prices.json（现在是模拟价）。
import { SCHEMES, rateOf } from "./model.js";
import PRICES from "../../data/prices.json"; // 模拟单价，见文件里的说明

export { rateOf };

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
export function cartOf(l) {
  const s = SCHEMES[l];
  const items = (s?.devices || []).map((d) => {
    const rule = d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1] || "";
    return { ...d, key: d.id || d.name, rule, ...parseRule(rule) };
  });
  return { scheme: s, items, notes: s?.notes || [], bases: [...new Set(items.map((x) => x.base).filter(Boolean))] };
}
// 项目规模默认值：点位数默认 800，其余默认 1
export const scaleOf = (scale, b) => scale[b] ?? (/点/.test(b) ? 800 : 1);
export const autoQty = (x, scale) => (x.base ? Math.ceil(scaleOf(scale, x.base) / x.per) : 1);
export const priceOf = (x) => PRICES[x.key];
export const totalOf = (items, qty) => items.reduce((a, x) => a + qty(x) * (priceOf(x) || 0), 0);

// 填过的项目规模、手动改过的数量，按方案记在本次浏览里（sessionStorage）：从方案库跳进场景，场景页的配置清单接着用；关掉浏览器就清掉
const KEY = (l) => `bbx-cart:${l}`;
export function loadCart(l) {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY(l)) || "{}");
    return { scale: v.scale || {}, manual: v.manual || {} };
  } catch {
    return { scale: {}, manual: {} };
  }
}
export function saveCart(l, { scale, manual }) {
  try {
    sessionStorage.setItem(KEY(l), JSON.stringify({ scale, manual }));
  } catch {
    /* 隐私模式等存不了：只是不能带进场景，不影响计算 */
  }
}
