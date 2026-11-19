// 方案库 · 风冷热泵 · 小投资 · 第 6 条「主机 + 已有变频器 + 4G 风盘温控器」（原文第 118 行，15%*80%：W01P 每台主机一个；F18G 每个原温控器一个；
//   FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。网址 ?lib=6，方案号 12。
// 就是第 3 条（F18G 换温控器）+ 第 1 条（W01P）+ 第 4 条（FQ24 + 两支温度传感器）。两种装法（11-12 大脑定）：
//   方式一 old「全部装进原有的」：W01P + 30W开关电源进主控模块电控箱，F18G 换进原 86 盒，FQ24 + 75W开关电源进原有水泵柜。
//   方式二 new「全部新加」：W01P + 30W开关电源、FQ24 + 75W开关电源装进新加的飞奕箱（挨着原有水泵柜，同第 5 条方式二），F18G 用新装明装盒（同第 3 条方式二）；原有的柜子、86 盒只改线。
// 控制：F18G 把每间房开没开、设了多少度传上云 → 平台远程改设定、关空房风盘；末端少开了，云平台再让 W01P 调高出水温度；FQ24 按供回水温差在现场调水泵（原文没写 FQ24 怎么上云，不画）。
// 换温控器那一套在 plans/stat-kit.js（第 3 条也用）。
// 2026-11-18 晚（bbx-03b）照 01 小投资第 4 条（两套原理、多处安装）11-18 定型的做法改（plan.std18）：
//   ③ 改成点着翻的 9 步（plans/c6-fx.js）：问题 → 客房上云 → 云下发给 F18G → 云下发给 W01P → 主机少出力 → 温差经 485 线到 FQ24 → 变频器调整 → 冷冻泵转慢 → 结果；
//     F18G、W01P 的 4G 画弧线，温度传感器 → FQ24、FQ24 → 变频器、W01P → 主控板是接线，线亮 + 光点贴线跑；云挪到楼外（西墙外，屋面那么高）。
//   ④ 第 1 步总览「要装 5 处」（方式二 4 处），安装位浅蓝一亮一暗、编号牌做气泡；之后「第 N 处｜…」，最后「N 处都装好」上云；方式二飞奕箱落位后闪两下。
// 数字（16 → 26 ℃、出水 7 → 9 ℃、机组 120 → 108 kW、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、水泵 11 → 9.9 kW）都是教学示意，不是实测。
import { mountGroups, mountPumpRow } from "../lib-rows.js";
import { mountStats } from "./stat-kit.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { span } from "../fx-steps.js";
import { TL, S6, fx6, fx6Way, inSpan } from "./c6-fx.js";
import { createGuide } from "../fx-guide.js";
import { lcd } from "./c7-parts.js";
import { spreadTags } from "./ov-spread.js";

export const META = { mode: 12, name: "风冷热泵 · 主机 + 已有变频器 + 4G 风盘温控器", products: ["W01P", "30W开关电源", "F18G", "FQ24", "温度传感器"] };

export default function planC6(ctx) {
  const { X, THREE, LIB, item, world, ROOF, FLOORS, PXS, PZ, SIG, W01, EB, M8, LPC, NB, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, R_AT, sS, sR, oFq, nFq, nW, oPsu, nPsu, WZ, TX, TY, MODS_C, PUMPS = [], VIEW, ptBox, union, box3, cabBox, ebBox, modsBox, V, link, sprite, drawCloud, BLUE, ORANGE, TG, has, o485Dot, n485Dot, otwDots, ntwDots, nWwDot, nAntTip, X0 = -7.8, FCUS = [] } = ctx;
  const M = META.mode;
  const V3 = THREE.Vector3;
  const L = ctx.loc ?? ((a, b) => `${a}<br>${b}`), RF = ctx.RF ?? "屋面";
  const OLD = () => LIB.way !== "new";
  const html = (t, h, cls) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    if (cls) for (const [c, v] of Object.entries(cls)) t.element.classList.toggle(c, v);
  };
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  // noseeAt：「普通温控器不联网」那块放到 1F 牌子下面（11-13 走查：放在 2F 顶上时，和「2F 今天没人住」上下贴住；再往上又会碰屋面的「机组出水常年 7 ℃」）
  const S = mountStats(ctx, { M, floors: [0, 1], way: () => LIB.way, rowKey: "stats", stTour: () => false, feelTour: (ti) => ti <= 1, noseeAt: [TX + 0.4, FLOORS[0] - 0.15, WZ + 0.6] }); // 11-18 牌子改两行以后往下挪：不压 1F 那块
  S.views("s6");
  const MC = [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6];
  // 楼外的云（11-18 标准第 5 条：放在楼外、比室外地坪 3.8 m 高）：客房在楼的西半边、主机在屋面，云放西墙外 4 m、比屋面低一点（原来在楼前 3F 高度的半空，像加装的设备）
  const CLOUD6 = [X0 - 4.0, ROOF - 0.6, 0];
  const CV6 = new V3(...CLOUD6);
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: () => !OLD(), cloudOut: true }); // cloudOut：⑤ 的云放楼东墙外（lib-rows.js，11-18 bbx-03a 加的开关）
  const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1 });
  const moreStats = X.tag(world, "", [-0.6, FLOORS[0] - 0.5, -3.6], `${TG} tag-warn`);

  // ---------- 现在在哪 ----------
  const fxNow = () => LIB.open && LIB.plan?.mode === M && LIB.stage === 5 && LIB.fx;
  const playing6 = () => fxNow() && LIB.fxT < TL.dur;
  const fxFull = () => fxNow() && (LIB.fxT >= TL.dur || LIB.fxT >= TL.at[TL.at.length - 2]); // 全显示，连最后一步「结果」（还在放、镜头回全显示）
  const wide6 = () => playing6() && !!LIB.fxWide;
  const inStep6 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local6 = (i) => playing6() && !wide6() && inStep6(i);
  const after = (k) => fxNow() && LIB.fxT >= k; // 放到 k 秒以后（全显示时一直是 true）

  // ---------- 牌子（先写在哪，再写是什么） ----------
  item(() => has("nosee2") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, L(`${RF} · 风冷模块组、冷冻泵`, "<b>？</b> 机组出水常年 7 ℃、水泵一直 50 Hz：不管房间开了几间"), MC, `${TG} tag-warn`)); // 屋面模块组上方（11-18：牌子改两行以后，原来挂在屋面楼板前沿下面会压住 2F 那块）
  // 机组读数（lib-ac.js 的 out7Tag 带 data-screen 读数、不能换字，这一条另建一块写在哪）
  const chlTag = X.tag(world, "", MC, TG);
  item(() => (playing6() && (local6(S6.chl) || (wide6() && inStep6(S6.prob)))) || fxFull(), [M], chlTag);
  // 第 1 步全局：客房、冷冻泵两头的位置牌（屋面主机那块就是 chlTag）
  item(() => wide6() && inStep6(S6.prob), [M], X.tag(world, "1F、2F 客房｜普通温控器不联网：1F <b>16 ℃ 高速</b>、2F 空房开着", [-3.2, FLOORS[1] + 2.7, -3.0], `${TG} tag-warn`));
  item(() => wide6() && inStep6(S6.prob), [M], X.tag(world, `${RF} · 冷冻泵｜一直 <b>50 Hz</b> 满转`, [(PXS[0] + PXS[1]) / 2, ROOF + 1.9, PZ + 0.6], `${TG} tag-warn`));
  // 第 2、3 步：两台 F18G 旁的位置牌 / 「收到」牌，云旁牌
  const f18x = () => (OLD() ? TX : S.XB);
  const upTag = [0, 1].map((j) => item(() => wide6() && inStep6(S6.up), [M], X.tag(world, j ? "2F 客房 · F18G｜空房 · 风盘开着" : "1F 客房 · F18G｜22 ℃ · 设 16 ℃ 高速", [TX, FLOORS[j] + TY + 0.5, WZ + 0.25], TG)));
  const gotTag = [0, 1].map((j) => item(() => wide6() && inStep6(S6.f18), [M], X.tag(world, j ? "2F 客房 · F18G｜收到：<b>关风盘</b>" : "1F 客房 · F18G｜收到：<b>26 ℃ · 风速自动</b>", [TX, FLOORS[j] + TY + 0.5, WZ + 0.25], `${TG} tag-cmd`)));
  const cloudIcon = sprite(drawCloud, 1.2, 0.72);
  cloudIcon.position.copy(CV6);
  SIG.add(cloudIcon);
  item(() => inSpan(LIB, M, TL.cloud), [M], cloudIcon);
  const cloudSay = X.tag(SIG, "", [CLOUD6[0], CLOUD6[1] + 0.75, CLOUD6[2]], `${TG} tag-cmd`);
  item(() => inSpan(LIB, M, TL.cloud) && LIB.fxT > TL.say, [M], cloudSay);
  // 第 3 步局部：1F 那台 F18G 改设定
  const setF = item(() => local6(S6.f18), [M], X.tag(world, "", [TX, FLOORS[0] + TY + 0.2, WZ + 0.12], `${TG} tag-cmd`));
  // 第 4 步：W01P 指令牌（全局时挂在电控箱 / 飞奕箱顶上，局部做成气泡顶在 W01P 上）
  const wTop = () => (OLD() ? V(EB, [0, 0.75, 0.2]) : V(NB.g, [0, NB.h + 0.55, 0.1]));
  const wGot = item(() => wide6() && inStep6(S6.w01), [M], X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`));
  const cmdW = item(() => local6(S6.w01), [M], X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`));
  // 第 6 步：FQ24 那块（气泡顶在 FQ24 上）、485 线旁的说明
  const fqTag = item(() => local6(S6.sen), [M], X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`));
  const wireNote = item(() => local6(S6.sen), [M], X.tag(world, L(`${RF} · 总管 → 水泵柜`, "<b>485 信号线 · 接线</b>：温度读数顺着线送到 FQ24"), [(S_AT[0] + R_AT[0]) / 2, ROOF + 0.55, 1.9], `${TG} tag-note`));
  // 第 7 步：变频器牌（lib-ac.js 的 vfdTag，气泡顶在两台变频器上）。第 8 步：泵旁效果牌（pumpTag）、温差牌（dtTag）
  // 全显示 / 第 3 步以后：两间客房的效果牌（照第 3 条）
  const FCU_AT = (j) => [-1.5, FLOORS[j] + 2.05, -3.9];
  const effTag = [0, 1].map((j) => item(() => fxFull(), [M], X.tag(world, j ? "2F 客房 · 风盘｜空房 <b>已远程关掉</b>" : `1F 客房 · 风盘｜${old_("高速")}<b>自动</b>（设定 26 ℃）`, FCU_AT(j), `${TG} tag-cmd`)));
  const runTag = X.tag(world, L(`${RF} · 水泵柜`, "<b>通电</b>：FQ24 先读出两台变频器原来的参数存好，再按温差接管调频"), [0, 0, 0], `${TG} tag-note`);
  item(() => has("run") && LIB.stage === 4, [M], runTag);

  // ---------- 变频器屏幕（贴在两台变频器正面外面，不按柜内零件找；位置是示意） ----------
  const VX = [-0.21, 0.19], LCD_Y = 1.676; // 产品库「变频器」模型正面那块小屏的位置（11-19 换模型：机身宽 0.25、高 0.439、底边 1.29，屏幕中心离底边约 88% 高、偏左约 4% 宽；照产品缩略图估，示意）
  const vfdLcd = LPC ? VX.map((x) => lcd(LPC.g, 0.08, 0.032, [x, LCD_Y, VFD_Z + 0.006])) : [];
  item(() => LIB.stage !== 6, [M], ...vfdLcd.map((l) => l.mesh));

  // ---------- 弧线（只有 4G 画弧线）、485 线发亮 ----------
  const ARC = { dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.07, far: 0.24 };
  const f18Arcs = [0, 1].map((j) => [S.R[j].tip, S.R[j].tipN].map((tip) => ({ up: link(SIG, tip, CV6, { ...ARC, color: BLUE, lift: 1.0 }), dn: link(SIG, CV6, tip, { ...ARC, color: ORANGE, lift: 0.7 }) })));
  const wArcs = [W01?.antTip, nAntTip].map((tip) => (tip ? link(SIG, CV6, tip, { ...ARC, color: ORANGE, lift: 1.2 }) : () => {}));
  // 温度传感器 → FQ24 那两根线（lib-ac.js 画的 otw / ntw）：第 6 步叠一层一亮一暗的亮绿（同一份几何，不加粗：11-10 用户说粗线像水管）
  const GLOW = new THREE.MeshBasicMaterial({ color: "#7dffa8", transparent: true, opacity: 0.9, toneMapped: false, depthTest: false, depthWrite: false });
  let glows = null;
  const glowOf = (key) => (window.__libA?.ITEMS ?? []).filter((it) => it.key === key).flatMap((it) => it.objs).filter(Boolean).flatMap((o) => {
    const out = [];
    o.updateWorldMatrix?.(true, true);
    o.traverse?.((m) => { if (m.isMesh) { const g = new THREE.Mesh(m.geometry, GLOW); g.renderOrder = 6; g.matrixAutoUpdate = false; g.matrix.copy(m.matrixWorld); g.visible = false; SIG.add(g); out.push(g); } }); // SIG 在 world 原点，直接用世界矩阵
    return out;
  });

  // ---------- 指引（fx-guide.js 气泡；不是飞奕的产品 glow false；画面不蒙白） ----------
  const pumpsG = () => PUMPS.map((p) => p.g).filter(Boolean);
  const vfdG = () => (X.pieces["变频器"] ?? []).filter((g) => { for (let o = g; o; o = o.parent) if (o === LPC?.g) return true; return false; });
  const f18 = (j) => () => (OLD() ? S.R[j]?.g : S.R[j]?.gN);
  const fq24 = () => (OLD() ? oFq : nFq), w01p = () => (OLD() ? W01?.w01 : nW);
  const fxGuide = createGuide(ctx)
    .arrow(() => local6(S6.f18), setF, f18(0))
    .arrow(() => local6(S6.w01), cmdW, w01p)
    .arrow(() => local6(S6.chl), chlTag, () => M8?.g, { glow: false })
    .arrow(() => local6(S6.sen), fqTag, fq24)
    .focus(() => local6(S6.sen), [sS, sR].filter(Boolean)) // 两支传感器发浅蓝光；温差牌不做气泡（两支隔得远，气泡会落在两支中间的管子上）
    .arrow(() => local6(S6.vfd), vfdTag, () => vfdG()[0], { glow: false })
    .arrow(() => local6(S6.vfd), vfdTag, () => vfdG()[1], { glow: false })
    .arrow(() => local6(S6.slow), pumpTag, () => pumpsG()[0], { glow: false });

  // ---------- ④ 总览「要装 N 处」：安装位浅蓝一亮一暗（ctx.ovSpot，柜里的透过柜门看得见），编号牌做成气泡指着 ----------
  const ovOn = () => LIB.open && LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has("ov");
  const ovLive = () => ovOn() && !LIB.installWide;
  const SPOT_M = () => new THREE.MeshBasicMaterial({ color: "#8fd0ff", transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const plate = (parent, [x, y, z], [w, h], rotY = 0) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), SPOT_M());
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    g.add(m);
    parent.add(g);
    ctx.ovSpot?.(g, { xray: true });
    return g;
  };
  const ring = (p) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 28, 1, true), SPOT_M());
    m.rotation.z = Math.PI / 2;
    m.position.set(p[0], p[1] - 0.09, p[2]);
    g.add(m);
    world.add(g);
    ctx.ovSpot?.(g, { xray: true });
    return g;
  };
  const SP = {
    eb: EB ? plate(EB, [0, -0.13, 0.03], [0.4, 0.17]) : null, // 主控模块电控箱里主控板下面那块空地（W01P + 30W 装这里）
    pcab: LPC ? plate(LPC.inside, [0.15, 0.68, 0.04], [0.4, 0.2]) : null, // 原有水泵柜下排导轨的空位
    rooms: [0, 1].map((j) => plate(world, [TX, FLOORS[j] + TY, WZ + 0.03], [0.22, 0.22])),
    roomsN: [0, 1].map((j) => plate(world, [S.XB, FLOORS[j] + TY, WZ + 0.03], [0.22, 0.22])),
    hdr: [ring(S_AT), ring(R_AT)],
    nb: NB ? plate(world, [NB.g.position.x, NB.g.position.y + NB.h / 2, NB.g.position.z], [NB.w, NB.h]) : null, // 水泵柜东边飞奕箱的位置
  };
  item(() => ovOn() && OLD(), [M], ...[SP.eb, SP.pcab, ...SP.rooms].filter(Boolean));
  item(() => ovOn() && !OLD(), [M], ...[SP.nb, ...SP.roomsN].filter(Boolean));
  item(() => ovOn(), [M], ...SP.hdr);
  const OV_AT = { eb: [-0.6, ROOF + 4.2, 0.4], pcab: [6.6, ROOF + 1.1, 3.6], hdr: [S_AT[0] - 1.4, ROOF + 1.9, S_AT[2]] };
  const ovT = (txt, at, way = null) => item(() => ovOn() && (way === null || (way === "old") === OLD()), [M], X.tag(world, txt, at, `${TG} tag-note`));
  const OV = {
    eb: ovT(L(`${RF} · 8# 主控模块电控箱`, "<b>①</b> W01P + 30W开关电源"), [0, 0, 0], "old"),
    nb: ovT(L(`${RF} · 水泵柜东边新加的飞奕箱`, "<b>①</b> W01P + FQ24 + 开关电源"), [0, 0, 0], "new"),
    r1: ovT("", [TX, FLOORS[0] + TY + 0.6, WZ + 0.3]),
    r2: ovT("", [TX, FLOORS[1] + TY + 0.6, WZ + 0.3]),
    pcab: ovT(L(`${RF} · 原有水泵柜下排导轨`, "<b>④</b> FQ24 + 75W开关电源"), [0, 0, 0], "old"),
    hdr: ovT("", [0, 0, 0]),
  };
  // 两间客房的编号牌做成气泡指着安装位；屋面那几处在全局里挤在一起（气泡会叠成一团，照 01 第 4 条「处数多就只挪开叠住的牌子」），
  //   不做气泡，牌子分开挂在各自上方偏外一点（左：总管，中：电控箱，右：水泵柜 / 飞奕箱），安装位自己浅蓝一亮一暗
  fxGuide
    .arrow(() => ovLive(), OV.r1, () => (OLD() ? SP.rooms : SP.roomsN)[0], { glow: false })
    .arrow(() => ovLive(), OV.r2, () => (OLD() ? SP.rooms : SP.roomsN)[1], { glow: false });
  // 方式二：新加的飞奕箱落位后浅蓝闪两下（照 01 挂新飞奕箱那一步）
  if (NB) ctx.newBox?.("nBox", NB.g, () => true, 900);
  // ④ 卡装：自己建的 75W开关电源组照第 1 条挂上沿压卡扣（产品件 libPiece / din 已自动带步骤键）
  if (oPsu?.g) ctx.snapAlso?.(oPsu.g, "o24");
  if (nPsu?.g) ctx.snapAlso?.(nPsu.g, "n24");
  // 牌子先写在哪（lib-ac.js 的 locSwap：std18 的条里、不在 ③ 时换字；带读数的牌不能换）
  const swap = (t, where, what) => t && ctx.locSwap?.(t, L(where, what));
  swap(W01?.w01?.userData?.tag, `${RF} · 8# 主控模块电控箱`, "W01P 水机控制器");
  swap(oFq?.userData?.label, `${RF} · 原有水泵柜下排导轨`, "FQ24 · 冷冻水泵 1#、2#");
  swap(nFq?.userData?.label, `${RF} · 飞奕箱下排导轨`, "FQ24 · 冷冻水泵 1#、2#");
  swap(nW?.userData?.label, `${RF} · 飞奕箱上排导轨`, "W01P · 主机");
  swap(sS?.userData?.tag, `${RF} · 供水（出水）总管`, "温度传感器");
  swap(sR?.userData?.tag, `${RF} · 回水总管`, "温度传感器");

  // ---------- 镜头（名字带 c6 / s6 前缀） ----------
  const S_DIR = [0.22, 0.12, 1]; // 全局从南边、略偏东、压低看剖面（照 01；客房三层叠着，高处往下看会隔着楼板，第 3 条量过）
  const roomsBox = (n = 2) => box3([-5.0, FLOORS[0] + 0.3, WZ], [-0.8, FLOORS[n - 1] + 2.95, -2.6]);
  const pumpsBox = () => box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]);
  const sky = () => { const t = LIB.fxT + 0.05; return fxNow() && t >= TL.at[S6.up] && t < TL.at[S6.chl]; };
  VIEW.c6wide = () => ({ box: union(roomsBox(2), modsBox(), pumpsBox(), ...(LPC ? [cabBox(LPC, 0.2)] : []), ...(OLD() || !NB ? [] : [cabBox(NB, 0.2)]), ...(sky() ? [ptBox(CLOUD6, 0.8)] : [])), dir: S_DIR });
  VIEW.c6sec = () => ({ box: union(roomsBox(2), modsBox(), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.4)), dir: [0.45, 0.25, 1], pad: 1.05 });
  VIEW.c6fxAll = () => ({ box: union(roomsBox(2), modsBox(), pumpsBox(), ptBox(MC, 0.4)), dir: S_DIR }); // ③ 全显示：客房、主机、冷冻泵的结果牌一屏
  VIEW.c6pumps = () => ({ box: union(pumpsBox(), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.3)), dir: [0.35, 0.5, 1] });
  VIEW.c6vfdO = () => ({ box: union(VIEW.vfd485().box, ptBox(V(LPC.inside, [0.19, 0.53, 0.12]), 0.12)), dir: [0.12, 0.15, 1] });
  VIEW.c6recO = () => ({ box: union(VIEW.pcabIn().box, ptBox(V(LPC.g, [0, 0.32, 0.45]), 0.25)), dir: [0.12, 0.2, 1] });
  VIEW.c6recN = () => ({ box: union(cabBox(NB, 0.5), ptBox(V(NB.g, [0.55, 0.3, 0.12]), 0.3), ptBox(V(NB.g, [0.55, 0.52, 0.12]), 0.3)), dir: [0.12, 0.2, 1] }); // 接近正对飞奕箱（11-12 大脑：左右偏不超过 10～15°，箱里 75W、30W、W01P 都完整露出来）
  VIEW.c6ebN = () => ({ box: union(ebBox(0.2), ptBox(V(EB, [-0.04, -0.33, 0.04]), 0.15)), dir: [1, 0.3, 0.55], pad: 1.6 });
  VIEW.c6nww = () => ({ box: union(ebBox(0.1), cabBox(NB, 0.1), cabBox(LPC, 0)), dir: [0.45, 0.6, 1] });
  VIEW.c6link = () => ({ box: union(cabBox(NB, 0.1), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [-0.42, 0.3, 0]), 0.2)), dir: [0.35, 0.2, 1] });
  VIEW.c6pow = () => ({ box: union(cabBox(NB, 0.35), cabBox(LPC, -1.2)), dir: [0.12, 0.22, 1] }); // 接近正对（同上）
  // ④ 卡装 + 接电那两步拉进箱里（11-18 协调窗口复核 r36-0-i2：镜头退在箱子外面，W01P、30W 小得看不清卡装和接电；照 01 第 1 条卡装那步）：
  //   方式一 8# 电控箱：只框主控板下面那根导轨（W01P、30W、220V → 24V 那几根线），从东边略偏南、平着看正对导轨（箱门在北边往东开，不挡）。
  //     名字以 eb 开头：lib-ac.js 的 camTag 只在 /^eb|up$/ 的镜头里出 W01P 那块名字牌
  //   方式二飞奕箱：框箱里两排导轨（W01P + 30W、75W、FQ24）连西边 220V 进箱那一截，从南边正对箱门
  const ebLocal = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(EB, a)), new V3(...V(EB, b)), new V3(...V(EB, [a[0], a[1], b[2]])), new V3(...V(EB, [b[0], b[1], a[2]]))]);
  VIEW.ebIn6 = () => ({ box: ebLocal([-0.22, -0.27, 0], [0.22, 0.01, 0.06]), dir: [1, 0.1, 0.3], pad: 1.12 });
  const nbLocal = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(NB.inside, a)), new V3(...V(NB.inside, b)), new V3(...V(NB.inside, [a[0], a[1], b[2]])), new V3(...V(NB.inside, [b[0], b[1], a[2]]))]);
  VIEW.c6nbIn = () => ({ box: nbLocal([-0.32, 0.05, 0], [0.24, 0.56, 0.08]), dir: [0.1, 0.12, 1], pad: 1.08 });
  VIEW.c6up = () => ({ box: union(ebBox(0.4), roomsBox(2), ...(OLD() ? [cabBox(LPC, 0.2)] : [cabBox(NB, 0.3)]), ptBox(CLOUD6, 0.9)), dir: S_DIR }); // ④ 最后一步上云：南边剖面
  // ③ 局部
  const thBox = (x) => box3([x - 0.22, FLOORS[0] + TY - 0.14, WZ], [x + 0.22, FLOORS[0] + TY + 0.3, WZ + 0.12]);
  VIEW.c6fxTh = () => ({ box: thBox(TX), dir: [-0.2, 0.08, 1] });
  VIEW.c6fxThN = () => ({ box: thBox(S.XB), dir: [-0.2, 0.08, 1] });
  VIEW.c6fxW = () => ({ box: union(ebBox(0.15), ptBox(V(EB, [0.07, -0.2, 0.04]), 0.12)), dir: [1, 0.25, 0.55], pad: 1.25 }); // 方式一：主控模块电控箱开门，W01P、主控板 485 口一屏
  VIEW.c6fxWN = () => ({ box: union(ebBox(0.1), cabBox(NB, 0.15)), dir: [0.45, 0.4, 1] }); // 方式二：飞奕箱里的 W01P → 屋面上的 485 线 → 电控箱主控板
  VIEW.c6fxMods = () => ({ box: union(modsBox(), ptBox(MC, 0.5)), dir: [0.35, 0.45, 1] });
  VIEW.c6fxSen = () => ({ box: union(ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(LPC, 0.15)), dir: [0.2, 0.55, 1] });
  VIEW.c6fxSenN = () => ({ box: union(ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(NB, 0.15)), dir: [0.2, 0.55, 1] });
  VIEW.c6fxVfd = () => ({ box: union(...VX.map((x) => ptBox(V(LPC.g, [x, 1.58, VFD_Z]), 0.22)), ptBox(V(LPC.g, [0, 1.84, 0]), 0.08)), dir: [0.1, 0.1, 1] }); // 两台变频器正面（屏幕、读数牌），差不多正对着
  // ④ 总览：头顶多框一截空（ROOF + 5.2）——首页嵌着时取景从顶上 86 px 起，屋面那几块编号牌正好压在安装进度卡底下（11-18 复核）
  VIEW.c6inst0 = () => ({ box: union(roomsBox(2), modsBox(), ptBox(S_AT, 0.4), ptBox(R_AT, 0.4), ...(OLD() ? [cabBox(LPC, 0.4)] : [cabBox(NB, 0.6)]), ...Object.values(OV_AT).map((p) => ptBox(p, 0.5)), ptBox([MC[0], ROOF + 5.2, MC[2]], 0.05)), dir: S_DIR, pad: 1.04 });
  VIEW.c6row = () => ({ box: union(groups.box(), pr.box(), ptBox(groups.cloud, 0.6)), dir: [0.35, 0.7, 1] }); // 楼外的云也框进来
  VIEW.c6stat6 = () => ({ box: union(roomsBox(3), ptBox(CLOUD6, 0.6)), dir: [0.3, 0.12, 1] });
  VIEW.c6pump6 = () => ({ box: pr.box(), dir: [0.3, 0.6, 1] });

  // 方式一 8# 电控箱：照 01 第 1 条把「卡导轨 + 卡产品 + 接电」并成一步（11-18 协调窗口）。共用部分的 220V 线挂在天线那一步（lib-ac.js 的 item("ant", …, pw)），
  //   不改 lib-ac：这里照同一条走法自己画一根（ctx.wire，④ 那一步一根根长出来），登记成 c6pw；共用那根在 tick 里收起
  const PW0 = (() => { const o = W01?.parts?.at(-1); return o?.isMesh ? o : null; })();
  if (W01?.psu?.bottom && EB) {
    const pB = W01.psu.bottom;
    const PWPTS = [[pB[0], pB[1], pB[2]], [pB[0], -0.23, pB[2]], [-0.19, -0.23, 0.045], [-0.19, -0.245, 0.045], [-0.19, -0.245, 0.03]]; // 30W 电源底下 N L → 箱里原有的端子排（和 lib-ac.js 那根同一条路）
    item("c6pw", [M], ctx.wire ? ctx.wire(EB, PWPTS, 0.0025, "#3a3f44") : null);
  } else console.warn("方案库 c6：没找到 8# 电控箱里的 30W开关电源，220V 那根线没画");
  const W_KEYS = ["rail", "w1", "c6pw", "w1w", "ant"];
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const RM1 = "1F 客房", RM2 = "2F 客房";
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 4 处：屋面水泵柜东边新加飞奕箱（W01P、FQ24），1F、2F 客房换 F18G，总管装两支温度传感器；一步步看" : "这一条要装 5 处：主控模块电控箱（W01P），1F、2F 客房换 F18G，原有水泵柜（FQ24），总管装两支温度传感器；一步步看",
    show: ["ov"], cam: "c6inst0", doors: [], phase: `先看全局：要装 ${way === "new" ? 4 : 5} 处` });
  const cloudStep = (n) => ({ text: `${n} 处都装好：W01P、两台 F18G 经 4G 连到飞奕云平台；FQ24 先存好两台变频器原来的参数，再按温差接管调频（FQ24 怎么上云原文没写）`, show: ["cloud", "run", "f18rule"], cam: "c6up", at: "楼外 · 飞奕云平台", pt: CLOUD6, doors: [], phase: "通电上云" });
  const PSU_NOTE = "产品库的 75W开关电源，原文没列，按柜内实际供电核定";
  const plan = {
    v2: true,
    std18: true, // 照 01 小投资四条 11-18 定型的做法（lib-ac.js）
    ovCabBlink: false, // ④ 总览不闪原有柜子（看浅蓝占位）
    blinkMore: () => [oPsu?.g, nPsu?.g].filter(Boolean), // ② 跟着一起闪：给 FQ24 的 75W开关电源（不在 roles 里，跟着飞奕产品后装的）
    wide: "c6wide",
    tidy: true,
    mode: M,
    item: "主机 + 水泵",
    fxFlow: 1,
    cloudAt: CLOUD6,
    roles: {
      W01P: "接主控模块主控板的 485 口，按末端开机情况远程调出水温度；自带 4G 上云。方式一装进主控模块电控箱，方式二装进新加的飞奕箱",
      "30W开关电源": "导轨电源，把 220V 变成 24V 专给 W01P 供电（只供电、不通讯）；每台主机一个，跟着 W01P 装：方式一在主控模块电控箱里替掉原来画的那个开关电源，方式二在飞奕箱里挨着 W01P",
      F18G: "换掉原来的普通温控器：控风盘高 / 中 / 低速和水阀，自带 4G 上云，平台远程看、远程改。方式一装回原 86 盒，方式二装在旁边新加的飞奕明装盒上",
      FQ24: "485 线手拉手接冷冻水泵变频器，按供回水温差调水泵频率；每 2 台水泵一个。方式一装进原有水泵柜，方式二装进新加的飞奕箱",
      "温度传感器": "供水（出水）、回水总管各一支，测温差（进回水温度 + 变送器），线接到 FQ24",
    },
    gap: "原文没写 FQ24 怎么上云：画面里 FQ24 按温差在现场调频，不画上云；温度传感器接进 FQ24 的插板照 PRD，待核。",
    stages: {
      1: { say: "客房用的是普通温控器，不联网：1F 客人拧到 16 ℃ 高速、2F 空房风盘也开着；机组出水常年 7 ℃，冷冻泵一直 50 Hz 满转。", keys: ["feel", "nosee", "nosee2", "pHz", "pDt"], doors: [], cam: "c6sec", quiet: true,
        tour: [{ label: "客房和屋面", cam: "c6sec", hold: 3.4 }, { label: "1F 普通温控器", cam: "s6th1", hold: 3.0 }, { label: "水泵和总管", cam: "c6pumps" }] },
      2: { keys: ["has485", "has86", "vfdHz", "vfd485", "slots"], doors: ["ebox"], quiet: true },
      3: { keys: [], quiet: true },
      4: { say: "", quiet: true, cloudScale: 1.6 },
      5: { say: FX_TABLE[6].why.join("；"), keys: ["pHz", "pDt", "vfdHz", "pPow"], hide: ["cloud", "f18rule"], cam: "c6fxAll", fx: true, quiet: true, hideUplink: true }, // ③ 分步演示的每一步镜头在 c6-fx.js
      6: { keys: ["cloud"], hide: ["f18rule"], cam: "c6row", row: true, statRow: true, pumpRow: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.4 },
    },
    ways: [
      {
        key: "old",
        name: "原有柜子里加装", // 11-19 用户：前四个标准小场景里叫「原有柜子里加装 / 新加飞奕箱」，这里原来叫「全部装进原有的 / 全部新加」
        stages: {
          2: { say: "这些能直接用：主控模块电控箱里的主控板自带 485 口（W01P 直接接），旧温控器后面的 86 盒里有原来的线（F18G 直接换上去），原有水泵柜里两台变频器自带 485 口、下排导轨有空位，总管上有位置装温度传感器。", keys: ["has485", "has86", "vfdHz", "vfd485", "slots", "oSpot"], cam: "eb",
            tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.2 }, { label: "客房 · 旧温控器的 86 盒", cam: "s6has", hold: 3.2 }, { label: "水泵柜 · 485 口和空位", cam: "c6vfdO", hold: 3.4 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "产品全装进原有的柜子、86 盒，不另加箱子、不贴飞奕标：主控模块电控箱里 W01P + 30W开关电源，客房原 86 盒里 F18G，原有水泵柜里 FQ24；总管两支温度传感器。", keys: [...W_KEYS, "wrule", "wrec", "sr1", "sw1", "sf1", "sr2", "sw2", "sf2", "f18rule", "f18rec", "o24", "o485", "opw", "otw", "tS", "tR", "oRule", "tRule"], doors: ["ebox", "pcab"], cam: "ebRec",
            tour: [{ label: "W01P · 主控模块电控箱", cam: "ebRec", hold: 3.4 }, { label: "F18G · 原 86 盒", cam: "s6rec", hold: 3.2 }, { label: "FQ24 · 原有水泵柜", cam: "c6recO", hold: 3.4 }, { label: "温度传感器 · 总管", cam: "sens" }] },
          5: { doors: ["pcab"] },
          6: { say: "改主机台数、原温控器数、水泵台数、水系统数：屋面的模块组、换好的客房温控器、水泵、水泵柜里的 FQ24 跟着加减，清单跟着变。", doors: ["ebox", "pcab"] },
        },
        steps: [
          OV_STEP("old"),
          siteStep(1, { text: "打开 8# 主控模块电控箱，主控板下面装导轨，卡上 W01P 和 30W开关电源，再接电：箱里原有的 220V → 30W开关电源 → 24V（红黑）→ W01P", show: ["rail", "w1", "c6pw"], cam: "ebIn6", at: RF, doors: ["ebox"], phase: "卡导轨、W01P、30W，接电" }),
          siteStep(1, { text: "接 485：W01P 的 RTU 口 → 主控板 485 口；电控箱顶装 4G 吸盘天线（每台主机一套，这一组模块算 1 台）", show: ["w1w", "ant"], cam: "ebTop", at: RF, doors: ["ebox"], hand: true, phase: "接 485、装天线" }),
          siteStep(2, { text: "1F 客房：关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["sr1"], cam: "s6th1", at: RM1, doors: [], phase: "拆下旧温控器" }),
          siteStep(2, { text: "原来的线一根根接到 F18G：电源 L / N、风机高 / 中 / 低、水阀（不用另外布线）", show: ["sw1"], cam: "s6wire1", at: RM1, doors: [], phase: "接原来的线" }),
          siteStep(2, { text: "F18G 推进原来的 86 盒、拧好螺丝，通电", show: ["sf1"], cam: "s6th1", at: RM1, doors: [], phase: "装上 F18G、通电" }),
          siteStep(3, { text: "2F 客房同样：拆旧、接线、F18G 推进 86 盒（每个原温控器一个）", show: ["sr2", "sw2", "sf2"], cam: "s6th2", at: RM2, doors: [], phase: "换 F18G" }),
          siteStep(4, { text: "打开客户原有的水泵柜（不贴飞奕标），下排导轨空位卡上 FQ24 × 1（每 2 台泵一个）和 75W开关电源，再接电：220V 取柜里 X1 端子排", show: ["o24", "opw"], cam: "pcabIn", at: RF, doors: ["pcab"], phase: "卡装 FQ24、75W，接电" }),
          siteStep(4, { text: "接 485：FQ24 的 485 短线在柜里手拉手接两台变频器的 485 口", show: ["o485"], cam: "vfd485", at: RF, doors: ["pcab"], hand: true, phase: "接 485" }),
          siteStep(5, { text: "供水（出水）、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）", show: ["tS", "tR"], cam: "sens", at: RF, doors: [], phase: "总管装温度传感器" }),
          siteStep(5, { text: "两支温度传感器的 485 线沿屋面拉到水泵柜，从柜底进线接 FQ24", show: ["otw"], cam: "wires", at: RF, doors: ["pcab"], phase: "传感器线拉进水泵柜" }),
          cloudStep(5),
        ],
        fx: fx6Way("old", "平台看到 1F 16 ℃ 高速、2F 空房开着 → 远程改 26 ℃ 自动、关掉 2F 风盘 → 末端少开了，W01P 把出水从 7 ℃ 调到 9 ℃；温差偏小 → 水泵柜里的 FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）"),
      },
      {
        key: "new",
        name: "新加飞奕箱",
        stages: {
          2: { say: "这些能直接用：主控板自带 485 口（线改拉到新箱子）、旧温控器后面的 86 盒里有原来的线（旁边墙面留着装明装盒的位置）、原有水泵柜里两台变频器自带 485 口、柜子东边留着放一台飞奕箱的位置、总管上有位置装温度传感器。", keys: ["has485", "has86", "nSpot86", "vfdHz", "vfd485", "slots", "nSpot"], cam: "eb",
            tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.2 }, { label: "客房 · 明装盒的位置", cam: "s6nSpot", hold: 3.2 }, { label: "水泵柜东边 · 飞奕箱的位置", cam: "nspot", hold: 3.2 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "新加飞奕箱：W01P + 30W开关电源、FQ24 + 75W开关电源装进一台新加的飞奕箱（挨着原有水泵柜），F18G 装在旁边新加的飞奕明装盒上（原 86 盒盖盲板）；原有的柜子、86 盒只改线。", keys: ["nBox", "nW", "nWw", "nAnt", "n24", "n485", "npw", "ntw", "sr1", "sb1", "st1", "sw1", "sf1", "sr2", "sb2", "st2", "sw2", "sf2", "f18rule", "f18rec", "tS", "tR", "nRule", "nWrule", "tRule"], doors: ["nbox", "ebox"], cam: "c6recN",
            tour: [{ label: "飞奕箱（新加）", cam: "c6recN", hold: 3.6 }, { label: "F18G · 新装明装盒", cam: "s6nRec", hold: 3.2 }, { label: "主控模块电控箱 · 只改线", cam: "c6ebN", hold: 3.0 }, { label: "温度传感器 · 总管", cam: "sens" }] },
          5: { doors: ["nbox", "pcab"] },
          6: { say: "改主机台数、原温控器数、水泵台数、水系统数：屋面的模块组、换好的客房温控器、水泵、飞奕箱里的 W01P 和 FQ24 跟着加减，清单跟着变；每台 F18G 另配一个明装盒（辅材，不进清单）。", doors: ["nbox"] },
        },
        steps: [
          OV_STEP("new"),
          siteStep(1, { text: "原有水泵柜东边挨着立一台新的飞奕箱（支架落在屋面，门上贴飞奕标），先放空箱子", show: ["nBox"], cam: "nbox", at: RF, doors: [], phase: "立飞奕箱" }),
          siteStep(1, { text: "箱里卡上 W01P + 30W开关电源、FQ24 × 1 和给 FQ24 的 75W开关电源，再接电：220V 从旁边原有水泵柜引过来接两个开关电源", show: ["nW", "n24", "npw"], cam: "c6nbIn", at: RF, doors: ["nbox"], phase: "箱里卡装产品，接电" }),
          siteStep(1, { text: "箱顶装 W01P 的 4G 吸盘天线（每台主机一套，这一组模块算 1 台）", show: ["nAnt"], cam: "c6pow", at: RF, doors: ["nbox"], phase: "装 4G 天线" }),
          siteStep(1, { text: "改 485 线：8# 主控模块电控箱里主控板的 485 口拉一根线出来，沿屋面拉到飞奕箱接 W01P（电控箱里不装东西）", show: ["nWw"], cam: "c6nww", at: RF, doors: ["ebox", "nbox"], hand: true, phase: "主控板 485 → W01P" }),
          siteStep(1, { text: "FQ24 的 485 线从箱底出来，沿屋面进水泵柜，手拉手接两台变频器的 485 口", show: ["n485"], cam: "c6link", at: RF, doors: ["nbox", "pcab"], hand: true, phase: "FQ24 485 → 变频器" }),
          siteStep(2, { text: "1F 客房：关电，拆下原来的温控器；旁边墙面装一个空的飞奕明装底盒（辅材，侧面贴飞奕标）", show: ["sr1", "sb1"], cam: "s6nBox1", at: RM1, doors: [], phase: "拆旧、装明装盒" }),
          siteStep(2, { text: "明装线槽把原来的线从 86 盒引到明装盒，原 86 盒盖盲板；线一根根接到 F18G", show: ["st1", "sw1"], cam: "s6nWire1", at: RM1, doors: [], phase: "走线槽、接线" }),
          siteStep(2, { text: "F18G 装到明装盒上、拧好螺丝，通电", show: ["sf1"], cam: "s6nTh1", at: RM1, doors: [], phase: "装上 F18G、通电" }),
          siteStep(3, { text: "2F 客房同样：拆旧、装明装盒、走线槽、盖盲板、装 F18G（每个原温控器一个）", show: ["sr2", "sb2", "st2", "sw2", "sf2"], cam: "s6nTh2", at: RM2, doors: [], phase: "换 F18G" }),
          siteStep(4, { text: "供水（出水）、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）", show: ["tS", "tR"], cam: "sens", at: RF, doors: [], phase: "总管装温度传感器" }),
          siteStep(4, { text: "两支温度传感器的 485 线沿屋面拉到飞奕箱，顺支架进箱接 FQ24", show: ["ntw"], cam: "wires", at: RF, doors: ["nbox"], phase: "传感器线拉进飞奕箱" }),
          cloudStep(4),
        ],
        fx: fx6Way("new", "平台看到 1F 16 ℃ 高速、2F 空房开着 → 远程改 26 ℃ 自动、关掉 2F 风盘 → 末端少开了，飞奕箱里的 W01P 把出水从 7 ℃ 调到 9 ℃；温差偏小 → FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）"),
      },
    ],
    fx: fx6(""),
    // ③ 里总管两支温度传感器的名字牌换成实时读数（lib-ac.js 的 senLive 钩子，11-18 bbx-03a 加）：回水那支跟着温差升，正在变时外圈一闪一闪
    senLive: (k) => { const s = senNow(); return k === "S" ? `${RF} · 供水总管｜<b>${s.sup} ℃</b>` : { html: `${RF} · 回水总管｜<b>${(s.sup + s.dT).toFixed(1)} ℃</b>${s.moving ? " ↑" : ""}`, moving: s.moving }; },
    calc: [
      { key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c6row" },
      { key: "stats", label: "原温控器数", def: 2, min: 1, max: 40, cam: "c6stat6" },
      { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20, cam: "c6pump6" },
      { key: "systems", label: "水系统数", def: 1, min: 1, max: 10, cam: "c6pump6" },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2);
      const rows = [
        ["W01P", v.chillers, way === "new" ? "每台主机一个（装在新加的飞奕箱里）" : "每台主机一个（装进主控模块电控箱）"],
        ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"],
        ["F18G", v.stats, way === "new" ? "每个原温控器一个（装在新加的明装盒上）" : "每个原温控器一个（装回原来的 86 盒）"],
        ["FQ24", f, way === "new" ? "每 2 台水泵一个（装在新加的飞奕箱里）" : "每 2 台水泵一个（装进原有水泵柜）"],
        ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"],
      ];
      // 75W开关电源只给 FQ24：W01P 各有自己的 30W开关电源（11-12 用户定），FQ24 在哪个柜 / 箱，那里一个
      return [...rows, ["75W开关电源", 1, `每个装了 FQ24 的柜子一个：${way === "new" ? "新加的飞奕箱" : "原有水泵柜"}里 FQ24 × ${f}（${PSU_NOTE}）`]];
    },
  };

  // ---------- 每帧 ----------
  const FAN = (u) => (u < 0.5 ? "中" : "自动");
  const face1 = (t) => {
    if (t < TL.flash[0]) return { set: 16, fan: "高", room: 22 };
    if (t < TL.flash[1]) return { set: Math.floor((t - TL.flash[0]) / 0.1) % 2 ? "" : 26, fan: "高", room: 22 };
    if (t < TL.fan[1]) return { set: 26, fan: FAN((t - TL.fan[0]) / (TL.fan[1] - TL.fan[0])), room: 22 };
    return { set: 26, fan: "自动", room: 22 };
  };
  let T = 0, boardTag = null;
  const SEN = { sup: 7, dT: 2.5, moving: false };
  const senNow = () => SEN; // tick 每帧写，senLive 读（lib-ac.js 的 updates 在方案 tick 之前跑，晚一帧，看不出来）
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0, old = OLD();
    S.tick(dt, mode, { after: fx && t >= TL.off2, upOn: !fx, dnOn: false, face: fx ? (r, f) => (r.j === 0 && f ? face1(t) : f) : null });
    if (fx && FCUS[0]?.air) FCUS[0].air(10, 1 - 0.6 * span(t, ...TL.fan)); // 1F 风盘不再高速猛吹：送风弱一截
    groups.tick(dt, mode);
    pr.tick(dt, mode);
    // 弧线：F18G 上云 / 下发、云 → W01P（只有 4G 画弧线）
    const upF = inSpan(LIB, M, TL.up) ? 1 : 0, dnF = inSpan(LIB, M, TL.dnF) ? 1 : 0, dnW = inSpan(LIB, M, TL.dnW) ? 1 : 0;
    for (const pair of f18Arcs) pair.forEach((a, i) => { const mine = on && (i === 1) === !old; a.up(dt, mine ? upF : 0, X.camera); a.dn(dt, mine ? dnF : 0, X.camera); });
    wArcs.forEach((l, i) => l(dt, on && (i === 0) === old ? dnW : 0, X.camera));
    fxGuide.tick(dt);
    // ④ 总览：屋面几块编号牌（不做气泡）让开两间客房的气泡牌、安装进度卡、讲解条，互相也让开（plans/ov-spread.js；fxGuide 摆完气泡以后再量）
    spreadTags([OV.eb, OV.nb, OV.pcab, OV.hdr], [OV.r1, OV.r2], undefined, on && ovOn());
    if (!on) { if (glows) for (const g of Object.values(glows).flat()) g.visible = false; return; }
    // 方式一电控箱里那根 220V（lib-ac.js 画的，挂在天线那一步 ant）：这一条自己画了一根挂在卡装那一步（c6pw，见下面），共用那根收起，免得两根叠着
    if (PW0) PW0.visible = false;
    LIB.nbW = old ? 0 : LIB.stage === 6 ? Math.max(1, Math.round(LIB.qty?.chillers ?? 1)) : 1;
    // ④ 方式一卡装那步（镜头 ebIn6 拉进箱里正对导轨）：主控板上方那块「管着 8 台模块」的小牌（lib-ac.js 画的）在画面上沿外、会压 W01P 的名字牌，收起
    boardTag ??= EB?.children.find((o) => o.isCSS2DObject && /管着 8 台模块/.test(o.element.textContent)) ?? false;
    if (boardTag && LIB.stage === 4 && plan.steps?.[window.__lib?.S?.step ?? -1]?.cam === "ebIn6") boardTag.userData.hidden = true;
    // 读数：出水设定 7 → 9 ℃ 一格（0.5 ℃）一格、机组功率滚动；变频器 50 → 40 Hz；泵、温差
    const kSet = fx ? span(t, ...TL.set) : 0, sup = fx ? 7 + Math.round(4 * kSet) / 2 : 7, kC = fx ? span(t, ...TL.chl) : 0;
    const kHz = fx ? span(t, ...TL.hz) : 0, kP = fx ? span(t, ...TL.pump) : 0, kD = fx ? span(t, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kHz), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD, vSet = fx && t >= TL.vset[0] ? 40 : 50;
    plan.fxFlow = 1 - 0.2 * kP;
    Object.assign(SEN, { sup, dT, moving: fx && inSpan(LIB, M, TL.dt) });
    const outC = 7 + 2 * kC;
    html(chlTag, `${RF} · 风冷模块组（8 台，算 1 台主机）｜出水 ${kC > 0 ? old_("7") : ""}<b>${outC.toFixed(1)} ℃</b>${kC > 0 ? "" : " 常年不调"}<br>机组功率 <b>${Math.round(120 - 12 * kC)} kW</b>${kC >= 1 ? " ↓ 约 10%" : ""}（示意）`, { "tag-warn": kC === 0, "tag-cmd": kC > 0, "tag-a3moving": fx && inSpan(LIB, M, TL.chl) });
    ctx.out7Tag && (ctx.out7Tag.userData.hidden = true); // 共用那块不带位置，这一条用 chlTag
    ctx.kwTag && (ctx.kwTag.userData.hidden = true);
    html(pumpTag, `${RF} · 冷冻水泵｜1# <b>${hzP} Hz</b>${hzP >= 50 ? " 满转" : " ↓"}${has("pPow") ? ` · <b>${kP >= 1 ? "9.9 kW ↓ 约 10%" : `${(11 - 1.1 * kP).toFixed(1)} kW`}</b>（示意）` : ""} · 2# 备用`, { "tag-warn": hzP >= 49, "tag-cmd": hzP < 49 });
    html(dtTag, `${RF} · 供、回水总管｜供水 ${sup} ℃ → 回水 ${(sup + dT).toFixed(1)} ℃<br>温差 <span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>${dT >= 2.55 ? old_("2.5") : ""}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? "偏小，水量过大" : "合适"}`, { "tag-warn": dT < 3, "tag-cmd": dT >= 3, "tag-a3moving": fx && inSpan(LIB, M, TL.dt) });
    html(vfdTag, `${RF} · 原有水泵柜｜冷冻泵变频器 × 2 ${vSet < 50 ? `设定 <b>40 Hz</b> · 输出 ` : ""}<b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`, { "tag-warn": hzV >= 50, "tag-cmd": hzV < 50 });
    // 牌子只在相关那一步出（lib-ac.js 每帧先按步骤键开好，这里同一帧再关）
    const ti = LIB.tourI ?? 0;
    if (LIB.stage === 1 && ti !== 2) pumpTag.userData.hidden = dtTag.userData.hidden = true;
    if (LIB.stage === 1) vfdTag.userData.hidden = true;
    if (fx) {
      if (!(local6(S6.vfd) || fxFull())) vfdTag.userData.hidden = true;
      if (!(local6(S6.slow) || fxFull())) pumpTag.userData.hidden = true;
      if (!(local6(S6.sen) || local6(S6.slow))) dtTag.userData.hidden = true; // 全显示不出（和泵牌、机组牌挤在屋面上方）
      if (W01?.w01?.userData?.tag && !local6(S6.w01)) W01.w01.userData.tag.userData.hidden = true; // W01P 名字牌只在看电控箱那一步出（别的镜头里露在画面边上）
      if (fxFull()) vfdTag.userData.hidden = true; // 全显示镜头看客房和屋面主机，变频器在柜里看不见
    }
    // 第 3 步设定牌、第 4 步 W01P 指令牌、第 6 步 FQ24 牌、云旁牌、全局「收到」牌的字
    const fl = t >= TL.flash[0], u = fl ? (t - TL.fan[0]) / (TL.fan[1] - TL.fan[0]) : 0;
    html(setF, `1F 客房 · F18G｜设定 ${fl ? old_("16") : ""}<b>${fl ? 26 : 16} ℃</b> · 风速 ${u > 0 ? old_("高") : ""}<b>${u > 0 ? FAN(Math.min(1, u)) : "高"}</b>`, { "tag-a3moving": fx && inSpan(LIB, M, [TL.flash[0], TL.fan[1]]) });
    const wWhere = old ? `${RF} · 8# 主控模块电控箱` : `${RF} · 水泵柜东边的飞奕箱`;
    html(wGot, `${wWhere}｜W01P 收到云平台的指令`);
    html(cmdW, `${wWhere}｜W01P 经 485 → 主控板：出水设定 ${t >= TL.set[0] ? old_("7") : ""}<b>${sup} ℃</b>`, { "tag-a3moving": fx && inSpan(LIB, M, TL.set) });
    html(fqTag, `${old ? `${RF} · 原有水泵柜` : `${RF} · 飞奕箱`}｜<b>FQ24</b> 收到温差 2.5 ℃：水送多了 → 降到 40 Hz`);
    html(cloudSay, t < TL.at[S6.f18] ? "楼外 · 飞奕云平台｜1F 设得太低、2F 空房开着 → 改" : t < TL.at[S6.w01] ? "楼外 · 飞奕云平台｜发回两台 F18G" : "楼外 · 飞奕云平台｜末端少开了 → 出水可以调高");
    for (const tg of [...upTag, ...gotTag]) if (Math.abs(tg.position.x - f18x()) > 1e-4) tg.position.x = f18x();
    if (Math.abs(setF.position.x - f18x()) > 1e-4) setF.position.x = f18x();
    wGot.position.set(...wTop());
    cmdW.position.set(...wTop());
    fqTag.position.set(...(old ? V(LPC.g, [0, 2.75, 0.35]) : V(NB.g, [0, NB.h + 0.4, 0.1])));
    runTag.position.set(...(old ? V(LPC.g, [0, 2.5, 0.35]) : V(NB.g, [0, NB.h + 0.45, 0.1])));
    // ④ 总览编号牌（方式一 5 处、方式二 4 处）
    if (ovOn()) {
      // 屋面三块编号牌往三个方向散开（11-18 复核：一屏 5 处挤在一起，800 宽时互相压；照 01 第 4 条只挪开叠住的牌子，不做气泡）：
      //   总管那块往西、电控箱那块在模块组正上方高处、水泵柜 / 飞奕箱那块往东（还在屋面上）；c6inst0 把这几点也框进来
      OV.eb.position.set(...OV_AT.eb);
      OV.nb.position.set(...OV_AT.pcab);
      OV.pcab.position.set(...OV_AT.pcab);
      OV.hdr.position.set(...OV_AT.hdr);
      // 两间客房上下只隔一层（3.3 m），两行的气泡牌在窄框里上下碰在一起：改成一行（装在哪个盒里，讲解里写了）
      const L1 = ctx.loc1 ?? ((a, b) => `${a}｜${b}`);
      html(OV.r1, L1(`${RM1} · 床头墙上`, `<b>②</b> 换 <b>F18G</b>`));
      html(OV.r2, L1(`${RM2} · 床头墙上`, `<b>③</b> 换 <b>F18G</b>`));
      html(OV.hdr, L(`${RF} · 供水、回水总管`, `<b>${old ? "⑤" : "④"}</b> 温度传感器 × 2`));
    }
    // 变频器屏幕：485 指令一到先闪两下「40.00」，再按减速时间显示输出频率，50.00 连续降到 40.00
    const setOn = fx && t >= TL.vset[0] && t < TL.vset[1];
    for (const l of vfdLcd) l(setOn ? (Math.floor((t - TL.vset[0]) / 0.1) % 2 ? "" : "40.00") : (50 - 10 * kHz).toFixed(2), "Hz");
    // 485 光点（接线：贴着线跑）。③：W01P → 主控板（第 4 步局部）、传感器 → FQ24（第 6 步）、FQ24 → 变频器（第 7 步）；④ 接 485 那一步来回跑
    const lin = (a) => (fx && t > a[0] && t < a[1] ? (t - a[0]) / (a[1] - a[0]) : null);
    const loop = (key) => { if (fx || !LIB.handOn || !has(key) || !LIB.anim.has(key)) return null; const k = (T % 2.4) / 1.2; return k <= 1 ? k : 2 - k; };
    const hw = lin(TL.hand) ?? loop(old ? "w1w" : "nWw");
    if (old) W01?.hand?.(hw);
    else nWwDot(hw);
    const kS = lin(TL.sen);
    (old ? otwDots : ntwDots).forEach((d) => d(kS));
    (old ? o485Dot : n485Dot)(lin(TL.vfd) ?? loop(old ? "o485" : "n485"));
    // 第 6 步：两根传感器线亮起来（同一份几何叠一层亮绿，一亮一暗）
    //   第 4 步局部：W01P → 主控板那根 485 线也亮（方式一电控箱里 w1w、方式二飞奕箱拉过去的 nWw）；第 7 步：FQ24 → 两台变频器那根（o485 / n485）——照 01 第 3 条第 5 步，光点贴着亮起来的线跑
    glows ??= window.__libA ? { old: glowOf("otw"), new: glowOf("ntw"), wO: glowOf("w1w"), wN: glowOf("nWw"), vO: glowOf("o485"), vN: glowOf("n485") } : null;
    if (glows) {
      const g = local6(S6.sen), gw = local6(S6.w01) && LIB.fxT >= TL.hand[0], gv = local6(S6.vfd);
      GLOW.opacity = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(T * 6));
      for (const m of glows.old) m.visible = g && old;
      for (const m of glows.new) m.visible = g && !old;
      for (const m of glows.wO) m.visible = gw && old;
      for (const m of glows.wN) m.visible = gw && !old;
      for (const m of glows.vO) m.visible = gv && old;
      for (const m of glows.vN) m.visible = gv && !old;
    }
    const n = Math.round(LIB.qty?.stats ?? 2), extra = LIB.stage === 6 && n > 3;
    moreStats.userData.hidden = !extra;
    if (extra) html(moreStats, `另有 <b>${n - 3}</b> 个原温控器（画面只有 3 层客房，清单照填的数）`);
  }
  return { plan, tick, region: ["mods", "rooms", "pumps", "pcab", "pipes"] };
}
