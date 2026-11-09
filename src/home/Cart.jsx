// 每个方案的配置计算器（像购物车），页面右栏：上面填项目规模（主机几台、水泵几台……），中间是配套清单（图、名称、配套规则、数量），下面是合计。
// 数量按原文的配套规则算（「每2台水泵一个」= 水泵台数 ÷ 2 向上取整），也可以手动改；单价先用 data/prices.json 的模拟价，
// 页面上手动改的单价只存在这台电脑的浏览器里（localStorage），优先于模拟价；同一个产品在所有方案里共用一个单价。
import { useEffect, useMemo, useState } from "react";
import { SCHEMES } from "./model.js";
import PRICES from "../../data/prices.json"; // 模拟单价，见文件里的说明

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
const UNIT = (base) => (/点/.test(base) ? "个" : /系统|项目|分区|房间|区域|会议室|支管|组空|BA|温控器/.test(base) ? "个" : "台");

const load = () => {
  try {
    return JSON.parse(localStorage.sxPrice || "{}");
  } catch {
    return {};
  }
};
const yuan = (v) => "¥" + v.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

export default function Cart({ l }) {
  const s = SCHEMES[l];
  // 清单：原文把用量写进设备名括号里的（「电动阀（每台一个）」），用括号里的当规则
  const items = useMemo(
    () => (s?.devices || []).map((d, i) => ({ ...d, key: d.id || d.name, rule: d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1] || "", ...parseRule(d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1]) })),
    [l],
  );
  const bases = [...new Set(items.map((x) => x.base).filter(Boolean))];
  const [scale, setScale] = useState({});
  const [manual, setManual] = useState({});
  const [price, setPrice] = useState(load);
  useEffect(() => (setScale({}), setManual({})), [l]); // 换方案：规模和手动数量重来，单价保留
  useEffect(() => {
    try {
      localStorage.sxPrice = JSON.stringify(price);
    } catch {}
  }, [price]);
  if (!items.length && !s?.notes.length)
    return (
      <div className="cx-cart">
        <div className="cx-head"><b>配置清单</b></div>
        <p className="cx-none">原文未列配套设备</p>
      </div>
    );

  const valOf = (b) => scale[b] ?? (/点/.test(b) ? 800 : 1);
  const auto = (x) => (x.base ? Math.ceil(valOf(x.base) / x.per) : 1);
  const qty = (x) => manual[x.key] ?? auto(x);
  const unit = (x) => price[x.key] ?? PRICES[x.key];
  const priced = items.filter((x) => unit(x) > 0);
  const total = priced.reduce((a, x) => a + qty(x) * unit(x), 0);
  const count = items.reduce((a, x) => a + qty(x), 0);
  const num = (v, min = 0) => Math.max(min, Math.round(+v || 0));

  return (
    <div className="cx-cart">
      <div className="cx-head">
        <b>配置清单</b>
        <small>按配套规则算数量，可手动改</small>
      </div>
      {bases.length > 0 && (
        <div className="cx-scale">
          {bases.map((b) => (
            <label key={b}>
              <span>{b}</span>
              <input type="number" min="1" value={valOf(b)} onChange={(e) => setScale({ ...scale, [b]: num(e.target.value, 1) })} />
              <i>{UNIT(b)}</i>
            </label>
          ))}
        </div>
      )}
      <ul className="cx-list">
        {items.map((x) => {
          const Img = x.id ? "a" : "span";
          return (
            <li key={x.key}>
              <Img className="cx-img" {...(x.id && { href: `products/?id=${encodeURIComponent(x.id)}`, title: `查看 ${x.id} 详情` })}>
                {x.img && <img src={x.img} alt="" />}
              </Img>
              <div className="cx-info">
                <b>{x.name}</b>
                <small>{x.rule || "按项目配置"}</small>
                <label className="cx-price">
                  单价 ¥<input type="number" min="0" placeholder={PRICES[x.key] ?? "未填"} value={price[x.key] ?? PRICES[x.key] ?? ""} onChange={(e) => setPrice({ ...price, [x.key]: e.target.value === "" ? undefined : Math.max(0, +e.target.value) })} />
                </label>
              </div>
              <div className="cx-qty">
                <button type="button" onClick={() => setManual({ ...manual, [x.key]: Math.max(0, qty(x) - 1) })}>−</button>
                <input type="number" min="0" value={qty(x)} onChange={(e) => setManual({ ...manual, [x.key]: num(e.target.value) })} />
                <button type="button" onClick={() => setManual({ ...manual, [x.key]: qty(x) + 1 })}>+</button>
              </div>
            </li>
          );
        })}
      </ul>
      {s.notes.map((t, i) => (
        <p key={i} className="cx-note">{t}</p>
      ))}
      <div className="cx-foot">
        <span>共 {count} 件{priced.length < items.length ? `，${items.length - priced.length} 项未填单价` : ""} · 模拟价</span>
        <span>
          合计 <b>{yuan(total)}</b>
        </span>
      </div>
    </div>
  );
}
