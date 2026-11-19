// 方案库第 2 条「主机 + 室内温度计」（第 5 条以后要用也可以）的客房温度计二选一（2026-11-18 晚照 01 第 2 条 plans/a2-rooms.js 写的精简版，03 自己一份，不 import 01 的文件）。
// 01 用户 11-16 定：室内温度计可以选「4G温湿度（插电）」或「4G低功耗温湿度（电池）」，最终选哪种交付清单放哪种；11-17 要两种都摆出来、墙上一张对比卡选；
//   11-18 对比卡每列三行「条件：/ 优点：/ 适合：」，名字和内容同一行（标准第 9 条）。
// 和 01 不一样的地方：
//   - 默认是插电款（opts 第 0 个）：03 原文第 92 行、首页交付清单写的都是「4G温湿度」，默认跟它走，3D 和首页右边清单对得上；电池款是可选的（01 默认电池款）。
//     首页 data/index-tree.json 这条没有 pick，在 3D 里切成电池款，首页清单不会跟着换（要主理人在 index-tree.json 给 92 加 pick，见回报待定）。
//   - 03 客房的插电款原来就是插座正上方一台（lib-ac.js 的 ROOMS：后墙离地 1.5 m、下面 1.04 m 一个 220V 插座插适配器），位置不动；
//     电池款摆在它左边 0.42 m、同一高度，对比卡挂在两台上方那块空白墙上（两列正对两台：左电池款、右插电款）。
//   - 1F、2F 两间典型客房（第 2 条原来就是这两间）。
// 对比卡的字照 01 的 CARD_COLS（依据写在 01 那边：电池款约 2 年一换是 01 用户原话，插电款 220V 适配器是 11-10 用户口径）。
// 选中的放在 LIB.pick（plan-library.js 的 usePick），'wired' / 'battery'。
import { THREE } from "../kit/exhibit-kit.js";
import { loc, ROOM } from "./loc-tag.js";

export const SENSOR = {
  wired: { id: "4G温湿度", short: "4G温湿度（插电）" },
  battery: { id: "4G低功耗温湿度", short: "4G低功耗（电池）" },
};
const CARD_COLS = [
  { key: "battery", name: "4G低功耗温湿度", kind: "电池款", rows: [["条件", "电池供电，约 2 年一换，不用插座"], ["优点", "不用布线"], ["适合", "已装修好、没插座的房间"]] },
  { key: "wired", name: "4G温湿度", kind: "插电款", rows: [["条件", "要有 220V 插座（配适配器）"], ["优点", "不用换电池，数据报得更勤"], ["适合", "有插座、要长期用的房间"]] },
];
export const PICK_KEY = "rcmp"; // ④ 安装「先选温度计」那一步的步骤键
const PICK_I = { wired: 0, battery: 1 }; // sensorPick 的 opts 顺序（默认插电款）
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sensorOf = (k) => SENSOR[k === "battery" ? "battery" : "wired"];
export const isBattery = (LIB) => LIB.pick === "battery";
const BAT_DX = -0.42; // 电池款在插电款左边（往西）多远

function cardHtml(pick, floor, ask) {
  const col = (c) => `<div class="c${c.key === pick ? " on" : ""}" data-lib-pick="${PICK_I[c.key]}" title="${c.key === pick ? "现在选的" : `点一下换成${c.kind}`}"><div class="h"><b>${esc(c.name)}</b><small>${esc(c.kind)}</small>${c.key === pick ? "<i>✓ 已选</i>" : ""}</div>${c.rows.map(([k, v]) => `<div class="r"><span class="lb">${esc(k)}：</span>${esc(v)}</div>`).join("")}</div>`;
  const foot = ask
    ? `<div class="f">点一列或墙上的温度计，换一种</div><button type="button" class="ok" data-lib-fwd title="装这一种，进下一步">确认用 ${esc(sensorOf(pick).short)}，继续安装 ›</button>`
    : '<div class="f">点卡片或墙上的温度计切换</div>';
  return `<div class="t">${floor}F 客房 ｜ 室内温度计选哪种？</div><div class="g">${CARD_COLS.map(col).join("")}</div>${foot}`;
}

// 选型的 use(P, key)：选了电池款，插适配器（r1p / r2p）不装，讲解里的「4G 温湿度」换成「4G 低功耗温湿度」；插电款就是原来的样子（useWay 每次先还原讲解，这里直接改）
const batWords = (t) => String(t ?? "").replace(/4G ?温湿度(?!传感器)/g, "4G 低功耗温湿度").replace(/插 220V 插座（适配器转 24V）/g, "装上电池");
export function useSensor(P, key, { batStep } = {}) {
  if (key !== "battery") return;
  P.steps = P.steps.map((x) => {
    const show = x.show ?? [];
    if (show.includes(PICK_KEY)) return x; // 「先选温度计」那一步：两台都摆着，话不分款
    if (show.includes("r1")) return { ...x, show: show.filter((k) => k !== "r1p" && k !== "r2p"), text: batStep ? (String(x.text).match(/^第[^｜]*处｜/)?.[0] ?? "") + batStep : batWords(x.text) };
    return { ...x, text: batWords(x.text) };
  });
  for (const st of Object.values(P.stages)) {
    if (st.keys) st.keys = st.keys.filter((k) => k !== "r1p" && k !== "r2p");
    if (st.tour) st.tour = st.tour.map((t) => ({ ...t, label: batWords(t.label) }));
    if (st.say) st.say = batWords(st.say);
  }
}
export const sensorPick = (use) => ({ name: "室内温度计", of: "4G温湿度", opts: ["wired", "battery"].map((k) => ({ key: k, name: SENSOR[k].short, id: SENSOR[k].id })), use });

// 电池款两台、对比卡、名牌（插电款是 lib-ac.js 的 ROOMS）。fis：哪几层（0 = 1F）。compare()：这一刻要不要两台都摆出来比（②、④ 现场预设、④「先选」那一步）
//   cmp：比的时候摆两台、出名牌的那几层（默认 1F、2F；fis 多给的层只在 ⑤ 配套数量里按选的那种亮）
//   near()：镜头现在对着这面墙（对比卡、名牌只在这时出；巡看停在电控箱那站时卡片会挂在画面外面）
export function mountSensors(ctx, { M, fis = [0, 1], cmp = [0, 1], compare, near = () => true }) {
  const { X, LIB, item, world, FLOORS, ROOMS, SX, WZ, SIG, CLOUDV, link, waves, BLUE, TG, roomOn } = ctx;
  const has = (k) => LIB.installed.has(k);
  const mine = () => LIB.open && LIB.plan?.mode === M;
  const bat = () => isBattery(LIB);
  const pickStep = () => LIB.stage === 4 && !!LIB.anim?.has(PICK_KEY);
  const BATS = fis.map((fi) => {
    const y = FLOORS[fi];
    const g = X.piece("4G低功耗温湿度");
    g.position.set(SX + BAT_DX, y + 1.42, WZ + 0.005);
    g.add(X.product("4G低功耗温湿度", 2.0));
    const key = `r${fi + 1}`;
    Object.assign(g.userData, { lib: [M], libOnly: true, lift: 0.1, snap: false, key, when: () => mine() && ((compare() && cmp.includes(fi)) || (bat() && has(key))) && roomOn(fi) });
    // 名字牌（照插电款 lib-ac.js 的 ROOMS：带读数）：选了电池款装好以后出；比的时候不出（下面有「电池款」名牌和对比卡，再加一块挤）
    g.userData.tag = X.tag(g, `4G 低功耗温湿度 · ${fi + 1}F 客房 <b data-screen="libRoom"></b>`, [0, 0.28, 0.05]);
    const tip = new THREE.Object3D();
    tip.position.set(SX + BAT_DX, y + 1.68, WZ + 0.1);
    world.add(tip);
    const wv = waves(SIG, tip.position.toArray(), { size: 0.35 });
    const up = link(SIG, tip, CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 });
    return { fi, g, tip, wv, up };
  });
  // 名牌（两台下面各一块，比的时候出；能点：data-lib-pick）
  const kindTag = (x, y, k, txt) => {
    const t = X.tag(world, txt, [x, y, WZ + 0.08], "tag tag-main tag-lib a2kind");
    t.element.dataset.libPick = String(PICK_I[k]);
    t.element.style.pointerEvents = "auto";
    t.element.style.cursor = "pointer";
    return t;
  };
  const kinds = cmp.flatMap((fi) => [[kindTag(SX + BAT_DX, FLOORS[fi] + 1.3, "battery", "电池款"), "battery"], [kindTag(SX + 0.02, FLOORS[fi] + 1.3, "wired", "插电款"), "wired"]]);
  for (const [t] of kinds) item(() => mine() && compare() && near(), [M], t);
  // 对比卡：两台上方（中线在两台中间）
  const cards = cmp.slice(0, 1).map((fi) => { // 卡片只做一张（比的第一间：两间一样，镜头只看这一间）
    const tag = X.tag(world, "", [SX + BAT_DX / 2, FLOORS[fi] + 2.05, WZ + 0.06], "tag tag-main a2cmp");
    tag.element.style.pointerEvents = "auto"; // 能点（.labels 整层是 pointer-events: none）
    let drawn = null;
    const draw = (pick, ask) => { const k = `${pick}|${ask}`; if (k !== drawn) (drawn = k), (tag.element.innerHTML = cardHtml(pick, fi + 1, ask)), tag.element.classList.toggle("a2pick", ask); };
    return { fi, tag, draw };
  });
  item(() => mine() && compare() && near(), [M], cards[0].tag);
  // 插电款（lib-ac.js）在比的时候也摆出来：它的件按步骤键出，这里比的时候强行显示、选了电池款时强行收起（kit / lib-ac.js 每帧先按自己的规则摆，plan tick 在后面再改）
  function tick(dt, mode) {
    const on = LIB.open && mode === M;
    const pick = LIB.pick ?? "wired";
    for (const c of cards) c.draw(pick, pickStep());
    for (const [t, k] of kinds) t.element.classList.toggle("on", k === pick);
    if (!on) { for (const b of BATS) (b.wv(dt, 0, X.camera), b.up(dt, 0, X.camera)); return; }
    // 比的时候收起名字牌，比完放回（userData.hidden 是这里自己设的，kit 不会替我们改回来）
    for (const b of BATS) { const tg = b.g.userData.tag; if (!tg) continue; const c = compare(); if (c) (tg.userData.hidden = true), (tg.userData.c2off = true); else if (tg.userData.c2off) (tg.userData.hidden = false), (tg.userData.c2off = false); }
    for (const fi of fis) {
      const R = ROOMS[fi];
      if (!R) continue;
      const cmpHere = compare() && cmp.includes(fi);
      if (cmpHere) R.g.visible = true; // 两台都摆着
      else if (bat()) (R.g.visible = false), (R.kit.visible = false); // 选了电池款：插电款和它的适配器、线收起
      // 比的时候：没选的那台淡一层（只动透明度，不换材质）
      const dim = cmpHere ? (pick === "wired" ? BATS.find((b) => b.fi === fi)?.g : R.g) : null;
      for (const g of [R.g, BATS.find((b) => b.fi === fi)?.g]) g?.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        for (const m of [].concat(o.material)) {
          m.userData.c2op ??= { op: m.opacity, tr: m.transparent };
          const f = g === dim ? 0.4 : 1, op = m.userData.c2op.op * f, tr = f < 1 || m.userData.c2op.tr;
          if (m.opacity !== op || m.transparent !== tr) (m.opacity = op), (m.transparent = tr), (m.needsUpdate = true);
        }
      });
    }
    // 电池款上云：装好、云在、这一块不收上云线时（④ 最后一步、② 推荐产品）
    for (const b of BATS) {
      const upOn = bat() && has(`r${b.fi + 1}`) && has("cloud") && roomOn(b.fi) && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0;
      b.wv(dt, upOn, X.camera);
      b.up(dt, upOn, X.camera);
    }
  }
  // 选中的那台（③ 指引、气泡用）
  const pieceOf = (fi) => (bat() ? BATS.find((b) => b.fi === fi)?.g : ROOMS[fi]?.g) ?? null;
  const tipOf = (fi) => (bat() ? BATS.find((b) => b.fi === fi)?.tip : ROOMS[fi]?.tip) ?? null;
  return { BATS, cards, tick, pieceOf, tipOf, card: cards[0].tag, blink: () => (bat() ? BATS.map((b) => b.g) : []) };
}
export const roomLoc = (fi, what) => loc(ROOM(fi + 1), what);
