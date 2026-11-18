// 方案库 · 风冷热泵 · 小投资 · 第 4 条「单控水泵已有变频器」（原文第 102 行，10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。网址 ?lib=4，方案号 10。
// 2026-11-18 晚照 01 第 3 条（plans/a3.js + a3-fx.js，11-18 定型）改：② 推荐产品忽闪、③ 点着翻的 7 步（plans/c4-fx.js）、④ 总览「要装 2 处」+「第 N 处｜」+ 卡导轨 + 「2 处都装好」通电接管、
//   牌子先写在哪（plans/loc-tag.js）。原文只列 FQ24 和进回水温度（没有 FQ31、没有 4G 产品）：FQ24 在现场按供回水温差自己调变频器（本地闭环，不上云），不画云、不画 4G 弧线。
// 现场：屋面两台冷冻水泵（1# 用、2# 备），都接客户原有水泵柜里的变频器；变频器一直 50 Hz 满转，温差只有约 2.5 ℃。
// 两种装法（lib-ac.js 的共用件）：
//   方式一 old「原有柜子里加装」：FQ24 + 75W开关电源卡在原有水泵柜下排导轨的空位上（柜门不贴飞奕标），485 短线在柜里手拉手接两台变频器，220V 取自柜里 X1；
//     两支温度传感器的线沿屋面拉到水泵柜，从柜底进线接 FQ24。步骤键 oSpot / o24 / o485 / opw / otw / oRule。
//   方式二 new「新加飞奕箱」：原有水泵柜东边挨着放一台飞奕水泵控制箱（支架立在屋面，门上贴飞奕标，和水泵柜排成一排），箱里 FQ24 + 75W开关电源；
//     FQ24 的 485 线拉到水泵柜接两台变频器，220V 从水泵柜引来，温度传感器的线拉到箱里。步骤键 nSpot / nBox / n24 / n485 / npw / ntw / nRule。
//   两种都有：tS / tR 两支温度传感器（供水、回水总管各 1 支 = 一套）、slots ② 安装位、tRule 配套牌、run 通电接管、ov ④ 总览。
// 产品怎么连（data/products.json）：温度传感器接口「485 / 模拟量」，FQ24 接口「485 / 模拟量 / 4 个插板」——传感器 → FQ24 画成接线（线亮 + 光点贴线跑）。
//   温度传感器具体插 FQ24 哪个口、FQ24 怎么接管变频器（先存原参数再接管）照 FQ24 PRD（产品知识库 15），没核实，画面只在讲解里写一句。
// 数字（50 → 40 Hz、温差 2.5 → 4.5 ℃、1# 泵 11 → 9.9 kW）都是教学示意；9.9 kW 按首页这条的单项节能率「水泵自己省 10%」算，不是按相似定律算。
import { THREE } from "../kit/exhibit-kit.js";
import { pipe } from "../kit/equipment.js";
import { mountPumpRow } from "../lib-rows.js";
import { span } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { createGuide } from "../fx-guide.js";
import { TL, S4, fx4, fx4Way, inSpan, camAt } from "./c4-fx.js";
import { loc, loc1, RF } from "./loc-tag.js";
import { vfdLcds, VFD_X, VFD_LCD_Y } from "./vfd-lcd.js";

export const META = { mode: 10, name: "风冷热泵 · 单控水泵已有变频器", products: ["FQ24", "温度传感器"] };

export default function planC4(ctx) {
  const { X, LIB, item, world, ROOF, PXS, PZ, PUMPS, LPC, NB, NB_AT, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, R_AT, sS, sR, oFq, nFq, oPsu, nPsu, VIEW, ptBox, union, box3, cabBox, V, TG, has,
    o485Dot, n485Dot, otwDots, ntwDots, RINGS = [], O_SPOT, N_SPOT, PUMP_S, SIG, link, GREEN } = ctx;
  const M = META.mode;
  const V3 = THREE.Vector3;
  const OLD = () => LIB.way !== "new";
  const F = FX_TABLE[4];
  const html = (t, h, cls) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    if (cls) for (const [c, v] of Object.entries(cls)) t.element.classList.toggle(c, v);
  };
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）
  const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1 });

  // ---------- 现在在哪一块 / 哪一站 / 哪一步 ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; }
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const mine = () => LIB.open && LIB.plan?.mode === M;
  const fxNow = () => mine() && LIB.stage === 5 && LIB.fx;
  const playing4 = () => fxNow() && LIB.fxT < TL.dur;
  const wide4 = () => playing4() && !!LIB.fxWide; // ③ 演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep4 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local4 = (i) => playing4() && !wide4() && inStep4(i);
  const onPumps = () => camIn("c4pumps");
  const ovOn = () => mine() && LIB.stage === 4 && LIB.anim?.has("ov") && !LIB.installWide; // ④ 第 1 步总览

  // ---------- 位置（世界坐标） ----------
  const PUMPS_AT = [(PXS[0] + PXS[1]) / 2, ROOF + 0.7, PZ];
  const PUMP_TOP = [PUMPS_AT[0], ROOF + 2.0, PZ + 0.3];
  const HDR_TOP = [S_AT[0] + 1.2, S_AT[1] + 1.05, S_AT[2]]; // 供水总管那支传感器东边上方（dtTag 在 [S_AT x + 1.6, + 0.75]）
  const cabTop = () => (OLD() ? V(LPC.g, [0, 2.62, 0.2]) : V(NB.g, [0, NB.h + 0.5, 0.1]));
  const CZ_FRONT = () => LPC.g.position.z + LPC.inside.position.z + 0.045;

  // ---------- 读数牌（tick 里按 ③ 的时间线改字；①②④ 写位置） ----------
  // 泵牌：①②④ 先写位置；③ 演示里写「屋面 · 冷冻水泵｜…」一行位置
  const pumpText = (hz, kw, fx) => (LIB.stage !== 5
    ? loc(`${RF} · 冷冻水泵`, `1# <b>${hz} Hz</b>${hz >= 50 ? " 满转" : " ↓"}${kw ? ` · <b>${kw}</b>（示意）` : ""} · 2# 备用 · 停`)
    : `${fx ? `${RF} · 冷冻水泵｜` : "冷冻水泵 "}1# <b>${hz} Hz</b>${hz >= 50 ? " 满转" : " ↓"}${kw ? ` · <b>${kw}</b>（示意）` : ""}<br>2# 备用 · 停`);
  // 温差牌（照 01 第 3 条 11-18）：③ 里多一根温差条（0～5 ℃），变了以后原来的数划掉写在前面；正在变时外圈橙色一闪一闪（tag-a3moving）
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  const dtText = (dT, fx) => {
    if (LIB.stage !== 5) return loc(`${RF} · 供水、回水总管`, `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃ · 温差 <b>${dT.toFixed(1)} ℃</b> ${dT < 3 ? "偏小，水量过大" : "合适"}`);
    const up = dT >= 2.55, bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`;
    return `${fx ? `${RF} · 供水、回水总管｜` : ""}供水 7 ℃ → 回水 ${up ? old_("9.5") : ""}<b>${(7 + dT).toFixed(1)} ℃</b><br>供回水温差 ${bar}${up ? old_("2.5") : ""}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? "偏小，水量过大" : "合适，水量够用"}`;
  };
  // 变频器牌（照 01 第 3 条第 5 步）：FQ24 经 485 改了设定以后分「设定 / 输出」两样写——设定一下到 40，输出按减速时间慢慢降
  const vfdText = (hz, fx, set = 50) => (LIB.stage !== 5
    ? loc1(`${RF} · 水泵柜`, `冷冻水泵变频器 × 2 <b>${hz} Hz</b>${hz >= 50 ? " 满转" : " ↓"}`)
    : `${fx ? `${RF} · 水泵柜｜` : ""}冷冻水泵变频器 × 2 ${set < 50 ? `设定 <b>${set} Hz</b> · 输出 ` : ""}<b>${hz} Hz</b>${hz >= 50 ? " 满转" : " ↓"}`);
  // 两支温度传感器自己的名字牌：③ 里换成实时读数（回水那支跟着升）；①②④ 先写位置
  const SEN = [[sS, "供水总管", () => "供水 <b>7.0 ℃</b>"], [sR, "回水总管", (dT, mv) => `回水 <b>${(7 + dT).toFixed(1)} ℃</b>${mv ? " ↑" : ""}`]];
  const senLoc = (where) => loc(`${RF} · ${where}`, "<b>温度传感器</b>：测供回水温差，信号线接 FQ24");
  for (const [g, where] of SEN) if (g?.userData?.tag) ctx.locSwap?.(g.userData.tag, senLoc(where));
  // ③ 第 2、3 步：两支传感器各一块读数牌（主牌，远处也显示；传感器自己的名字牌 12 米内才出），第 2 步做成气泡顶在传感器上
  const senLive = SEN.map(([g]) => X.tag(world, "", g ? [g.position.x, g.position.y + 0.55, g.position.z] : [0, 0, 0], TG));
  senLive.forEach((t, i) => item(() => playing4() && (inStep4(S4.sen) || inStep4(S4.wire)) && LIB.fxT >= TL.hot[0], [M], t));
  // ④ 装温度传感器那一步：两支各一块牌（说在哪、干嘛用；镜头要框住隔着 6 米的两支，产品自己的名字牌出不来）
  SEN.forEach(([g, where]) => g && item(() => stepIs("tS"), [M], X.tag(world, loc(`${RF} · ${where}`, `<b>温度传感器</b>（${where.slice(0, 2)}）：测${where.slice(0, 2)}温度`), [g.position.x, g.position.y + 0.55, g.position.z], TG)));
  // 温差牌挪到两支传感器中间偏上：原来贴着供水那支（东边 1.6 m），③ 第 2 步放大以后整块盖住供水传感器（11-18 截图）
  const DT_AT = [S_AT[0] + 2.6, S_AT[1] + 1.35, S_AT[2] + 0.2];
  // ③ 第 4 步、全显示：FQ24 的指令牌（第 4 步做成气泡顶在 FQ24 上）
  const cmdTag = X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`);
  item(() => fxNow() && (!playing4() || (LIB.fxT >= TL.calc[0] && LIB.fxT < TL.at[S4.vfd]) || inStep4(S4.end)), [M], cmdTag); // 第 4 步、最后一步、全显示
  // ④ 最后一步：通电接管
  const runTag = X.tag(world, loc(`${RF} · ${"水泵柜"}`, "<b>通电接管</b>：FQ24 存好变频器原参数，按温差在现场调频（不上云）"), [0, 0, 0], `${TG} tag-note`);
  item(() => has("run") && LIB.stage === 4 && mine(), [M], runTag);

  // ---------- ③ 全局段的位置牌、光点（照 01 第 3 条；只在全局镜头时出） ----------
  item(() => wide4() && inStep4(S4.pump), [M], X.tag(world, `${RF} · 冷冻水泵｜1# <b>50 Hz</b> 满转`, PUMP_TOP, `${TG} tag-warn`));
  item(() => wide4() && inStep4(S4.pump), [M], X.tag(world, `${RF} · 供水、回水总管｜温差只有 <b>2.5 ℃</b>，水送多了`, HDR_TOP, `${TG} tag-warn`));
  const pdTag = X.tag(world, "", [0, 0, 0], `${TG} tag-cmd`);
  item(() => wide4() && inStep4(S4.slow), [M], pdTag);
  item(() => wide4() && inStep4(S4.slow), [M], X.tag(world, `${RF} · 冷冻水泵｜跟着转慢`, PUMP_TOP, TG));
  // 第 1 步全局：水泵 → 供水总管（水的颜色，示意水是泵送出去的；不是信号）
  const flowArc = link(SIG, new V3(...PUMPS_AT), new V3(...S_AT), { color: "#4a8fe0", lift: 0.9, dots: 3, speed: TL.dotSpeed, opacity: 0.9, near: 0.07, far: 0.24 });
  // ② 看总管那一站、③ 第 2、3 步：线旁写明是信号线（接线）
  const WIRE_AT = [-1.6, ROOF + 0.55, 1.9];
  const wireNote = () => mine() && ((LIB.stage === 3 && camIn("sens")) || (fxNow() && (inStep4(S4.sen) || inStep4(S4.wire))) || stepIs("otw") || stepIs("ntw"));
  const wireTag = item(() => wireNote() && (has("otw") || has("ntw")), [M], X.tag(world, "", WIRE_AT, `${TG} tag-note`));
  // ③ 第 3 步：两根传感器信号线亮起来——沿同一条路叠一根一闪一闪的亮绿线（半径 0.012，照 01 第 3 条 senGlow：原线又长又细，远了看不出），光点贴线跑（otwDots / ntwDots）
  //   线的走法在 lib-ac.js（otw / ntw 那两根），这里从共用的管线登记表（window.__scene.PIPES）按网格找回点列，模型都建好以后第一帧才找
  const GLOWM = new THREE.MeshBasicMaterial({ color: "#7dffa8", transparent: true, opacity: 0.9, toneMapped: false });
  let senGlow = null; // { old: [亮线], new: [亮线] }
  const findGlow = () => {
    const its = window.__libA?.ITEMS, pipes = window.__scene?.PIPES;
    if (!its || !pipes) return null;
    const make = (k) => its.filter((it) => it.key === k).flatMap((it) => it.objs).filter((o) => o?.isMesh).map((m) => {
      const e = pipes.find((x) => x.mesh === m);
      if (!e) return null;
      const g = pipe(world, e.points.map((p) => p.toArray()), 0.012, GREEN);
      g.material = GLOWM;
      g.visible = false;
      g.userData.lib = ctx.ALL_LIB; // 方案库自己的件：不被虚化
      g.userData.wire = false;
      return g;
    }).filter(Boolean);
    const r = { old: make("otw"), new: make("ntw") };
    if (!r.old.length && !r.new.length) console.warn("第 4 条 ③：没找到温度传感器那两根信号线，第 3 步不叠亮线（光点照跑）");
    return r;
  };

  // ---------- 变频器屏幕（③ 第 5 步：闪两下新设定 → 输出连续降） ----------
  const lcds = vfdLcds(LPC, VFD_Z);
  item(() => LIB.stage !== 6, [M], ...lcds.map((l) => l.mesh));
  const vfdBox = () => union(...VFD_X.map((x) => new THREE.Box3().setFromPoints([[x - 0.12, 1.3, VFD_Z - 0.2], [x + 0.12, 2.07, VFD_Z + 0.01]].map((p) => new V3(...V(LPC.g, p))))));

  // ---------- 「牌子 → 产品 → 效果」指引（fx-guide.js，照 01 第 3 条） ----------
  const pumpG = (i) => () => PUMPS[i]?.g;
  const fq24 = () => (OLD() ? oFq : nFq);
  const guide = createGuide(ctx)
    // ① 看水泵那一站：泵牌做成气泡顶在两台泵上（11-18 用户看 01：「其实根本看不到标签」）；泵不是我们的产品，不发光
    .arrow(() => mine() && LIB.stage === 1 && onPumps(), pumpTag, pumpG(0), { glow: false })
    .arrow(() => mine() && LIB.stage === 1 && onPumps(), pumpTag, pumpG(1), { glow: false })
    .arrow(() => local4(S4.pump), pumpTag, pumpG(0), { glow: false }) // 第 1 步局部
    .arrow(() => local4(S4.pump), pumpTag, pumpG(1), { glow: false })
    // 第 2 步：两支温度传感器自己的读数牌做成气泡、传感器发浅蓝光（两支隔得远，一块牌指两处尖角会落在中间，所以各指各的）
    .arrow(() => playing4() && LIB.fxT >= TL.hot[0] && inStep4(S4.sen), senLive[0], () => sS)
    .arrow(() => playing4() && LIB.fxT >= TL.hot[0] && inStep4(S4.sen), senLive[1], () => sR)
    // 第 3 步：读数跑到了，FQ24 发浅蓝光（这一步的终点）
    .focus(() => local4(S4.wire) && LIB.fxT >= TL.sig[1] - 0.25 && OLD(), [oFq].filter(Boolean))
    .focus(() => local4(S4.wire) && LIB.fxT >= TL.sig[1] - 0.25 && !OLD(), [nFq].filter(Boolean))
    // 第 4 步：指令牌 → FQ24（发浅蓝光）
    .arrow(() => local4(S4.calc) && LIB.fxT >= TL.calc[0], cmdTag, fq24)
    // 第 5 步「变频器调整」：变频器牌气泡顶在两台变频器上（客户原有的，不发光）
    .arrow(() => inStep4(S4.vfd), vfdTag, vfdBox, { glow: false })
    // 第 6 步局部：泵牌 → 两台泵（正在变时虚线；不发光）
    .arrow(() => local4(S4.slow), pumpTag, pumpG(0), { dash: () => LIB.fxT < TL.pump[1], glow: false })
    .arrow(() => local4(S4.slow), pumpTag, pumpG(1), { dash: () => LIB.fxT < TL.pump[1], glow: false });

  // ---------- ④ 第 1 步总览「要装 2 处」（照 01 第 3 条 11-18：不闪原有柜子，编号牌做成气泡指着安装位，安装位浅蓝一亮一暗） ----------
  //   第 1 处 = 屋面水泵柜（方式一柜里下排导轨的空位；方式二柜子东边飞奕箱的预留位），第 2 处 = 供水、回水总管（两支温度传感器，线算这一处）
  const ovCab = item(() => ovOn() && OLD(), [M], X.tag(world, loc(`${RF} · 水泵柜下排导轨（原有柜子里）`, "<b>①</b> FQ24 + 75W开关电源"), [0, 0, 0], `${TG} tag-note`));
  const ovBox = item(() => ovOn() && !OLD(), [M], X.tag(world, loc(`${RF} · 水泵柜东边（新加飞奕箱）`, "<b>①</b> FQ24 + 75W开关电源"), [NB_AT[0], NB_AT[1] + 0.9, NB_AT[2]], `${TG} tag-note`));
  const ovS = item(() => ovOn(), [M], X.tag(world, loc(`${RF} · 供水总管`, "<b>②</b> 温度传感器（供水）"), [S_AT[0], S_AT[1] + 0.6, S_AT[2]], `${TG} tag-note`));
  const ovR = item(() => ovOn(), [M], X.tag(world, loc(`${RF} · 回水总管`, "<b>②</b> 温度传感器（回水）"), [R_AT[0], R_AT[1] + 0.6, R_AT[2]], `${TG} tag-note`));
  guide
    .arrow(() => ovOn() && OLD(), ovCab, () => O_SPOT, { glow: false })
    .arrow(() => ovOn() && !OLD(), ovBox, () => N_SPOT, { glow: false })
    .arrow(() => ovOn(), ovS, () => RINGS[0], { glow: false })
    .arrow(() => ovOn(), ovR, () => RINGS[1], { glow: false });
  // 安装位：总览那一步也出（② 现场预设照旧绿色），换成浅蓝一亮一暗（lib-ac.js 的 ovSpot）；柜里的空位透过柜门看得见（xray）。
  //   schemes 写 PUMP_S、条件里包含共用部分原来的那条：别的条（第 5、6 条）照旧
  if (RINGS.length) item(() => has("slots") || ovOn(), PUMP_S, ...RINGS), RINGS.forEach((m) => ctx.ovSpot?.(m));
  if (O_SPOT) item(() => has("oSpot") || (ovOn() && OLD()), PUMP_S, O_SPOT), ctx.ovSpot?.(O_SPOT, { xray: true });
  if (N_SPOT) {
    // 预留位只有一圈细虚线，总览镜头远，看不出来：加一块半透明底（只在总览出，userData.ovOnly，照 01 配电室墙上那块）
    const NB_W = 0.5, NB_H = NB?.h ?? 0.6, back = new THREE.Mesh(new THREE.PlaneGeometry(NB_W, NB_H), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    back.position.set(0, NB_H / 2, 0.005);
    back.userData.ovOnly = true;
    N_SPOT.add(back);
    item(() => (has("nSpot") && !has("nBox") && !has("n24")) || (ovOn() && !OLD()), PUMP_S, N_SPOT);
    ctx.ovSpot?.(N_SPOT, { xray: true });
  }
  // FQ24 自己的名字牌先写在哪（照 01 lib-a 的 locSwap）
  if (oFq?.userData?.label) ctx.locSwap?.(oFq.userData.label, loc(`${RF} · 水泵柜下排导轨`, "<b>FQ24</b>：按温差调冷冻水泵 1#、2#"));
  if (nFq?.userData?.label) ctx.locSwap?.(nFq.userData.label, loc(`${RF} · 飞奕箱里`, "<b>FQ24</b>：按温差调冷冻水泵 1#、2#"));
  // ④ 卡装：75W开关电源（ctx.psu 画的组，不是产品件）也照 FQ24 那样挂上沿、压卡扣
  if (oPsu?.g) ctx.snapAlso?.(oPsu.g, "o24");
  if (nPsu?.g) ctx.snapAlso?.(nPsu.g, "n24");
  // ④ 挂飞奕箱：箱子从上面落到支架上（0.8 秒），落位后浅蓝闪两下（lib-ac.js 的 newBox）
  const NB_HOME = NB?.g.position.y ?? 0;
  const drop = { ser: -1, t: 0 };
  const landed = () => drop.t >= 0.95;
  if (NB?.g) ctx.newBox?.("nBox", NB.g, landed, 100);

  // ---------- 镜头（自动取景）----------
  // 屋面上的东西都在楼顶：镜头在屋面以上，不隔楼板；全局从南边、略高看整片屋面（女儿墙在镜头低于屋面 + 3 m 时 main.js 自己藏）
  const S_DIR = [0.22, 0.55, 1];
  const pumpsBox = () => box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]);
  const boxOf = () => (OLD() ? cabBox(LPC, 0.1) : union(cabBox(NB, 0.1), cabBox(LPC, 0)));
  VIEW.c4pumps = () => ({ box: union(pumpsBox(), ptBox(PUMP_TOP, 0.3), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.35)), dir: [0.3, 0.3, 1] }); // 两台泵 + 头顶的泵牌 + 供水总管上的温差牌
  VIEW.c4wide = () => ({ box: union(pumpsBox(), ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), ptBox(HDR_TOP, 0.3), ptBox(PUMP_TOP, 0.3), boxOf()), dir: S_DIR });
  VIEW.c4sens = () => ({ box: union(ptBox(S_AT, 0.55), ptBox(R_AT, 0.55), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.35)), dir: [0.12, 0.6, 1] }); // 两支传感器 + 温差牌
  VIEW.c4wireO = () => ({ box: union(ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(LPC, 0), ptBox(WIRE_AT, 0.3)), dir: [0.12, 0.75, 1] });
  VIEW.c4wireN = () => ({ box: union(ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(NB, 0), cabBox(LPC, 0), ptBox(WIRE_AT, 0.3)), dir: [0.12, 0.75, 1] });
  VIEW.c4fqO = () => ({ box: union(ptBox(V(LPC.inside, [0.13, 0.68, 0.05]), 0.2), ptBox(V(LPC.inside, [0.13, 0.95, 0.1]), 0.08)), dir: [0.1, 0.15, 1], pad: 1.05 }); // 下排导轨的 FQ24、电源 + 上方的指令牌
  VIEW.c4fqN = () => ({ box: union(cabBox(NB, 0.25)), dir: [0.12, 0.18, 1], pad: 1.02 });
  VIEW.c4vfdFx = () => ({ box: union(vfdBox(), ptBox(V(LPC.g, [0, 2.14, 0]), 0.08)), dir: [0.06, 0.08, 1], pad: 1.06 }); // ③ 第 5 步：两台变频器正面，差不多正对着看屏幕
  VIEW.c4fxall = () => ({ box: union(pumpsBox(), ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.3), cabBox(LPC, 0.4)), dir: [0.25, 0.6, 1] }); // ③ 全显示
  VIEW.c4vfdO = () => ({ box: union(ctx.VIEW.vfd485().box, ptBox(V(LPC.inside, [0.19, 0.53, 0.12]), 0.12)), dir: [0.12, 0.15, 1] }); // ② 方式一：485 口 + 下排导轨空位
  VIEW.c4rec = () => ({ box: union(ctx.VIEW.pcabIn().box, ptBox(V(LPC.g, [0, 0.32, 0.45]), 0.25)), dir: [0.12, 0.2, 1] }); // ② 推荐产品 方式一：柜里的 FQ24 + 配套牌
  VIEW.c4nrec = () => ({ box: union(cabBox(NB, 0.5), ptBox(V(NB.g, [0.55, 0.3, 0.12]), 0.3)), dir: [0.3, 0.2, 1] }); // ② 推荐产品 方式二：飞奕箱 + 配套牌
  VIEW.c4inst0 = () => ({ box: union(boxOf(), ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), ptBox([S_AT[0], S_AT[1] + 0.6, S_AT[2]], 0.3), ptBox([R_AT[0], R_AT[1] + 0.6, R_AT[2]], 0.3)), dir: [0.2, 0.62, 1] }); // ④ 总览
  VIEW.c4oPow = () => ({ box: union(ptBox(V(LPC.inside, [0.12, 0.7, 0.05]), 0.2), ptBox(V(LPC.inside, [-0.05, 0.9, 0.05]), 0.08)), dir: [0.1, 0.12, 1], pad: 1.04 }); // ④ 方式一 卡装 + 接电：下排导轨两件 + 上方 X1 端子
  VIEW.c4nPow = () => ({ box: union(cabBox(NB, 0.05), ptBox([3.88, ROOF + 1.0, CZ_FRONT()], 0.15)), dir: [0.25, 0.15, 1], pad: 1.02 }); // ④ 方式二 卡装 + 接电：箱里 + 两个柜子之间那段穿线管
  VIEW.c4link = () => ({ box: union(cabBox(NB, 0.1), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [-0.42, 0.3, 0]), 0.2)), dir: [0.35, 0.2, 1] }); // 方式二：FQ24 → 水泵柜变频器
  VIEW.c4up = () => ({ box: union(boxOf(), pumpsBox(), ptBox(cabTop(), 0.3)), dir: [0.3, 0.45, 1] }); // ④ 最后一步：水泵柜（连飞奕箱）+ 水泵
  VIEW.c4row = () => ({ box: pr.box(), dir: [0.3, 0.6, 1] });

  // ---------- ④ 步骤 ----------
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 2 处：屋面水泵柜东边新加飞奕箱装 FQ24 和电源，供水、回水总管各装一支温度传感器" : "这一条要装 2 处：屋面水泵柜里加 FQ24 和电源，供水、回水总管各装一支温度传感器",
    show: ["ov"], cam: "c4inst0", at: RF, doors: [], phase: "先看全局：要装 2 处" });
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const sensorStep = { text: "供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）", show: ["tS", "tR"], cam: "sens", at: RF, doors: [], phase: "总管装温度传感器" };
  const DONE = (cab) => ({ text: `2 处都装好：关上${cab}、通电，FQ24 存好变频器原参数，按温差在现场调频（不上云）`, show: ["run"], cam: "c4up", at: RF, doors: [], phase: "通电接管" });
  const PSU_NOTE = "产品库的 75W开关电源，原文没列，按柜内实际供电核定";
  plan = {
    v2: true,
    std18: true, // 照 01 小投资四条（11-18 定型）的通用件：位置牌、② 忽闪、④ 卡导轨 / 长线 / 总览浅蓝占位 / 新箱闪两下（lib-ac.js）
    ovKey: "ov",
    wide: "c4wide", // ③ 演示的全局段（plan-library.js 的 wideOf）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    blinkMore: () => [oPsu?.g, nPsu?.g].filter(Boolean), // ② 跟着一起闪：75W开关电源（不在 roles 里，lib-ac.js 的 blinkList）
    mode: M,
    item: "水泵",
    fxFlow: 1,
    roles: {
      FQ24: "485 线手拉手接冷冻水泵 1#、2# 两台变频器，按供回水温差在现场调水泵频率；每 2 台水泵一个。方式一装进客户原有的水泵柜，方式二装进新加的飞奕水泵控制箱",
      "温度传感器": "装在供水（出水）、回水总管上，测温差判断水量够不够（进回水温度 + 变送器）；485 / 模拟量信号线接到 FQ24",
    },
    gap: "原文这条没有 4G 产品（没有 FQ31），画成 FQ24 在现场按温差自己调频；温度传感器接进 FQ24 的哪个口、FQ24 接管变频器的做法照 PRD，没核实。",
    stages: {
      1: { say: "冷冻水泵配了变频器，却一直 50 Hz 满转；供回水温差只有约 2.5 ℃，水量过大，水泵白白多耗电。", keys: ["pHz", "pDt", "vfdHz"], doors: ["pcab"], cam: "c4pumps", quiet: true,
        tour: [{ label: "水泵和总管", cam: "c4pumps", hold: 3.6 }, { label: "水泵柜里的变频器", cam: "vfd" }] },
      2: { keys: ["vfdHz", "vfd485", "slots"], doors: ["pcab"], quiet: true },
      3: { keys: [], quiet: true },
      4: { say: "一步一步装。", quiet: true },
      5: { say: F.why[0], keys: ["pHz", "pDt", "vfdHz", "pPow"], cam: "c4fxall", fx: true, quiet: true },
      6: { keys: [], cam: "c4row", pumpRow: true, quiet: true, region: ["pumps", "pcab", "pipes"] },
    },
    ways: [
      {
        key: "old",
        name: "原有柜子里加装",
        stages: {
          2: { say: "水泵柜是客户原有的变频柜：两台变频器管冷冻水泵 1#、2#，自带 485 口，下排导轨还空着；供、回水总管上有位置装温度传感器。", keys: ["vfdHz", "vfd485", "slots", "oSpot"], cam: "c4vfdO",
            tour: [{ label: "水泵柜 · 485 口和空位", cam: "c4vfdO", hold: 3.6 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "FQ24 × 1 + 75W开关电源直接装进客户原有的水泵柜，不另加箱子；供、回水总管各一支温度传感器，信号线拉回柜里接 FQ24。原文没有 4G 产品：FQ24 在现场按温差自己调频。", keys: ["o24", "o485", "opw", "otw", "tS", "tR", "oRule", "tRule"], doors: ["pcab"], cam: "c4rec",
            tour: [{ label: "水泵柜 · 装在原有柜子里", cam: "c4rec", hold: 3.6 }, { label: "总管上的温度传感器", cam: "sens" }] },
          5: { doors: ["pcab"] }, // ③ 分步演示的每一步镜头在 c4-fx.js（fx.steps）
          6: { say: "改水泵台数、水系统数：屋面的水泵、水泵柜里的 FQ24（每 2 台泵一个）、温度传感器跟着加减，清单跟着变。", doors: ["pcab"] },
        },
        steps: [
          OV_STEP("old"),
          // 照 01 第 1、3 条：卡装产品和接电并成一步，先卡好 FQ24、电源（挂上沿 → 压卡扣），再一根根接线（lib-ac.js sharedTick：产品卡好了再长线）
          siteStep(1, { text: "打开原有水泵柜，下排导轨空位卡上 FQ24 和 75W开关电源，再接电：柜里 X1 的 220V → 电源 → 24V → FQ24", show: ["o24", "opw"], cam: "c4oPow", at: RF, doors: ["pcab"], phase: "卡装 FQ24、电源，接电" }),
          siteStep(1, { text: "接 485：FQ24 的 485 短线在柜里手拉手接两台变频器的 485 口", show: ["o485"], cam: "vfd485", at: RF, doors: ["pcab"], hand: true, phase: "接 485 线" }),
          siteStep(2, sensorStep),
          siteStep(2, { text: "两支温度传感器的信号线沿屋面拉到水泵柜，从柜底进线，接 FQ24", show: ["otw"], cam: "wires", at: RF, doors: ["pcab"], phase: "信号线拉进水泵柜" }),
          DONE("柜门"),
        ],
        fx: fx4Way("old", "温差只有 2.5 ℃ → 温度传感器的读数沿信号线送到水泵柜里的 FQ24 → FQ24 经 485 把冷冻泵变频器从 50 Hz 调到 40 Hz → 水泵转慢，温差回到约 4.5 ℃（数字是示意）"),
      },
      {
        key: "new",
        name: "新加飞奕箱",
        stages: {
          2: { say: "水泵柜是客户原有的变频柜：两台变频器管冷冻水泵 1#、2#，自带 485 口；柜子东边留着放一台飞奕箱的位置（柜里有 220V），供、回水总管上有位置装温度传感器。", keys: ["vfdHz", "vfd485", "slots", "nSpot"], cam: "vfd",
            tour: [{ label: "水泵柜 · 变频器的 485 口", cam: "vfd", hold: 3.4 }, { label: "水泵柜东边 · 飞奕箱的位置", cam: "nspot", hold: 3.2 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "新加一台飞奕水泵控制箱（FQ24 × 1 + 75W开关电源），挨着原有水泵柜排成一排；再加两支温度传感器。原文没有 4G 产品：FQ24 在现场按温差自己调频。", keys: ["nBox", "n24", "n485", "npw", "ntw", "tS", "tR", "nRule", "tRule"], doors: ["nbox"], cam: "c4nrec",
            tour: [{ label: "新加的飞奕水泵控制箱", cam: "c4nrec", hold: 3.6 }, { label: "总管上的温度传感器", cam: "sens" }] },
          5: { doors: ["nbox", "pcab"] },
          6: { say: "改水泵台数、水系统数：屋面的水泵、飞奕箱里的 FQ24（每 2 台泵一个）、温度传感器跟着加减，清单跟着变。", doors: ["nbox"] },
        },
        steps: [
          OV_STEP("new"),
          siteStep(1, { text: "原有水泵柜东边挨着立一台新的飞奕水泵控制箱（支架落在屋面，门上贴飞奕标），先放空箱子", show: ["nBox"], cam: "nbox", at: RF, doors: [], phase: "挂飞奕箱" }),
          siteStep(1, { text: "箱里导轨卡上 FQ24 和 75W开关电源，再接电：220V 从旁边水泵柜引过来 → 电源 → 24V → FQ24", show: ["n24", "npw"], cam: "c4nPow", at: RF, doors: ["nbox"], phase: "卡装 FQ24、电源，接电" }),
          siteStep(1, { text: "接 485：FQ24 的 485 线从箱底出来，沿屋面进水泵柜，手拉手接两台变频器的 485 口", show: ["n485"], cam: "c4link", at: RF, doors: ["nbox", "pcab"], hand: true, phase: "接 485 线" }),
          siteStep(2, sensorStep),
          siteStep(2, { text: "两支温度传感器的信号线沿屋面拉到飞奕箱，顺支架进箱接 FQ24", show: ["ntw"], cam: "wires", at: RF, doors: ["nbox"], phase: "信号线拉进飞奕箱" }),
          DONE("箱门"),
        ],
        fx: fx4Way("new", "温差只有 2.5 ℃ → 温度传感器的读数沿信号线送到飞奕箱里的 FQ24 → FQ24 经 485 把水泵柜里冷冻泵的变频器从 50 Hz 调到 40 Hz → 水泵转慢，温差回到约 4.5 ℃（数字是示意）"),
      },
    ],
    fx: fx4(""), // ③ 分步演示：步骤表（c4-fx.js；两种装法的步骤表在 ways[i].fx）
    calc: [
      { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20, cam: "c4row" },
      { key: "systems", label: "水系统数", def: 1, min: 1, max: 10, cam: "c4row" },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2);
      return [
        ["FQ24", f, way === "new" ? "每 2 台水泵一个（装在新加的飞奕箱里）" : "每 2 台水泵一个（装进原有水泵柜）"],
        ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"],
        ["75W开关电源", 1, `每个装了 FQ24 的柜子一个：${way === "new" ? "新加的飞奕箱" : "原有水泵柜"}里 FQ24 × ${f}（${PSU_NOTE}）`],
      ];
    },
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0, old = OLD();
    // ④ 挂飞奕箱：箱子从 0.6 m 上面落下来（镜头到了才落），落位后 newBox 闪两下；别的时候在原位
    if (NB?.g) {
      const act = on && LIB.stage === 4 && LIB.anim?.has("nBox");
      if (act && drop.ser !== LIB.stepSerial) (drop.ser = LIB.stepSerial), (drop.t = 0);
      if (act && !X.isFlying?.()) drop.t += dt;
      if (!act) drop.t = 1;
      const u = Math.min(1, drop.t / 0.8), e = 1 - (1 - u) ** 3;
      if (on || NB.g.position.y !== NB_HOME) NB.g.position.y = NB_HOME + (act ? (1 - e) * 0.6 : 0);
    }
    if (!on) {
      if (senGlow) for (const m of [...senGlow.old, ...senGlow.new]) m.visible = false;
      guide.tick(dt);
      return void pr.tick(dt, mode);
    }
    // ③ 读数（时间线 TL 在 c4-fx.js；全显示时 t ≥ dur，都是放完的值）：变频器 50 → 40 Hz；水泵转慢、11 → 9.9 kW；温差回升
    const kVs = fx ? span(t, ...TL.hz) : 0, kV = Math.round(10 * kVs) / 10;
    const kP = fx ? span(t, ...TL.pump) : 0, kD = fx ? span(t, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    const kw = has("pPow") ? (kP >= 1 ? "9.9 kW ↓ 约 10%" : `${(11 - 1.1 * kP).toFixed(1)} kW`) : "";
    html(pumpTag, pumpText(hzP, kw, fx), { "tag-warn": hzP >= 49, "tag-cmd": hzP < 49 });
    const moving = fx && inSpan(LIB, M, TL.dt);
    html(dtTag, dtText(dT, fx), { "tag-warn": dT < 3, "tag-cmd": dT >= 3, "tag-a3moving": moving, "tag-a3hot": inSpan(LIB, M, TL.hot) });
    html(vfdTag, vfdText(hzV, fx, fx && t >= TL.set[0] ? 40 : 50), { "tag-warn": hzV >= 50, "tag-cmd": hzV < 50 });
    // 两支温度传感器的名字牌：③ 里换成读数，出了 ③ 换回（locSwap 管 ①②④ 的位置字）
    SEN.forEach(([g, where, f], i) => html(senLive[i], `${RF} · ${where}｜${f(dT, moving)}`));
    if (fx) dtTag.position.set(...DT_AT); // ③ 里温差牌挪开（①②④ 照共用部分原来的位置）
    else dtTag.position.set(S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]);
    // 指令牌：第 4 步、全显示挂在柜 / 箱上方
    const calcNow = playing4() && inStep4(S4.calc); // 第 4 步：气泡顶在 FQ24 上；最后一步、全显示：挂在柜 / 箱顶上，写结果
    html(cmdTag, loc(`${RF} · ${old ? "水泵柜里" : "水泵柜旁的飞奕箱里"}`, calcNow ? "<b>FQ24</b> 算出：温差偏小 → 降到 <b>40 Hz</b>" : "<b>FQ24</b> 按温差把变频器调到 <b>40 Hz</b>"));
    cmdTag.position.set(...(calcNow ? (old ? V(LPC.inside, [0.13, 0.95, 0.12]) : V(NB.g, [0, NB.h + 0.18, 0.1])) : cabTop()));
    html(pdTag, `${RF} · ${old ? "水泵柜" : "水泵柜旁的飞奕箱"}｜FQ24 让变频器降到 <b>40 Hz</b>`);
    html(wireTag, loc(`${RF} · 总管到${old ? "水泵柜" : "飞奕箱"}`, "<b>485 / 模拟量信号线 · 接线</b>：温度读数顺着线送到 FQ24"));
    pdTag.position.set(...cabTop());
    runTag.position.set(...cabTop());
    { const c = cabTop(); ovCab.position.set(c[0], c[1] - 0.2, c[2]); }
    // 牌子按镜头收放：① 变频器牌只在看变频器那一站、水泵 / 温差牌只在看水泵那一站；③ 变频器牌只在第 5 步，泵牌全局段收起（只挂两头的位置牌）
    const ti = tourI();
    if (LIB.stage === 1) { if (ti !== 1) vfdTag.userData.hidden = true; if (ti !== 0) pumpTag.userData.hidden = dtTag.userData.hidden = true; }
    if (playing4()) {
      if (!inStep4(S4.vfd)) vfdTag.userData.hidden = true;
      if (wide4() || !(inStep4(S4.pump) || inStep4(S4.slow) || inStep4(S4.end))) pumpTag.userData.hidden = true;
      if (wide4() || inStep4(S4.calc) || inStep4(S4.vfd)) dtTag.userData.hidden = true; // 温差牌：第 1 步局部、第 2、3 步、第 6 步局部（温差回升）出
      for (const [g] of SEN) if (g?.userData?.tag) g.userData.tag.userData.hidden = true; // 演示里用上面那两块读数牌
    } else if (fx) vfdTag.userData.hidden = true; // ③ 全显示：屋面全景里变频器牌在柜子里看不见，收起
    // 光点：③ 第 3 步温度读数沿信号线 → FQ24（单程，两颗前后差一点）；第 5 步 FQ24 → 变频器（单程）；④ 接 485 那一步来回跑
    const kS = fx && inSpan(LIB, M, TL.sig) ? (t - TL.sig[0]) / (TL.sig[1] - TL.sig[0]) : null;
    (old ? otwDots : ntwDots).forEach((d, i) => d(kS == null ? null : Math.min(1, kS * 1.15 - i * 0.15)));
    (old ? ntwDots : otwDots).forEach((d) => d(null));
    let u = fx && t > TL.vfd[0] && t < TL.vfd[1] + 0.05 ? Math.min(1, (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0])) : null;
    if (!fx && LIB.handOn && has(old ? "o485" : "n485")) { const k = (T % 2.4) / 1.2; u = k <= 1 ? k : 2 - k; }
    (old ? o485Dot : n485Dot)(u);
    // ③ 第 3 步：两根信号线上叠的亮绿线一闪一闪（只在这一步、只亮这种装法的）
    senGlow ??= findGlow();
    if (senGlow) {
      const glowOn = fx && inStep4(S4.wire);
      GLOWM.opacity = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(T * 6));
      for (const [k, list] of Object.entries(senGlow)) for (const m of list) m.visible = glowOn && (k === "old") === old;
    }
    // 变频器屏幕：第 5 步 485 指令一到先闪两下「40.00」（收到新的设定），再按减速时间显示输出频率，50.00 连续降到 40.00
    const setOn = fx && t >= TL.set[0] && t < TL.set[1];
    for (const l of lcds) l(setOn ? (Math.floor((t - TL.set[0]) / 0.2) % 2 ? "" : "40.00") : fx ? (50 - 10 * kVs).toFixed(2) : "50.00", "Hz");
    flowArc(dt, fx && inSpan(LIB, M, TL.flow) ? 1 : 0, X.camera);
    // ④ 总览：总管上的环放大 1.5 倍、远处看得见；离开总览还原（照 01 第 3 条）
    { const ov = ovOn(); for (const m of RINGS) { const s = ov ? 1.5 : 1; if (m.scale.x !== s) m.scale.setScalar(s); } }
    guide.tick(dt);
    // ⑤ 配套数量：水泵、水系统、FQ24 个数
    pr.tick(dt, mode);
  }
  return { plan, tick, region: ["pumps", "pcab", "pipes"] };
}
