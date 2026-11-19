// 方案库 · 风冷热泵 · 小投资 · 第 5 条「主机 + 已有变频器 + 室内温度计」（原文第 108 行，10%*80%：W01P 每台主机一个；30W开关电源 每台主机一个；4G温湿度 每个典型房间装一个；
//   FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。网址 ?lib=5，方案号 11。
// 2026-11-18 晚照 01 第 4 条（plans/a4.js + a4-fx.js，11-18 定型）改：② 推荐产品忽闪、室内温度计二选一 + 对比卡、③ 点着翻的 8 步（plans/c5-fx.js）、
//   ④ 总览「要装 5 处」+「第 N 处｜」+ 卡导轨 + 先选温度计 +「5 处都装好」、牌子先写在哪、云挪到楼外。
// 就是第 2 条（W01P + 客房温度计，调出水温度）加第 4 条（FQ24 + 两支温度传感器，按温差调水泵）：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源进主控模块电控箱，FQ24 + 75W开关电源进原有水泵柜下排导轨。
//   方式二 new「新加飞奕箱」：照 01 第 4 条「一台设备一个箱子、挨着原有柜子」——W01P 在主控模块电控箱正下方的飞奕标准箱里（plans/c12-box.js，和第 1、2 条一样），
//     FQ24 在原有水泵柜东边的飞奕水泵控制箱里（和第 4 条一样）。11-18 前方式二是 W01P、FQ24 挤在水泵柜旁一个箱子里、485 从屋面那头拉过来，改了。
// 控制：W01P 按客房实测温度（温度计自带 4G 上云）由云平台下发调出水温度；FQ24 按供回水温差在现场调水泵（原文没写 FQ24 怎么上云，不画）。
// 数字（客房 24.5 ℃、出水 7 → 9 ℃、机组 120 → 108 kW、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、水泵 11 → 9.9 kW）都是教学示意，不是实测。
import { THREE } from "../kit/exhibit-kit.js";
import { pipe } from "../kit/equipment.js";
import { mountGroups, mountPumpRow } from "../lib-rows.js";
import { span, live } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { createGuide } from "../fx-guide.js";
import { TL, S5, fx5, fx5Way, inSpan, camAt } from "./c5-fx.js";
import { loc, loc1, RF, ROOM } from "./loc-tag.js";
import { mountBox, ebSpot } from "./c12-box.js";
import { mountSensors, sensorPick, useSensor, PICK_KEY } from "./c2-rooms.js";
import { vfdLcds, VFD_X } from "./vfd-lcd.js";
import { spreadTags } from "./ov-spread.js";

export const META = { mode: 11, name: "风冷热泵 · 主机 + 已有变频器 + 室内温度计", products: ["W01P", "30W开关电源", "4G温湿度", "FQ24", "温度传感器"] };

export default function planC5(ctx) {
  const { X, LIB, item, world, ROOF, FLOORS, PXS, PZ, PUMPS, SIG, CLOUDV, W01, EB, M8, LPC, NB, NB_AT, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, R_AT, sS, sR, oFq, nFq, oPsu, nPsu,
    ROOMS, SX, WZ, MODS_C, VIEW, ptBox, union, box3, cabBox, ebBox, modsBox, roomBox, V, link, ORANGE, BLUE, GREEN, TG, has, o485Dot, n485Dot, otwDots, ntwDots, O_SPOT, N_SPOT, RINGS = [] } = ctx;
  const M = META.mode, PRE = "c5b";
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new";
  const nm = (k) => `${PRE}${k}`;
  const F = FX_TABLE[5];
  const X1 = ctx.X1 ?? 8.4;
  const CLOUD5 = [X1 + 1.6, ROOF - 0.8, 0.6]; // 楼东墙外、3F 和屋面之间（照第 2 条）
  const S_DIR = [0.3, 0.32, 1];
  const MC = [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6];
  const FIS = [0, 1];
  const html = (t, h, cls) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    if (cls) for (const [c, v] of Object.entries(cls)) t.element.classList.toggle(c, v);
  };
  let plan = null;
  const mine = () => LIB.open && LIB.plan?.mode === M;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const fxNow = () => mine() && LIB.stage === 5 && LIB.fx;
  const t = () => LIB.fxT;
  const playing = () => fxNow() && t() < TL.dur;
  const wide = () => playing() && !!LIB.fxWide;
  const inStep = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local = (i) => playing() && !wide() && inStep(i);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; }
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[LIB.tourI ?? 0]?.cam ?? st?.cam ?? null;
  };
  const pickStep = () => LIB.stage === 4 && !!LIB.anim?.has(PICK_KEY);
  const compare = () => mine() && (LIB.stage === 2 || LIB.stage === 3 || pickStep());
  const nearWall = () => LIB.stage === 4 || /^c5(cmp|rooms|rec1)$/.test(camNow() ?? "");

  // ---------- ① 牌子（先写在哪） ----------
  for (const i of FIS) item(() => has("rfeel") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, loc(ROOM(i + 1), "其实已经 <b>24.5 ℃</b> · 够凉了"), [SX + 1.3, FLOORS[i] + 1.6, WZ + 0.3], `${TG} tag-warn`));
  item(() => has("nosee") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, loc(RF, "<b>？</b> 机组常年出 7 ℃、水泵一直 50 Hz：没人知道房间已经够凉"), [MC[0], ROOF - 0.55, 5.1], `${TG} tag-warn`));
  // ---------- 共用件 ----------
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: isNew, cloudOut: true, fyBox: () => ({ g: box.FB.g, tip: box.tip }) }); // cloudOut：⑤ 的云在楼外；fyBox：⑤ 复制的模块组方式二也各带一个飞奕箱（lib-rows.js）
  const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1, mergeSys: true }); // mergeSys：⑤ 水系统 2、3 的牌合成一块（lib-rows.js）
  const moreRooms = X.tag(world, "", [SX + 1.6, FLOORS[0] - 0.55, WZ + 0.5], `${TG} tag-warn`);
  const box = mountBox(ctx, { M, isNew, pre: PRE });
  const spotE = ebSpot(ctx, { M, isOld });
  const sen = mountSensors(ctx, { M, fis: [0, 1, 2], cmp: FIS, compare, near: nearWall });
  const lcds = vfdLcds(LPC, VFD_Z);
  item(() => LIB.stage !== 6, [M], ...lcds.map((l) => l.mesh));
  const vfdBox = () => union(...VFD_X.map((x) => new THREE.Box3().setFromPoints([[x - 0.13, 1.29, VFD_Z - 0.4], [x + 0.13, 1.74, VFD_Z + 0.01]].map((p) => new THREE.Vector3(...V(LPC.g, p))))));
  // FQ24、温度传感器自己的名字牌先写在哪（照第 4 条）
  if (oFq?.userData?.label) ctx.locSwap?.(oFq.userData.label, loc(`${RF} · 水泵柜下排导轨`, "<b>FQ24</b>：按温差调冷冻水泵 1#、2#"));
  if (nFq?.userData?.label) ctx.locSwap?.(nFq.userData.label, loc(`${RF} · 飞奕水泵控制箱里`, "<b>FQ24</b>：按温差调冷冻水泵 1#、2#"));
  const SEN = [[sS, "供水总管"], [sR, "回水总管"]];
  for (const [g, where] of SEN) if (g?.userData?.tag) ctx.locSwap?.(g.userData.tag, loc(`${RF} · ${where}`, "<b>温度传感器</b>：测供回水温差，信号线接 FQ24"));
  if (oPsu?.g) ctx.snapAlso?.(oPsu.g, "o24");
  if (nPsu?.g) ctx.snapAlso?.(nPsu.g, "n24");

  // ---------- 位置 ----------
  const MODS_TOP = [MODS_C[0], ROOF + 3.3, MODS_C[2]];
  const PUMPS_AT = [(PXS[0] + PXS[1]) / 2, ROOF + 0.7, PZ];
  const PUMP_TOP = [PUMPS_AT[0], ROOF + 2.0, PZ + 0.3];
  const EB_TOP = V(EB, [0.0, 1.05, 0.2]);
  const CMD_EB = V(EB, [0.0, 0.75, 0.2]), CMD_BOX = V(box.FB.g, [0, 0.2, 0.45]);
  const cabTop = () => (isOld() ? V(LPC.g, [0, 2.62, 0.2]) : V(NB.g, [0, NB.h + 0.5, 0.1]));
  const CLOUD_SAY = [CLOUD5[0] - 1.9, CLOUD5[1] + 0.75, CLOUD5[2]];
  const ROOM_SIDE = [SX + 1.4, FLOORS[1] + 1.9, WZ + 0.4];
  const WIRE_AT = [-1.6, ROOF + 0.55, 1.9];
  const DT_AT = [S_AT[0] + 2.6, S_AT[1] + 1.35, S_AT[2] + 0.2];
  const DT_END = [S_AT[0] - 1.8, ROOF + 4.4, S_AT[2]]; // ③ 最后一步、全显示：挪到机组读数牌左上方（画面里机组读数牌、泵牌已经占了中间两行，11-18 自测原来叠 359 px²）
  const CZ_FRONT = () => LPC.g.position.z + LPC.inside.position.z + 0.045;

  // ---------- ③ 牌子 ----------
  const nowTag = item(() => local(S5.now), [M], X.tag(SIG, loc(`${RF} · 风冷模块机组（8 台一组）`, "现在出水 <b>7 ℃</b>，按最热天供冷"), MODS_TOP, `${TG} tag-warn`));
  item(() => wide() && inStep(S5.now), [M], X.tag(SIG, `${RF} · 风冷模块机组｜照样出 <b>7 ℃</b>；冷冻泵一直 <b>50 Hz</b>`, MODS_TOP, `${TG} tag-warn`));
  item(() => wide() && inStep(S5.now), [M], X.tag(SIG, `1F、2F 客房｜其实已经 <b>24.5 ℃</b>，够凉了`, ROOM_SIDE, `${TG} tag-warn`));
  item(() => wide() && inStep(S5.up), [M], X.tag(SIG, `1F、2F 客房｜温度计把实测温度报上云`, ROOM_SIDE, TG));
  item(() => fxNow() && t() >= TL.say && (!playing() || t() < TL.at[S5.sig]), [M], X.tag(SIG, "楼外 · 飞奕云平台｜客房都够凉 → 出水可以调到 <b>9 ℃</b>", CLOUD_SAY, `${TG} tag-cmd`));
  const dnTag = item(() => wide() && inStep(S5.down), [M], X.tag(SIG, "", EB_TOP, `${TG} tag-cmd`));
  // 指令牌只在讲它的那一步出：全显示 / 最后一步画面里已有机组、水泵、温差三块结果牌，再加两块指令牌挤成一团（11-18 自测截图）
  const cmdW = item(() => playing() && t() >= TL.hand[0] && inStep(S5.down), [M], X.tag(SIG, "", CMD_EB, `${TG} tag-cmd`));
  const effTag = item(() => fxNow() && inStep(S5.eff), [M], X.tag(SIG, "", MODS_TOP, TG));
  const wireTag = item(() => fxNow() && inStep(S5.sig), [M], X.tag(world, "", WIRE_AT, `${TG} tag-note`));
  const senLive = SEN.map(([g]) => item(() => fxNow() && inStep(S5.sig), [M], X.tag(world, "", g ? [g.position.x, g.position.y + 0.55, g.position.z] : [0, 0, 0], TG)));
  const cmdF = item(() => playing() && t() >= TL.calc && inStep(S5.sig), [M], X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`));
  const pdTag = item(() => wide() && inStep(S5.slow), [M], X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`));
  item(() => wide() && inStep(S5.slow), [M], X.tag(world, `${RF} · 冷冻水泵｜跟着转慢`, PUMP_TOP, TG));
  const runTag = item(() => stepIs("run") && mine(), [M], X.tag(world, loc(`${RF} · 水泵柜`, "<b>通电接管</b>：FQ24 存好变频器原参数，按温差在现场调频"), [0, 0, 0], `${TG} tag-note`));

  // ---------- 飞线、光点 ----------
  const ARC = { dots: 3, speed: TL.dotSpeed, opacity: 0.9, near: 0.07, far: 0.24 };
  const upW = FIS.map((fi) => (ROOMS?.[fi]?.tip ? link(SIG, ROOMS[fi].tip, CLOUDV, { ...ARC, color: BLUE, lift: 1.0 }) : () => {}));
  const upB = FIS.map((fi) => { const tp = sen.BATS.find((b) => b.fi === fi)?.tip; return tp ? link(SIG, tp, CLOUDV, { ...ARC, color: BLUE, lift: 1.0 }) : () => {}; });
  const downO = link(SIG, CLOUDV, W01.antTip, { ...ARC, color: ORANGE, lift: 0.7, opacity: 0.95 });
  const downN = box.tip ? link(SIG, CLOUDV, box.tip, { ...ARC, color: ORANGE, lift: 0.7, opacity: 0.95 }) : () => {};
  const bigDot = (parent, curve) => {
    if (!parent || !curve) return () => {};
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: "#16e06e", toneMapped: false, depthTest: false, transparent: true }));
    m.scale.setScalar(0.018);
    m.renderOrder = 13;
    m.visible = false;
    parent.add(m);
    return (u) => { m.visible = u !== null; if (m.visible) m.position.copy(curve.getPointAt(Math.min(1, Math.max(0, u)))); };
  };
  const handO = bigDot(EB, W01.curve), handN = bigDot(M8.g, box.c485);
  // ③ 第 5 步：两根传感器信号线上叠一根一闪一闪的亮绿线（照第 4 条）
  const GLOWM = new THREE.MeshBasicMaterial({ color: "#7dffa8", transparent: true, opacity: 0.9, toneMapped: false });
  let senGlow = null;
  const findGlow = () => {
    const its = window.__libA?.ITEMS, pipes = window.__scene?.PIPES;
    if (!its || !pipes) return null;
    const make = (k) => its.filter((it) => it.key === k).flatMap((it) => it.objs).filter((o) => o?.isMesh).map((m) => {
      const e = pipes.find((x) => x.mesh === m);
      if (!e) return null;
      const g = pipe(world, e.points.map((p) => p.toArray()), 0.012, GREEN);
      Object.assign(g, { material: GLOWM, visible: false });
      Object.assign(g.userData, { lib: ctx.ALL_LIB, wire: false });
      return g;
    }).filter(Boolean);
    return { old: make("otw"), new: make("ntw") };
  };

  // ---------- 指引（fx-guide.js） ----------
  const pumpG = (i) => () => PUMPS[i]?.g;
  const fq24 = () => (isOld() ? oFq : nFq);
  const ovOn = () => mine() && LIB.stage === 4 && LIB.anim?.has("ov") && !LIB.installWide;
  const guide = createGuide(ctx)
    .arrow(() => mine() && LIB.stage === 1 && /c5pumps/.test(camNow() ?? ""), pumpTag, pumpG(0), { glow: false })
    .arrow(() => mine() && LIB.stage === 1 && /c5pumps/.test(camNow() ?? ""), pumpTag, pumpG(1), { glow: false })
    .arrow(() => local(S5.now), nowTag, modsBox, { glow: false })
    .arrow(() => local(S5.now), pumpTag, pumpG(0), { glow: false })
    .arrow(() => local(S5.down) && isOld(), cmdW, () => W01.w01)
    .arrow(() => local(S5.down) && isNew(), cmdW, () => box.w)
    .arrow(() => local(S5.eff), effTag, modsBox, { glow: false, dim: false })
    .focus(() => local(S5.sig) && t() >= TL.sig[1] - 0.25 && isOld(), [oFq].filter(Boolean)) // 读数跑到了，FQ24 发浅蓝光（focus 只认三维件数组，不认函数）
    .focus(() => local(S5.sig) && t() >= TL.sig[1] - 0.25 && isNew(), [nFq].filter(Boolean))
    .arrow(() => local(S5.sig) && t() >= TL.calc, cmdF, fq24)
    .arrow(() => inStep(S5.vfd), vfdTag, vfdBox, { glow: false })
    .arrow(() => local(S5.slow), pumpTag, pumpG(0), { dash: () => t() < TL.pump[1], glow: false, dim: false })
    .arrow(() => local(S5.slow), pumpTag, pumpG(1), { dash: () => t() < TL.pump[1], glow: false, dim: false });

  // ---------- 镜头（名字带 c5 前缀） ----------
  const rooms2 = () => box3([SX - 0.9, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[1] + 2.5, WZ + 0.6]);
  const rooms3 = () => box3([SX - 0.9, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[2] + 2.5, WZ + 0.6]);
  const pumpsBox = () => box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]);
  const wall = (fi) => box3([SX - 0.75, FLOORS[fi] + 0.95, WZ], [SX + 0.35, FLOORS[fi] + 3.15, WZ + 0.3]);
  const boxOf = () => (isOld() ? cabBox(LPC, 0.1) : union(cabBox(NB, 0.1), cabBox(LPC, 0)));
  VIEW.c5sec = () => ({ box: union(rooms2(), modsBox(), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.4)), dir: [0.45, 0.25, 1], pad: 1.05 });
  VIEW.c5pumps = () => ({ box: union(pumpsBox(), ptBox(PUMP_TOP, 0.3), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.35)), dir: [0.3, 0.3, 1] });
  VIEW.c5rooms = () => ({ box: rooms2(), dir: [0.3, 0.15, 1] });
  VIEW.c5cmp = () => ({ box: wall(0), dir: [0.12, 0.06, 1], pad: 1.1 });
  VIEW.c5pick = () => ({ box: wall(0), dir: [0.1, 0.05, 1], pad: 1.05 });
  VIEW.c5th = () => ({ box: box3([SX - 0.6, FLOORS[0] + 0.95, WZ], [SX + 0.25, FLOORS[0] + 2.0, WZ + 0.2]), dir: [0.15, 0.08, 1], pad: 1.05 }); // 上沿 2.0 m：温度计头顶的读数名字牌也框进来
  VIEW.c5ebIn = () => ({ box: ebBox(0.05), dir: [1, 0.2, 0.35], pad: 1.15 });
  VIEW.c5vfdO = () => ({ box: union(VIEW.vfd485().box, ptBox(V(LPC.inside, [0.19, 0.53, 0.12]), 0.12)), dir: [0.12, 0.15, 1] });
  VIEW.c5recO = () => ({ box: union(VIEW.pcabIn().box, ptBox(V(LPC.g, [0, 0.32, 0.45]), 0.25)), dir: [0.12, 0.2, 1] });
  VIEW.c5recN = () => ({ box: union(cabBox(NB, 0.5), ptBox(V(NB.g, [0.55, 0.3, 0.12]), 0.3)), dir: [0.3, 0.2, 1] });
  VIEW.c5oPow = () => ({ box: union(ptBox(V(LPC.inside, [0.12, 0.7, 0.05]), 0.2), ptBox(V(LPC.inside, [-0.05, 0.9, 0.05]), 0.08)), dir: [0.1, 0.12, 1], pad: 1.04 });
  VIEW.c5nPow = () => ({ box: union(cabBox(NB, 0.05), ptBox([3.88, ROOF + 1.0, CZ_FRONT()], 0.15)), dir: [0.25, 0.15, 1], pad: 1.02 });
  VIEW.c5link = () => ({ box: union(cabBox(NB, 0.1), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [-0.42, 0.3, 0]), 0.2)), dir: [0.35, 0.2, 1] });
  VIEW.c5up = () => ({ box: union(modsBox(), ebBox(0.3), rooms2(), boxOf(), ptBox(CLOUD5, 0.9)), dir: S_DIR });
  VIEW.c5p = () => ({ box: union(modsBox(), pumpsBox(), ptBox(MODS_TOP, 0.4), ptBox(PUMP_TOP, 0.3)), dir: [0.3, 0.42, 1] });
  VIEW.c5ci = () => ({ box: union(ebBox(0.1), ptBox(CMD_EB, 0.12)), dir: [1, 0.25, 0.5], pad: 1.1 });
  VIEW.c5cbi = () => ({ box: union(box.ebAndBox(), ptBox(CMD_BOX, 0.12)), dir: [1, 0.2, 0.55], pad: 1.06 });
  VIEW.c5eff = () => ({ box: union(modsBox(), ebBox(0.3), ptBox(MODS_TOP, 0.4)), dir: [0.35, 0.38, 1] });
  VIEW.c5wireO = () => ({ box: union(ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(LPC, 0), ptBox(WIRE_AT, 0.3)), dir: [0.12, 0.75, 1] });
  VIEW.c5wireN = () => ({ box: union(ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(NB, 0), cabBox(LPC, 0), ptBox(WIRE_AT, 0.3)), dir: [0.12, 0.75, 1] });
  VIEW.c5vfdFx = () => ({ box: union(vfdBox(), ptBox(V(LPC.g, [0, 1.84, 0]), 0.08)), dir: [0.06, 0.08, 1], pad: 1.06 });
  VIEW.c5fx = () => ({ box: union(modsBox(), pumpsBox(), ebBox(0.3), cabBox(LPC, 0.4), ptBox(MC, 0.4)), dir: [0.25, 0.55, 1] }); // 不框 DT_END：框进来镜头就退远、牌子又挤回一起
  VIEW.c5wide = () => ({ box: union(modsBox(), pumpsBox(), ebBox(0.3), rooms2(), boxOf(), ptBox(MODS_TOP, 0.3), ptBox(ROOM_SIDE, 0.3), ptBox(CLOUD5, 0.7), ptBox(CLOUD_SAY, 0.4)), dir: S_DIR });
  // ④ 总览（11-18 晚协调窗口复核：楼只占画面中间一小块、5 块编号牌挤成一摞）：画面又宽又矮（讲解条和上面之间只剩二百多像素），楼是高的，
  //   所以按高度取景——只框 5 处安装位本身（屋面 · 电控箱 / 水泵柜 / 总管，1F、2F 客房后墙），不框屋面上空那块牌子；从南边、仰角放低一点（0.2）看，
  //   屋面那一截不占太多高度。编号牌摆在各自安装位的左右两边（画面横着有空），不叠在一起
  VIEW.c5inst0 = () => ({ box: union(ebBox(0.1), boxOf(), ptBox(S_AT, 0.4), ptBox(R_AT, 0.4), box3([SX - 0.6, FLOORS[0] + 1.0, WZ], [SX + 0.6, FLOORS[1] + 2.0, WZ + 0.3]), ptBox(V(EB, [0.0, 2.8, 0.2]), 0.3)), dir: [0.25, 0.2, 1], pad: 1.02 }); // 最后一项：① 那块牌（挂在电控箱上方 1.9 m），首页嵌着时不被进度卡盖
  VIEW.c5row = () => ({ box: union(groups.box(), pr.box(), ptBox(groups.cloud, 0.6)), dir: [0.35, 0.7, 1] }); // 云在楼外（cloudOut），一起框进来
  VIEW.c5rooms6 = () => ({ box: rooms3(), dir: [0.3, 0.2, 1] });
  VIEW.c5pump6 = () => ({ box: pr.box(), dir: [0.3, 0.6, 1] });

  // ---------- ④ 总览「要装 5 处」：① 主控模块电控箱（方式二电控箱下的预留位）② 水泵柜（方式二柜东边预留位）③ 总管两支 ④ ⑤ 1F、2F 客房墙上 ----------
  const roomSpot = FIS.map((fi) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.45), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }));
    m.userData.ovOnly = true;
    g.add(m);
    g.position.set(SX - 0.2, FLOORS[fi] + 1.5, WZ + 0.012);
    world.add(g);
    g.userData.lib = [M];
    item(() => ovOn(), [M], g);
    ctx.ovSpot?.(g);
    return g;
  });
  // 5 处一屏太挤（照 01 第 4 条 11-18：编号牌不做气泡，只把牌子摆开、不互相压）；安装位照样浅蓝一亮一暗
  // 编号牌位置：① 电控箱正上方一点（屋面模块顶上）；② 水泵柜东边；③ 供水总管那支的西边；④⑤ 客房后墙那台温度计的东边（tick 里按装法摆 ②）
  const OV_E = V(EB, [0.0, 1.9, 0.2]), OV_H = [S_AT[0] - 3.0, ROOF + 0.8, S_AT[2]];
  const ovE = item(() => ovOn(), [M], X.tag(SIG, "", OV_E, `${TG} tag-note`));
  const ovP = item(() => ovOn(), [M], X.tag(world, "", [0, 0, 0], `${TG} tag-note`));
  const ovH = item(() => ovOn(), [M], X.tag(world, loc(`${RF} · 供水、回水总管`, "<b>③</b> 温度传感器 × 2"), OV_H, `${TG} tag-note`));
  const ovR = FIS.map((fi, k) => item(() => ovOn(), [M], X.tag(world, loc(`${ROOM(fi + 1)} · 后墙`, `<b>${k ? "⑤" : "④"}</b> 室内温度计 × 1`), [SX + 1.6, FLOORS[fi] + 1.5, WZ + 0.3], `${TG} tag-note`)));

  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 5 处：电控箱下、水泵柜旁各挂一个飞奕箱，总管装两支温度传感器，1F、2F 客房各装一台温度计" : "这一条要装 5 处：电控箱里加 W01P、水泵柜里加 FQ24，总管装两支温度传感器，1F、2F 客房各装一台温度计",
    show: ["ov"], cam: "c5inst0", at: RF, doors: [], phase: "先看全楼：要装 5 处" });
  const SENSOR_STEPS = (cabin) => [
    { text: "第 3 处｜供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）", show: ["tS", "tR"], cam: "sens", at: RF, doors: [], phase: "总管装温度传感器" },
    { text: `第 3 处｜两支温度传感器的信号线沿屋面拉到${cabin}，接 FQ24`, show: [cabin === "水泵柜" ? "otw" : "ntw"], cam: "wires", at: RF, doors: [cabin === "水泵柜" ? "pcab" : "nbox"], phase: `信号线拉进${cabin}` },
  ];
  const ROOM_STEPS = [
    { text: "第 4、5 处｜先选温度计：两种都能用，点卡片或墙上的温度计选一种，再点卡上「确认」继续", show: [PICK_KEY, "r1", "r2"], cam: "c5pick", at: ROOM(1), doors: [], phase: "选室内温度计", cut: true, noCard: true },
    { text: "第 4、5 处｜1F、2F 客房：后墙离地 1.5 m 各装一台 4G温湿度（选的插电款），插 220V 插座（适配器转 24V）就能用", show: ["r1", "r1p", "r2", "r2p"], cam: "c5th", at: ROOM(1), doors: [], phase: "装温度计（1F、2F 各一台）" },
  ];
  const BAT_STEP = "1F、2F 客房：后墙离地 1.5 m 各装一台 4G低功耗温湿度（选的电池款），装上电池就能用，不用布线";
  const DONE = { text: "5 处都装好：W01P、两台温度计经 4G 连到飞奕云平台；FQ24 存好变频器原参数，按温差在现场调频", show: ["cloud", "run"], cam: "c5up", at: "楼外 · 飞奕云平台", pt: CLOUD5, doors: [], phase: "通电上云、FQ24 接管" };

  const W_KEYS = ["rail", "w1", "w1p", "w1w", "ant"];
  const B_KEYS = [nm("b"), nm("i"), nm("p"), nm("w"), nm("a")];
  const R_KEYS = ["r1", "r1p", "r2", "r2p"];
  const PSU_NOTE = "产品库的 75W开关电源，原文没列，按柜内实际供电核定";
  const kwNow = () => {
    if (!LIB.fx) return "120 kW";
    const p = span(t(), ...TL.roll);
    return p <= 0 ? "120 kW" : p >= 1 ? "108 kW ↓ 约 10%" : `${Math.round(120 - 12 * p)} kW`;
  };
  const outNow = () => {
    if (!LIB.fx) return "7 ℃ · 常年不调";
    const n = Math.round(10 * span(t(), ...TL.set));
    return n <= 0 ? "7 ℃ · 常年不调" : n >= 10 ? "9 ℃ ↑ 按房间温度调高" : `${(7 + n * 0.2).toFixed(1)} ℃ ↑`;
  };
  plan = {
    v2: true,
    std18: true,
    ovKey: "ov",
    ovRings: true,
    ovPump: true,
    wide: "c5wide",
    tidy: true,
    upQuiet: true,
    blinkMore: () => [oPsu?.g, nPsu?.g, ...box.blink(), ...sen.blink()].filter(Boolean),
    mode: M,
    item: "主机 + 水泵",
    fxFlow: 1,
    cloudAt: CLOUD5,
    pick: sensorPick((P, key) => useSensor(P, key, { batStep: BAT_STEP })),
    roles: {
      W01P: "接主控模块主控板的 485 口，按客房实测温度远程调出水温度；自带 4G 上云。方式一装进主控模块电控箱，方式二装在电控箱下新加的飞奕箱里",
      "30W开关电源": "导轨电源，220V 转 24V，只给 W01P 供电；每台主机一个，和 W01P 装在一起",
      "4G温湿度": "装在典型房间墙上，测实际温湿度，4G 直接上云。插电款插 220V 插座（适配器转 24V）；电池款约 2 年换一次电池",
      FQ24: "485 线手拉手接冷冻水泵 1#、2# 两台变频器，按供回水温差在现场调频；每 2 台水泵一个。方式一装进原有水泵柜，方式二装进水泵柜旁新加的飞奕箱",
      "温度传感器": "供水、回水总管各一支，测温差（进回水温度 + 变送器）；485 / 模拟量信号线接到 FQ24",
    },
    gap: "原文没写 FQ24 怎么上云：画面里 FQ24 按温差在现场调频，不上云；温度传感器接 FQ24 哪个口、FQ24 接管变频器的做法照 PRD，没核实。",
    stages: {
      1: { say: "客房其实已经够凉，机组出水还是常年 7 ℃；冷冻泵配了变频器却一直 50 Hz 满转，温差只有约 2.5 ℃。", keys: ["out7", "kw", "rfeel", "nosee", "pHz", "pDt"], doors: [], cam: "c5sec", quiet: true,
        tour: [{ label: "客房和屋面", cam: "c5sec", hold: 3.4 }, { label: "水泵和总管", cam: "c5pumps" }] },
      2: { keys: ["has485", "rsock1", "rsock2", "vfdHz", "vfd485", "slots", "r1", "r2"], doors: ["ebox"], quiet: true },
      3: { keys: [], quiet: true },
      4: { say: "一步一步装。", quiet: true, cloudScale: 1.6 },
      5: { say: F.why.join("；"), keys: ["kw", "out7", "cloud", "pHz", "pDt", "vfdHz", "pPow", ...R_KEYS], cam: "c5fx", fx: true, quiet: true, hideUplink: true, cloudScale: 1.4 },
      6: { keys: ["cloud", "r3", "r3p"], cam: "c5row", row: true, roomRow: true, pumpRow: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.4, region: ["mods", "rooms", "pumps", "pcab", "pipes"] },
    },
    ways: [
      {
        key: "old",
        name: "原有柜子里加装",
        stages: {
          2: { say: "能直接用的：电控箱里主控板自带 485 口，水泵柜里两台变频器自带 485 口、下排导轨有空位，总管上能装温度传感器；室内温度计两种都能用，看墙上的对比卡选。", keys: ["has485", "ebspot", "rsock1", "rsock2", "vfdHz", "vfd485", "slots", "oSpot", "r1", "r2"], doors: ["ebox"], cam: "c5ebIn",
            tour: [{ label: "主控模块 · 485 口", cam: "c5ebIn", hold: 3.2 }, { label: "水泵柜 · 485 口和空位", cam: "c5vfdO", hold: 3.4 }, { label: "总管上的安装位", cam: "sens", hold: 3.0 }, { label: "客房 · 温度计两种比一比", cam: "c5cmp" }] },
          3: { say: "产品装进原有柜子：电控箱里 W01P + 30W开关电源，水泵柜里 FQ24 + 75W开关电源；客房装温度计（两种选一种），总管两支温度传感器。", keys: [...W_KEYS, "wrule", "wrec", ...R_KEYS, "rrule", "rrec", "o24", "o485", "opw", "otw", "tS", "tR", "oRule", "tRule"], doors: ["ebox", "pcab"], cam: "ebRec",
            tour: [{ label: "W01P · 主控模块电控箱", cam: "ebRec", hold: 3.4 }, { label: "FQ24 · 原有水泵柜", cam: "c5recO", hold: 3.4 }, { label: "温度传感器 · 总管", cam: "sens", hold: 3.0 }, { label: "客房 · 室内温度计", cam: "c5cmp" }] },
          5: { doors: ["pcab"] },
          6: { say: "改主机台数、典型房间数、水泵台数、水系统数：屋面的模块组、客房、水泵、水泵柜里的 FQ24 跟着加减，清单跟着变。", doors: ["ebox", "pcab"] },
        },
        steps: [
          OV_STEP("old"),
          { text: "第 1 处｜打开主控模块（8#）电控箱，下部卡导轨、挂上 W01P 和 30W开关电源，再接线：箱里原有端子排 220V → 电源 → 24V → W01P", show: ["rail", "w1", "w1p"], cam: "c5ebIn", at: RF, doors: ["ebox"], phase: "卡装 W01P + 30W开关电源，接电" },
          { text: "第 1 处｜接 485 线（绿）：W01P 底下 485 端子 → 主控板 485 口", show: ["w1w"], cam: "c5ebIn", at: RF, doors: ["ebox"], hand: true, phase: "接 485 线" },
          { text: "第 1 处｜电控箱顶装 4G 吸盘天线，天线线接到 W01P；通电后指示灯亮", show: ["ant"], cam: "ebTop", at: RF, doors: ["ebox"], phase: "装 4G 天线，通电" },
          { text: "第 2 处｜打开原有水泵柜，下排导轨空位卡上 FQ24 和 75W开关电源，再接电：柜里 X1 的 220V → 电源 → 24V → FQ24", show: ["o24", "opw"], cam: "c5oPow", at: RF, doors: ["pcab"], phase: "卡装 FQ24、电源，接电" },
          { text: "第 2 处｜接 485：FQ24 的 485 短线在柜里手拉手接两台变频器的 485 口", show: ["o485"], cam: "vfd485", at: RF, doors: ["pcab"], hand: true, phase: "接 485 线" },
          ...SENSOR_STEPS("水泵柜"),
          ...ROOM_STEPS,
          DONE,
        ],
        fx: fx5Way("old", "客房实测 24.5 ℃ → 云平台 → 电控箱里的 W01P 把出水从 7 ℃ 调到 9 ℃；温差只有 2.5 ℃ → 水泵柜里的 FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）", PRE),
      },
      {
        key: "new",
        name: "新加飞奕箱",
        stages: {
          2: { say: "能直接用的：主控板、两台变频器都自带 485 口；电控箱下面、水泵柜东边都有位置挂飞奕箱，总管上能装温度传感器；室内温度计两种都能用，看对比卡选。", keys: ["has485", nm("spot"), "rsock1", "rsock2", "vfdHz", "vfd485", "slots", "nSpot", "r1", "r2"], doors: ["ebox"], cam: "c5ebIn",
            tour: [{ label: "主控模块 · 485 口", cam: "c5ebIn", hold: 3.2 }, { label: "电控箱下 · 飞奕箱的位置", cam: nm("spot"), hold: 3.0 }, { label: "水泵柜东边 · 飞奕箱的位置", cam: "nspot", hold: 3.0 }, { label: "客房 · 温度计两种比一比", cam: "c5cmp" }] },
          3: { say: "一台设备一个箱子：电控箱下飞奕标准箱装 W01P + 30W开关电源，水泵柜旁飞奕箱装 FQ24 + 75W开关电源；客房温度计、总管温度传感器照装。", keys: [...B_KEYS, nm("rule"), "nBox", "n24", "n485", "npw", "ntw", ...R_KEYS, "rrule", "rrec", "tS", "tR", "nRule", "tRule"], doors: [PRE, "nbox"], cam: nm("rec"),
            tour: [{ label: "电控箱下 · W01P 飞奕箱", cam: nm("rec"), hold: 3.4 }, { label: "水泵柜旁 · FQ24 飞奕箱", cam: "c5recN", hold: 3.4 }, { label: "温度传感器 · 总管", cam: "sens", hold: 3.0 }, { label: "客房 · 室内温度计", cam: "c5cmp" }] },
          5: { doors: ["nbox", "pcab"] },
          6: { say: "改主机台数、典型房间数、水泵台数、水系统数：屋面的模块组、客房、水泵、飞奕箱里的 FQ24 跟着加减，清单跟着变。", doors: ["nbox"] },
        },
        steps: [
          OV_STEP("new"),
          { text: "第 1 处｜主控模块电控箱正下方挨着挂一个飞奕标准箱（门上贴飞奕标）；一台主机一个", show: [nm("b")], cam: nm("hang"), at: RF, doors: [], phase: "挂飞奕箱（W01P）" },
          { text: "第 1 处｜箱里导轨卡上 30W开关电源 + W01P，再接电：220V 从旁边电控箱引过来 → 电源 → 24V → W01P", show: [nm("i"), nm("p")], cam: nm("in"), at: RF, doors: [PRE], phase: "卡装 30W开关电源 + W01P，接电" },
          { text: "第 1 处｜拉 485 线（绿）：从电控箱主控板的 485 口穿过箱壁，接到飞奕箱里 W01P 底下的 485 端子", show: [nm("w")], cam: nm("485"), at: RF, doors: ["ebox", PRE], hand: true, phase: "拉 485 线" },
          { text: "第 1 处｜W01P 的天线线从箱子北边穿出去，接吸在模块端面上的 4G 吸盘天线；通电后指示灯亮", show: [nm("a")], cam: nm("ant"), at: RF, doors: [PRE], phase: "装 4G 天线，通电" },
          { text: "第 2 处｜原有水泵柜东边挨着立一台飞奕水泵控制箱（支架落在屋面，门上贴飞奕标），先放空箱子", show: ["nBox"], cam: "nbox", at: RF, doors: [], phase: "挂飞奕箱（FQ24）" },
          { text: "第 2 处｜箱里导轨卡上 FQ24 和 75W开关电源，再接电：220V 从旁边水泵柜引过来 → 电源 → 24V → FQ24", show: ["n24", "npw"], cam: "c5nPow", at: RF, doors: ["nbox"], phase: "卡装 FQ24、电源，接电" },
          { text: "第 2 处｜接 485：FQ24 的 485 线从箱底出来，沿屋面进水泵柜，手拉手接两台变频器的 485 口", show: ["n485"], cam: "c5link", at: RF, doors: ["nbox", "pcab"], hand: true, phase: "接 485 线" },
          ...SENSOR_STEPS("飞奕箱"),
          ...ROOM_STEPS,
          DONE,
        ],
        fx: fx5Way("new", "客房实测 24.5 ℃ → 云平台 → 电控箱下飞奕箱里的 W01P 把出水从 7 ℃ 调到 9 ℃；温差只有 2.5 ℃ → 水泵柜旁飞奕箱里的 FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）", PRE),
      },
    ],
    fx: fx5({ text: "", room: "24.5 ℃ · 58%", kw: live(kwNow, "108 kW ↓ 约 10%"), out: live(outNow, "9 ℃ ↑ 按房间温度调高") }),
    calc: [
      { key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c5row" },
      { key: "rooms", label: "典型房间数", def: 2, min: 1, max: 20, cam: "c5rooms6" },
      { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20, cam: "c5pump6" },
      { key: "systems", label: "水系统数", def: 1, min: 1, max: 10, cam: "c5pump6" },
    ],
    bom: (v, way, pick) => {
      const f = Math.ceil(v.pumps / 2);
      return [
        ...(way === "new" ? [["飞奕标准箱（外箱）", v.chillers, "每台主机一个，挂在主控模块电控箱下（箱里装 30W开关电源 + W01P）"]] : []),
        ["W01P", v.chillers, way === "new" ? "每台主机一个（装在电控箱下的飞奕箱里）" : "每台主机一个（装进主控模块电控箱）"],
        ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"],
        [pick === "battery" ? "4G低功耗温湿度" : "4G温湿度", v.rooms, "每个典型房间装一个"],
        ["FQ24", f, way === "new" ? "每 2 台水泵一个（装在水泵柜旁的飞奕箱里）" : "每 2 台水泵一个（装进原有水泵柜）"],
        ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"],
        ["75W开关电源", 1, `每个装了 FQ24 的柜子一个：${way === "new" ? "水泵柜旁的飞奕箱" : "原有水泵柜"}里 FQ24 × ${f}（${PSU_NOTE}）`],
      ];
    },
  };

  // ---------- 每帧 ----------
  let T = 0;
  // ②④ 不出顶上那组「室内温度计」切换（11-19 用户看首页 108 截图：「我框出来这个按照标准应该是取消掉的」；照 01 第 4 条 a4.js 的 hidePickBar）：
  //   ② 巡看、④「选室内温度计」那步的对比卡上都能点着选（c2-rooms.js），顶上这组重复了。
  //   这组按钮是 plan-library.js 按 plan.pick 画的；pick 不能去掉（选中哪款、对比卡、交付清单、首页联动都靠它），本条只把这组藏起来。
  //   ③ 本来就不出；⑤ 配套数量没有对比卡，照旧出。讲解条每次重画都是新的一组，每帧找一次
  let pickBar = null;
  const hidePickBar = (on) => {
    const bar = on && [2, 3, 4].includes(LIB.stage) ? document.querySelector(".lib-picks") : null;
    if (bar !== pickBar) (pickBar && (pickBar.style.display = "")), (pickBar = bar);
    if (bar && bar.style.display !== "none") bar.style.display = "none";
  };
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && fxNow(), now = fx ? t() : 0, old = isOld(), play = on && playing();
    hidePickBar(on);
    box.tick(dt, mode);
    spotE.tick(dt);
    sen.tick(dt, mode);
    groups.tick(dt, mode);
    pr.tick(dt, mode);
    guide.tick(dt);
    { const k = play && now > TL.up[0] && now < TL.up[1] ? 1 : 0, b = LIB.pick === "battery";
      upW.forEach((f) => f(dt, k && !b ? 1 : 0, X.camera));
      upB.forEach((f) => f(dt, k && b ? 1 : 0, X.camera)); }
    downO(dt, play && old && now > TL.dn[0] && now < TL.dn[1] ? 1 : 0, X.camera);
    downN(dt, play && !old && now > TL.dn[0] && now < TL.dn[1] ? 1 : 0, X.camera);
    if (!on) {
      if (senGlow) for (const m of [...senGlow.old, ...senGlow.new]) m.visible = false;
      return;
    }
    LIB.nbW = 0; // 第 5 条的 W01P 不在水泵柜旁那个飞奕箱里了（11-18 改到电控箱下的飞奕标准箱）
    // ③ 读数
    const kVs = fx ? span(now, ...TL.hz) : 0, kV = Math.round(10 * kVs) / 10, kP = fx ? span(now, ...TL.pump) : 0, kD = fx ? span(now, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    const sup = fx && span(now, ...TL.set) >= 1 ? 9 : 7; // 出水改到 9 ℃ 以后供水总管跟着 9 ℃
    plan.fxFlow = 1 - 0.2 * kP;
    const kw = has("pPow") ? (kP >= 1 ? "9.9 kW ↓ 约 10%" : `${(11 - 1.1 * kP).toFixed(1)} kW`) : "";
    html(pumpTag, LIB.stage !== 5 ? loc(`${RF} · 冷冻水泵`, `1# <b>${hzP} Hz</b>${hzP >= 50 ? " 满转" : " ↓"}${kw ? ` · <b>${kw}</b>（示意）` : ""} · 2# 备用 · 停`) : `${fx ? `${RF} · 冷冻水泵｜` : ""}1# <b>${hzP} Hz</b>${hzP >= 50 ? " 满转" : " ↓"}${kw ? ` · <b>${kw}</b>（示意）` : ""}<br>2# 备用 · 停`, { "tag-warn": hzP >= 49, "tag-cmd": hzP < 49 });
    const moving = fx && inSpan(LIB, M, TL.dt), up = dT >= 2.55, old_ = (v) => `<s class="a3old">${v}</s> → `;
    const bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`;
    html(dtTag, LIB.stage !== 5 ? loc(`${RF} · 供水、回水总管`, `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃ · 温差 <b>${dT.toFixed(1)} ℃</b> ${dT < 3 ? "偏小，水量过大" : "合适"}`)
      : `${fx ? `${RF} · 供水、回水总管｜` : ""}供水 ${sup} ℃ → 回水 ${up ? old_((sup + 2.5).toFixed(1)) : ""}<b>${(sup + dT).toFixed(1)} ℃</b><br>供回水温差 ${bar}${up ? old_("2.5") : ""}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? "偏小，水量过大" : "合适，水量够用"}`,
      { "tag-warn": dT < 3, "tag-cmd": dT >= 3, "tag-a3moving": moving });
    html(vfdTag, LIB.stage !== 5 ? loc1(`${RF} · 水泵柜`, `冷冻水泵变频器 × 2 <b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`) : `${fx ? `${RF} · 水泵柜｜` : ""}冷冻水泵变频器 × 2 ${fx && now >= TL.vset[0] ? "设定 <b>40 Hz</b> · 输出 " : ""}<b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`, { "tag-warn": hzV >= 50, "tag-cmd": hzV < 50 });
    if (fx) dtTag.position.set(...(play && !inStep(S5.end) ? DT_AT : DT_END)); else dtTag.position.set(S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]);
    SEN.forEach(([g, where], i) => html(senLive[i], `${RF} · ${where}｜${i ? `回水 <b>${(sup + dT).toFixed(1)} ℃</b>` : `供水 <b>${sup.toFixed(1)} ℃</b>`}`));
    const setN = Math.round(10 * span(now, ...TL.set)), setTxt = play && now < TL.set[0] ? "7 ℃" : play && setN < 10 ? `7 → ${(7 + setN * 0.2).toFixed(1)} ℃` : "7 → 9 ℃";
    html(cmdW, loc(`${RF} · ${old ? "主控模块（8#）电控箱" : "电控箱下的飞奕箱"}`, `<b>W01P</b> → 主控板：出水设定 <b>${setTxt}</b>`));
    cmdW.position.set(...(old ? CMD_EB : CMD_BOX));
    html(dnTag, `${RF} · ${old ? "主控模块电控箱" : "电控箱下的飞奕箱"}｜W01P 收到云平台的指令`);
    { const p = span(now, ...TL.roll), k = p <= 0 ? "120 kW" : p >= 1 ? "108 kW ↓ 约 10%" : `${Math.round(120 - 12 * p)} kW`;
      html(effTag, `${RF} · 风冷模块机组（8 台一组）｜出水 <b>9 ℃</b> · 功率 <b>${k}</b>`, { "tag-cmd": p > 0 }); }
    html(wireTag, loc(`${RF} · 总管到${old ? "水泵柜" : "飞奕箱"}`, "<b>485 / 模拟量信号线 · 接线</b>：温度读数顺着线送到 FQ24"));
    const calcNow = play && inStep(S5.sig);
    html(cmdF, loc(`${RF} · ${old ? "水泵柜里" : "水泵柜旁的飞奕箱里"}`, calcNow ? "<b>FQ24</b> 算出：温差偏小 → 降到 <b>40 Hz</b>" : "<b>FQ24</b> 按温差把变频器调到 <b>40 Hz</b>"));
    cmdF.position.set(...(calcNow ? (old ? V(LPC.inside, [0.13, 0.95, 0.12]) : V(NB.g, [0, NB.h + 0.18, 0.1])) : cabTop()));
    html(pdTag, `${RF} · ${old ? "水泵柜" : "水泵柜旁的飞奕箱"}｜FQ24 让变频器降到 <b>40 Hz</b>`);
    pdTag.position.set(...cabTop());
    runTag.position.set(...cabTop());
    runTag.center.set(isOld() ? 0.5 : 0.85, 0.5); // 方式二飞奕箱在水泵柜东边、靠画面右边：牌子往左长（首页嵌着时原来右半截出了框、被收起）
    html(ovE, loc(old ? `${RF} · 主控模块（8#）电控箱里` : `${RF} · 主控模块电控箱下面（新加飞奕箱）`, old ? "<b>①</b> W01P + 30W开关电源" : "<b>①</b> 飞奕标准箱 + W01P + 30W开关电源"));
    html(ovP, loc(old ? `${RF} · 水泵柜下排导轨（原有柜子里）` : `${RF} · 水泵柜东边（新加飞奕箱）`, "<b>②</b> FQ24 + 75W开关电源"));
    ovP.position.set(...(old ? V(LPC.g, [2.2, 0.5, 0.2]) : [NB_AT[0] + 1.8, NB_AT[1] - 0.4, NB_AT[2]]));
    // ④ 总览：窄框（首页左栏展开约 800 宽）里 5 块编号牌挤到一起（bbx-03b 11-18 晚量到 800×700 叠 10%～21%）——照 01 第 4 条只挪开叠住的牌子
    //   （ov-spread.js，bbx-03b 写的：只在网页上挪 translate，不动三维位置；整页 1180 本来就不叠，不会挪）
    spreadTags([ovE, ovP, ovH, ...ovR], [], undefined, ovOn());
    // 牌子按镜头 / 步收放
    const ti = LIB.tourI ?? 0;
    if (LIB.stage === 1) { vfdTag.userData.hidden = true; if (ti !== 1) pumpTag.userData.hidden = dtTag.userData.hidden = true; if (ti === 1) ctx.out7Tag.userData.hidden = true; }
    if (play) {
      if (!inStep(S5.vfd)) vfdTag.userData.hidden = true;
      if (wide() || !(inStep(S5.now) || inStep(S5.slow) || inStep(S5.end))) pumpTag.userData.hidden = true;
      if (wide() || !(inStep(S5.sig) || inStep(S5.slow) || inStep(S5.end))) dtTag.userData.hidden = true;
      if (!(inStep(S5.end))) ctx.out7Tag.userData.hidden = true;
      for (const [g] of SEN) if (g?.userData?.tag) g.userData.tag.userData.hidden = true;
      if (inStep(S5.down) && old && W01.w01?.userData?.tag) W01.w01.userData.tag.userData.hidden = true;
      if (inStep(S5.up)) for (const fi of FIS) { const tg = ROOMS?.[fi]?.g?.userData?.tag; if (tg) tg.userData.hidden = true; }
    } else if (fx) vfdTag.userData.hidden = true;
    // 光点：③ 485 W01P → 主控板、温度读数 → FQ24、FQ24 → 变频器；④ 接线那一步来回跑
    const h = play && now > TL.hand[0] && now < TL.hand[1] ? span(now, ...TL.hand) : null;
    handO(h !== null && old ? h : null);
    handN(h !== null && !old ? h : null);
    if (!fx && LIB.handOn) {
      const k = (T % 2.4) / 1.2, u = k <= 1 ? k : 2 - k;
      if (old && stepIs("w1w")) W01.hand(u);
      if (!old && stepIs(nm("w"))) box.hand(u);
    }
    const kS = play && inSpan(LIB, M, TL.sig) ? (now - TL.sig[0]) / (TL.sig[1] - TL.sig[0]) : null;
    (old ? otwDots : ntwDots).forEach((d, i) => d(kS == null ? null : Math.min(1, kS * 1.15 - i * 0.15)));
    (old ? ntwDots : otwDots).forEach((d) => d(null));
    let u = play && now > TL.vfd[0] && now < TL.vfd[1] + 0.05 ? Math.min(1, (now - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0])) : null;
    if (!fx && LIB.handOn && (stepIs("o485") || stepIs("n485"))) { const k = (T % 2.4) / 1.2; u = k <= 1 ? k : 2 - k; }
    (old ? o485Dot : n485Dot)(u);
    senGlow ??= findGlow();
    if (senGlow) {
      const g = play && inStep(S5.sig);
      GLOWM.opacity = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(T * 6));
      for (const [k, list] of Object.entries(senGlow)) for (const m of list) m.visible = g && (k === "old") === old;
    }
    const setOn = fx && now >= TL.vset[0] && now < TL.vset[1];
    for (const l of lcds) l(setOn ? (Math.floor((now - TL.vset[0]) / 0.2) % 2 ? "" : "40.00") : fx ? (50 - 10 * kVs).toFixed(2) : "50.00", "Hz");
    if (box.W485) box.W485.emissiveIntensity = play && !old && h !== null ? 1.2 + 0.6 * Math.sin(T * 14) : 0.35;
    const n = Math.round(LIB.qty?.rooms ?? 2), extra = LIB.stage === 6 && n > 3;
    moreRooms.userData.hidden = !extra;
    if (extra) html(moreRooms, `另有 <b>${n - 3}</b> 间典型房间（画面只有 3 层客房，清单照填的数）`);
  }
  return { plan, tick, region: ["mods", "rooms", "pumps", "pcab", "pipes"] };
}
