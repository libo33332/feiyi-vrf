// 展品 02：风冷模块类小机房。一块教具底板上：两台风冷模块、一台立式冷冻水泵、电控板、三间客房（风机盘管）。
// 五种方案共用这套设备，切换方案时，对应的飞奕控制器“装”到各自的底座上。
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../vendor/kit/iso-kit.mjs";
import * as G from "../../vendor/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../vendor/kit/tube.mjs";
import * as A from "../../vendor/kit/audit.mjs";
import { kitScript } from "../../vendor/scripts/inline-kit.mjs";
import * as M from "./model.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const THEME = process.argv.includes("--dark") ? "dark" : "light";
const W = 1000;
const H = 700;

// ---------- 世界布置（单位约等于 1 px，x、y 在板面上，z 向上） ----------
const PLATE = { x: -305, y: -205, w: 610, d: 300, r: 10 };
const PLATE_H = 14;
const FOOT_H = 7;
const PAD = { x: -290, y: -194, w: 258, d: 118, r: 3 };
const PAD_H = 6;
const MOD_Y = -184;
const MOD_D = 94;
const MOD_FRONT = MOD_Y + MOD_D - 3; // 机身前面（四周比底座内缩 3）
const MOD_Z = PAD_H + 6; // 底座槽钢之上
const MOD_TOP = MOD_Z + 56;
const MODS = [0, 1].map((index) => ({ x: -278 + index * 124, y: MOD_Y, w: 112, d: MOD_D, r: 2 }));
const PORT_X = MODS.map((plan) => plan.x + 30);
const Z_SUP_HDR = 52;
const Z_RET = 23;
const Z_SUP = 10;
const HDR_Y = -50;
const MAIN_Y = -27; // 回水主管
const SUP_Y = -14; // 供水主管，在回水主管前面、低一层
const MAIN_R = 4;
const BR_R = 2.2;

const BLD = { x: 0, y: -198, w: 290, d: 152, r: 2 };
const FLOOR_H = 6;
const WALL_LOW = 24;
const WALL_HIGH = 64;
const ROOM_X = [0, 1, 2].map((index) => 5 + 95 * index);
const BRANCH_X = ROOM_X.map((x) => x + 80);
const FCU_Y = -192;
const FCU_D = 14;
const PORT_Y = FCU_Y + FCU_D / 2; // -185
const FCU_END = ROOM_X.map((x) => x + 50);
const VALVE_Y = -64;

const PUMP = [-130, 40];
const PUMP_BASE = 8;
const NOZZLE = 38; // 泵进出口法兰面间距
const PANEL = { x: -299, y: -52, w: 8, d: 98, r: 1 };
const PANEL_FACE = PANEL.x + PANEL.w; // -291

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [BLD.x, BLD.y, WALL_HIGH + 2], [MODS[0].x, MOD_Y, MOD_TOP + 14], [PANEL.x, PANEL.y + PANEL.d, 90]],
  W,
  H,
  { pad: 30, azimuth: 56, elevation: 32 },
);
const V = G.viewOf(P);
const KS = G.scaleOf(P);
const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dots = (points, style) => k.dotsSvg(points, style);

// ---------- 记录器：每个画出来的零件都登记真实形状，最后按几何求画家顺序并审计 ----------
const R = A.recorder(P);
const { nameFor } = R;
function put(piece, ref, svg, { bias = 0, shapes = [], name, route, chunk, attrs = "" } = {}) {
  R.put({ piece, at: ref, bias, svg, shapes, name: name ?? nameFor(`${piece}.item`), route, chunk, attrs });
}
const rec = (shape) => R.solid(shape);

function boxAt(piece, plan, z, h, style = {}, { extra = "", bias = 0, bevel = 0.5, steps = 3, name, owner, inner = "" } = {}) {
  const id = nameFor(name ?? `${piece}.box`);
  const centre = [plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2];
  put(piece, centre, S(k.slabOf(plan, z, h, P, steps, bevel), { tone: "mid", ...style, inner }) + extra, { bias, name: id, shapes: [rec(A.slab(plan, z, h, { name: id, owner }, steps))] });
  return id;
}

function cylAt(piece, cx, cy, r, z, h, style = {}, { extra = "", bias = 0, steps = 32, bevel = 0, name, owner } = {}) {
  const id = nameFor(name ?? `${piece}.cyl`);
  put(piece, [cx, cy, z + h / 2], S(k.cylinder(cx, cy, r, z, h, P, steps, bevel), { tone: "mid", ...style }) + extra, { bias, name: id, shapes: [rec(A.cylinder(cx, cy, r, z, h, { name: id, owner }))] });
  return id;
}

function turned(piece, F, profile, style = {}, { extra = "", inner = "", bias = 0, name, owner, rims } = {}) {
  const smooth = profile.some((point) => point[2]);
  const paths = G.solidOf(profile, F, P, { ...(smooth ? { smooth: { rows: 4 } } : {}), ...(rims ? { rims } : {}) });
  const mid = (profile[0][0] + profile[profile.length - 1][0]) / 2;
  const id = nameFor(name ?? `${piece}.turned`);
  put(piece, G.add3(F.o, G.mul3(F.a, mid)), S(paths, { tone: "hi", ...style, inner }) + extra, { bias, name: id, shapes: [rec(A.solid(F, profile, { name: id, owner, curve: smooth ? profile : undefined }))] });
  return id;
}

function discAt(piece, centre, axis, s0, s1, r, style = {}, { extra = "", bias = 0, name, owner, anchor } = {}) {
  const F = G.frameAlong(centre, axis);
  const id = nameFor(name ?? `${piece}.disc`);
  put(piece, G.add3(centre, G.mul3(F.a, (s0 + s1) / 2)), S(G.disc(s0, s1, r, F, P), { tone: "mid", ...style }) + extra, { bias, name: id, shapes: [rec(A.disc(F, s0, s1, r, { name: id, owner, ...(anchor === false ? { anchor: false } : {}) }))] });
  return id;
}

function ballAt(piece, centre, r, { tone = "mid", bias = 0, name, owner } = {}) {
  const id = nameFor(name ?? `${piece}.ball`);
  put(piece, centre, S(G.sphereOf(centre, r, P, { steps: G.stepsFor(r, 32) }), { tone }), { bias, name: id, shapes: [rec(A.ball(centre, r, { name: id, owner }))] });
  return id;
}

function tubeItems(piece, route, r, { name, exact = false, tone = "hi", bias = 0, maxLength = 22, gaps = [], rims, owner } = {}) {
  const id = exact ? name : nameFor(name ?? `${piece}.tube`);
  R.route(id, route, r, { owner: owner ?? id, gaps, rims, piece });
  tubePieces(route, r, P, { maxLength, spacing: Math.max(0.8, Math.min(2.4, r * 0.3)), gaps }).forEach((part, index) =>
    put(piece, part.mid, tubeSvg(part, { tone }), { bias, name: `${id}:${index}`, route: id, chunk: index, shapes: [A.tube(part.points, part.radii)] }),
  );
  return id;
}

// 一根管：控制点倒圆角，两端可带法兰，可在中途开三通（球形管件）和装阀门，阀体处断开
function pipe(piece, control, r, { name, flanges = [true, true], tees = [], valve = null, endBall = null, startBall = null, tone = "hi", maxLength = 22 } = {}) {
  const line = G.fillet(control, Math.max(r * 2.6, 4), r > 3 ? 18 : 10, { P, tube: r });
  const total = G.pathLength(line);
  const id = nameFor(name ?? `${piece}.pipe`);
  const gaps = [];
  const flangeThick = Math.max(1, r * 0.5);
  const flangeR = r * 1.6;
  const collars = [];
  if (flanges[0] && !startBall) collars.push({ along: flangeThick / 2, gap: [0, flangeThick] });
  if (flanges[1] && !endBall) collars.push({ along: total - flangeThick / 2, gap: [total - flangeThick, total] });
  for (const c of collars) gaps.push(c.gap);
  const teeOut = [];
  for (const tee of tees) {
    const along = alongOf(line, tee.at);
    const R0 = tee.R;
    const half = Math.sqrt(R0 * R0 - r * r);
    gaps.push([along - half, along + half]);
    ballAt(piece, G.pointAlong(line, along), R0, { tone: "hi", name: `${id}.tee`, owner: id });
    teeOut.push(G.pointAlong(line, along));
  }
  let valveAt = null;
  if (valve) {
    const along = alongOf(line, valve.at);
    gaps.push([along - r * 2.4, along + r * 2.4]);
    valveAt = { centre: G.pointAlong(line, along), tangent: G.tangentAlong(line, along) };
  }
  gaps.sort((a, b) => a[0] - b[0]);
  tubeItems(piece, line, r, { name: id, exact: true, tone, gaps, maxLength, rims: [flanges[0] ? flangeR : r, flanges[1] ? flangeR : r] });
  for (const c of collars) {
    const centre = G.pointAlong(line, c.along);
    const tangent = G.tangentAlong(line, c.along);
    discAt(piece, centre, tangent, -flangeThick / 2, flangeThick / 2, flangeR, { tone }, { name: `${id}.flange`, owner: id, extra: boltsOn(centre, tangent, flangeThick / 2, flangeR) });
  }
  if (valveAt) valveBody(piece, valveAt.centre, valveAt.tangent, r, { owner: id, name: `${id}.valve` });
  line.owner = id;
  line.valve = valveAt;
  return line;
}

function boltsOn(centre, tangent, half, r) {
  const F = G.frameAlong(centre, tangent);
  const facing = G.dot3(F.a, V);
  if (Math.abs(facing) < 0.15 || r < 4) return "";
  return Dots(G.dotsOf(F, facing > 0 ? half : -half, r * 0.74, 6, P, { all: true }), { size: 0.38, tone: "mid" });
}

function alongOf(line, point) {
  const samples = G.resample(line, 0.2);
  let best = 0;
  let bestD = Infinity;
  let acc = 0;
  for (let index = 0; index < samples.length; index++) {
    if (index) acc += G.len3(G.sub3(samples[index], samples[index - 1]));
    const d = G.len3(G.sub3(samples[index], point));
    if (d < bestD) (bestD = d), (best = acc);
  }
  return best;
}

// 阀体：鼓形铸件，两端法兰面，竖向阀颈。执行器（FQ71A）另外装在阀颈上
function valveBody(piece, centre, tangent, r, { owner, name }) {
  const F = G.frameAlong(centre, tangent);
  const crown = r * 1.95;
  const bulge = (x) => r * 1.45 + (crown - r * 1.45) * Math.sqrt(Math.max(0, 1 - (x / (r * 1.6)) ** 2));
  const bulgeSlope = (x) => {
    if (Math.abs(x) >= r * 1.6 - 1e-9) return 0;
    const t = Math.max(-0.995, Math.min(0.995, x / (r * 1.6)));
    return (-(crown - r * 1.45) * t) / (r * 1.6 * Math.sqrt(1 - t * t));
  };
  const meridian = [[-r * 2.4, 0], [-r * 2.4, r * 1.45], ...Array.from({ length: 13 }, (_, index) => {
    const x = r * 1.6 * Math.sin(((index - 6) / 6) * (Math.PI / 2));
    return [x, bulge(x), index && index < 12 ? 1 : 0];
  }), [r * 2.4, r * 1.45], [r * 2.4, 0]];
  const id = nameFor(name);
  put(piece, centre, S(G.lathe(meridian, F, P, { steps: 36, smooth: { slope: bulgeSlope, rows: 3 } }), { tone: "hi" }), { name: id, shapes: [rec(A.body(F, meridian, { name: id, owner }))] });
  const NF = G.frameAlong(centre, [0, 0, 1]);
  const s0 = crown - 0.3;
  const s1 = crown + 3.2;
  put(piece, G.add3(centre, [0, 0, (s0 + s1) / 2]), S(G.disc(s0, s1, r * 0.55, NF, P), { tone: "mid" }), { bias: 0.2, name: `${id}.neck`, shapes: [rec(A.disc(NF, s0, s1, r * 0.55, { name: `${id}.neck`, owner }))] });
  const top = G.add3(centre, [0, 0, s1]);
  put(piece, G.add3(top, [0, 0, 0.6]), S(G.disc(0, 1.2, r * 1.15, G.frameAlong(top, [0, 0, 1]), P), { tone: "mid" }) + Dots([0, 1, 2, 3].map((index) => at(G.add3(top, [Math.cos(index * Math.PI / 2 + 0.6) * r * 0.85, Math.sin(index * Math.PI / 2 + 0.6) * r * 0.85, 1.2]))), { size: 0.35 }), { bias: 0.25, name: `${id}.pad`, shapes: [rec(A.disc(G.frameAlong(top, [0, 0, 1]), 0, 1.2, r * 1.15, { name: `${id}.pad`, owner }))] });
  return G.add3(top, [0, 0, 1.2]);
}

// 管道支架：落在板面上的小立柱 + 鞍座，顶面刚好托住管底
function support(piece, x, y, zPipe, r, owner) {
  const top = zPipe - r;
  boxAt(piece, { x: x - 3.5, y: y - 3.5, w: 7, d: 7, r: 0.6 }, 0, 1.2, { tone: "lo" }, { name: "stand.support.foot", bevel: 0.3, owner });
  boxAt(piece, { x: x - 1.6, y: y - 1.6, w: 3.2, d: 3.2, r: 0.4 }, 1.2, top - 1.2 - 1.4, { tone: "mid" }, { name: "stand.support.post", bevel: 0, owner });
  boxAt(piece, { x: x - 3, y: y - 3, w: 6, d: 6, r: 0.5 }, top - 1.4, 1.4, { tone: "mid" }, { name: "stand.support.saddle", bevel: 0.2, owner });
}

// ---------- 底板 ----------
const back = [];
back.push(`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`);
const feet = k.corners(PLATE, 26).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
for (const [x, y] of feet) {
  back.push(S(k.cylinder(x, y, 9, -PLATE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
  back.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
}
back.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: Ln(k.sideSeam(PLATE, -PLATE_H + 4, P, 8), { tone: "faint" }) }));
back.push(Ln(k.planOutline(k.insetPlan(PLATE, 6), 0, P), { tone: "lo" }));
const screws = k.corners(PLATE, 12);
back.push(Ln(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }), Dots(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
rec(A.slab(PLATE, -PLATE_H, PLATE_H, { name: "stand.board" }));

// 前沿刻度尺 + 铭牌（教具的“说明牌”）
const STRIP = { x: 40, y: PLATE.y + PLATE.d - 16, w: 240, d: 7, r: 1 };
back.push(S(k.slabOf(STRIP, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
const ticks = k.topTicks(STRIP.x + 4, STRIP.x + STRIP.w - 4, 4, 5, STRIP.y + 0.8, 0.6, [2, 3.6], P);
back.push(Ln(ticks.minor, { tone: "lo" }), Ln(ticks.major, { tone: "mid" }));
const LABEL = { x: 70, y: 22, w: 150, d: 34, r: 2 };
back.push(S(k.slabOf(LABEL, 0, 1, P, 4, 0.4), { tone: "lo" }));
back.push(Ln(k.planOutline(k.insetPlan(LABEL, 2), 1, P, 4), { tone: "faint" }));
back.push(k.faceTextSvg(k.topMatrix([LABEL.x + 8, LABEL.y + 14], 1, P, "x"), "风冷模块类小机房", { size: 9, tone: "mid" }));
back.push(Ln(k.lineOnTop([LABEL.x + 8, LABEL.y + 22], [LABEL.x + 110, LABEL.y + 22], 1, P), { tone: "lo", free: true }));
back.push(Ln(k.lineOnTop([LABEL.x + 8, LABEL.y + 27], [LABEL.x + 80, LABEL.y + 27], 1, P), { tone: "lo", free: true }));
back.push(Dots([at([LABEL.x + 4, LABEL.y + 4, 1]), at([LABEL.x + LABEL.w - 4, LABEL.y + LABEL.d - 4, 1])], { size: 0.45 }));

// ---------- 风冷模块 ----------
put("plant", [PAD.x + PAD.w / 2, PAD.y + PAD.d / 2, PAD_H / 2], S(k.slabOf(PAD, 0, PAD_H, P, 4, 0.6), { tone: "lo" }), { bias: -50, name: "stand.pad", shapes: [rec(A.slab(PAD, 0, PAD_H, { name: "stand.pad" }, 4))] });

const FANS = [];
MODS.forEach((plan, index) => {
  const piece = "plant";
  for (const y of [plan.y + 2, plan.y + plan.d - 8]) boxAt(piece, { x: plan.x + 2, y, w: plan.w - 4, d: 6, r: 0.6 }, PAD_H, 6, { tone: "mid" }, { name: `mod${index}.rail`, bevel: 0.3 });
  const body = { x: plan.x + 3, y: plan.y + 3, w: plan.w - 6, d: plan.d - 6, r: 1.5 };
  const seam = k.sideSeam(body, MOD_Z + 6, P, 3) + k.sideSeam(body, MOD_TOP - 6, P, 3);
  boxAt(piece, body, MOD_Z, MOD_TOP - MOD_Z, { tone: "mid" }, { name: `mod${index}.body`, owner: `mod${index}`, inner: Ln(seam, { tone: "faint" }) });
  // 四角立柱
  for (const [x, y] of [[plan.x, plan.y], [plan.x + plan.w - 4, plan.y], [plan.x, plan.y + plan.d - 4], [plan.x + plan.w - 4, plan.y + plan.d - 4]])
    boxAt(piece, { x, y, w: 4, d: 4, r: 0.5 }, MOD_Z, MOD_TOP - MOD_Z, { tone: "mid" }, { name: `mod${index}.post`, bevel: 0.2, owner: `mod${index}` });
  // 换热盘管：前面和右端两块翅片板，翅片竖线上下落在板边
  const coilFront = { x: plan.x + 40, y: plan.y + plan.d - 3, w: 44, d: 1.4, r: 0.3 };
  const fins = [];
  for (let x = coilFront.x + 1.5; x < coilFront.x + coilFront.w - 1; x += 2.2) fins.push(k.segment([x, coilFront.y + coilFront.d, MOD_Z + 8], [x, coilFront.y + coilFront.d, MOD_TOP - 8], P));
  boxAt(piece, coilFront, MOD_Z + 8, MOD_TOP - MOD_Z - 16, { tone: "hi" }, { name: `mod${index}.coil`, bevel: 0, steps: 2, extra: Ln(fins.join(""), { tone: "lo" }) });
  const coilSide = { x: plan.x + plan.w - 3, y: plan.y + 10, w: 1.4, d: plan.d - 22, r: 0.3 };
  const fins2 = [];
  for (let y = coilSide.y + 1.5; y < coilSide.y + coilSide.d - 1; y += 2.2) fins2.push(k.segment([coilSide.x + coilSide.w, y, MOD_Z + 8], [coilSide.x + coilSide.w, y, MOD_TOP - 8], P));
  boxAt(piece, coilSide, MOD_Z + 8, MOD_TOP - MOD_Z - 16, { tone: "hi" }, { name: `mod${index}.coil`, bevel: 0, steps: 2, extra: Ln(fins2.join(""), { tone: "lo" }) });
  // 顶板
  const deck = { x: plan.x, y: plan.y, w: plan.w, d: plan.d, r: 2 };
  boxAt(piece, deck, MOD_TOP, 3, { tone: "mid" }, { name: `mod${index}.deck`, bevel: 0.6, extra: Ln(k.planOutline(k.insetPlan(deck, 4), MOD_TOP + 3, P, 3), { tone: "faint" }) });
  // 电控箱（前面右侧）：箱门轮廓、两颗螺丝、运行灯
  const ebox = { x: plan.x + 88, y: plan.y + plan.d - 3, w: 18, d: 4, r: 0.6 };
  boxAt(piece, ebox, MOD_Z + 10, 26, { tone: "mid" }, { name: `mod${index}.ebox`, bevel: 0.3, extra: Dots([at([ebox.x + 3, ebox.y + ebox.d, MOD_Z + 32]), at([ebox.x + ebox.w - 3, ebox.y + ebox.d, MOD_Z + 14])], { size: 0.4 }) + `<g data-led="mod${index}">${Dots([at([ebox.x + ebox.w / 2, ebox.y + ebox.d, MOD_Z + 30])], { size: 1.1, tone: "hi" })}</g>` });
  // 两台风机：导风圈、开口、叶片（每帧转）、防护网
  for (const fx of [plan.x + 28, plan.x + 84]) {
    const cy = plan.y + plan.d / 2;
    const fz = MOD_TOP + 3;
    const fanR = 21;
    const blades = `<path class="iso-line" data-tone="mid" data-free="both" data-blades="${FANS.length}" d="" style="stroke-width:3.2"/>`;
    const grid = [k.ring(fx, cy, fanR - 1, fz + 8, P, 64), k.ring(fx, cy, 13, fz + 8, P, 48), k.ring(fx, cy, 6, fz + 8, P, 32), k.ring(fx, cy, 2.4, fz + 8, P, 16)];
    const spokes = Array.from({ length: 8 }, (_, s) => {
      const a = (s / 8) * Math.PI * 2;
      return k.lineOnTop([fx + Math.cos(a) * 2.4, cy + Math.sin(a) * 2.4], [fx + Math.cos(a) * (fanR - 1), cy + Math.sin(a) * (fanR - 1)], fz + 8, P);
    });
    const opening = `<path class="iso-void" d="${k.ring(fx, cy, fanR - 2, fz + 8, P, 64)}Z" style="fill:var(--anatomy-shade-0)"/>`;
    cylAt(piece, fx, cy, fanR, fz, 8, { tone: "mid" }, { name: `mod${index}.shroud`, steps: 56, bevel: 0.5, extra: opening + blades + Ln(grid.join(""), { tone: "mid" }) + Ln(spokes.join(""), { tone: "lo" }) + Dots([at([fx, cy, fz + 8])], { size: 0.9, tone: "hi" }) });
    FANS.push({ module: index, c: [fx, cy], z: fz + 7.6, r: fanR - 3 });
  }
});

// W01G：装在 2# 模块右端，Modbus 读主机，4G 上云。所有方案都有它
const W01 = { x: MODS[1].x + MODS[1].w - 3 + 1.4, y: -158, w: 4.5, d: 26, r: 0.8 };
const w01Face = W01.x + W01.w;
boxAt("W01G", W01, 34, 22, { tone: "hi" }, {
  name: "W01G.body",
  bevel: 0.4,
  extra:
    `<g transform="${k.sideMatrix([w01Face, W01.y + W01.d - 3], 52, P, "right")}"><rect x="0" y="0" width="14" height="8" rx="0.8" class="iso-screen"/><text class="iso-face-text" data-tone="hi" data-screen="w01" x="7" y="6.2" font-size="5.6" text-anchor="middle">7.0</text></g>` +
    Dots([at([w01Face, W01.y + 4, 38]), at([w01Face, W01.y + W01.d - 4, 38])], { size: 0.4 }) +
    `<g data-led="W01G">${Dots([at([w01Face, W01.y + 7, 38])], { size: 1, tone: "hi" })}</g>`,
});
cylAt("W01G", W01.x + 2.2, W01.y + 5, 1.1, 56, 12, { tone: "mid" }, { name: "W01G.antenna", steps: 12 });

// ---------- 客房（剖开的小楼） ----------
put("plant", [BLD.x + BLD.w / 2, BLD.y + BLD.d / 2, FLOOR_H / 2], S(k.slabOf(BLD, 0, FLOOR_H, P, 3, 0.5), { tone: "lo" }), { bias: -50, name: "stand.floor", shapes: [rec(A.slab(BLD, 0, FLOOR_H, { name: "stand.floor" }, 3))] });
boxAt("plant", { x: BLD.x, y: BLD.y, w: BLD.w, d: 6, r: 0.6 }, FLOOR_H, WALL_HIGH - FLOOR_H, { tone: "mid" }, { name: "bld.backwall", bevel: 0.4 });
for (const x of [0, 95, 190, 285]) boxAt("plant", { x, y: BLD.y + 6, w: 5, d: BLD.d - 6, r: 0.6 }, FLOOR_H, WALL_LOW - FLOOR_H, { tone: "mid" }, { name: "bld.partition", bevel: 0.4 });

const ROOM_TEMP = [];
ROOM_X.forEach((rx, index) => {
  // 风机盘管（落地明装）：机身、顶部出风格栅、正面回风百叶
  const fcu = { x: rx + 8, y: FCU_Y, w: 42, d: FCU_D, r: 1.2 };
  const grille = k.insetPlan(fcu, 2.5);
  const slats = [];
  for (let x = grille.x + 2; x < grille.x + grille.w - 1; x += 2.4) slats.push(k.lineOnTop([x, grille.y], [x, grille.y + grille.d], 34, P));
  const louvre = [];
  for (let z = 10; z < 24; z += 2.6) louvre.push(k.segment([fcu.x + 4, fcu.y + fcu.d, z], [fcu.x + fcu.w - 4, fcu.y + fcu.d, z], P));
  boxAt("plant", fcu, FLOOR_H, 34 - FLOOR_H, { tone: "hi" }, {
    name: `fcu${index}`,
    bevel: 0.5,
    extra: Ln(k.planOutline(grille, 34, P, 3), { tone: "lo" }) + Ln(slats.join(""), { tone: "lo" }) + Ln(louvre.join(""), { tone: "faint" }) + Ln(k.segment([fcu.x + 4, fcu.y + fcu.d, 8.4], [fcu.x + 4, fcu.y + fcu.d, 25.6], P) + k.segment([fcu.x + fcu.w - 4, fcu.y + fcu.d, 8.4], [fcu.x + fcu.w - 4, fcu.y + fcu.d, 25.6], P), { tone: "faint" }) + `<g data-led="fcu${index}">${Dots([at([fcu.x + fcu.w - 4, fcu.y + fcu.d, 30])], { size: 0.9, tone: "hi" })}</g>`,
  });
  // 床：床架、床垫、枕头、床头板
  const bed = { x: rx + 10, y: -160, w: 44, d: 64, r: 2 };
  boxAt("plant", bed, FLOOR_H, 6, { tone: "mid" }, { name: `bed${index}.frame` });
  boxAt("plant", k.insetPlan(bed, 1.4), FLOOR_H + 6, 5, { tone: "hi" }, { name: `bed${index}.mattress`, bevel: 0.6, steps: 4 });
  boxAt("plant", { x: bed.x + 6, y: bed.y + 3, w: bed.w - 12, d: 9, r: 3 }, FLOOR_H + 11, 3, { tone: "hi" }, { name: `bed${index}.pillow`, bevel: 0.5, steps: 5 });
  boxAt("plant", { x: bed.x, y: bed.y - 3, w: bed.w, d: 3, r: 0.5 }, FLOOR_H, 20, { tone: "mid" }, { name: `bed${index}.head` });
  // 床头柜
  boxAt("plant", { x: rx + 58, y: -122, w: 14, d: 13, r: 1 }, FLOOR_H, 12, { tone: "mid" }, { name: `stand${index}`, extra: Ln(k.sideSeam({ x: rx + 58, y: -122, w: 14, d: 13, r: 1 }, FLOOR_H + 6, P, 3), { tone: "faint" }) });
  // 温控器底座（墙上的接线盒）；F18G 装在它前面
  const base = { x: rx + 56, y: FCU_Y, w: 11, d: 1, r: 0.3 };
  boxAt("plant", base, 40, 13, { tone: "mid" }, { name: `tbase${index}`, bevel: 0 });
  const face = { x: rx + 55.5, y: FCU_Y + 1, w: 12, d: 2.2, r: 0.6 };
  boxAt("F18G", face, 39.5, 14, { tone: "hi" }, {
    name: `F18G.${index}`,
    bevel: 0.3,
    extra: `<g transform="${k.sideMatrix([face.x + 1.5, face.y + face.d], 51.5, P, "left")}"><rect x="0" y="0" width="9" height="6" rx="0.6" class="iso-screen"/><text class="iso-face-text" data-tone="hi" data-screen="room${index}" x="4.5" y="4.6" font-size="4" text-anchor="middle">26</text></g>`,
  });
  ROOM_TEMP.push(index);
});
// 代表房间（2 号房）床头柜上的 4G 温湿度计
cylAt("4G", ROOM_X[1] + 65, -115.5, 4, FLOOR_H + 12, 4, { tone: "hi" }, { name: "4G.puck", steps: 32, bevel: 0.4, extra: Ln(k.ring(ROOM_X[1] + 65, -115.5, 2.6, FLOOR_H + 16, P, 24), { tone: "lo" }) + `<g data-led="4G">${Dots([at([ROOM_X[1] + 65, -115.5, FLOOR_H + 16])], { size: 0.9, tone: "hi" })}</g>` });
cylAt("4G", ROOM_X[1] + 67.6, -116, 0.7, FLOOR_H + 16, 6, { tone: "mid" }, { name: "4G.antenna", steps: 10 });

// ---------- 水泵 ----------
boxAt("plant", { x: PUMP[0] - 40, y: PUMP[1] - 22, w: 80, d: 44, r: 2 }, 0, PUMP_BASE, { tone: "lo" }, { name: "stand.pumpbase", bevel: 0.6, extra: Dots(k.corners({ x: PUMP[0] - 40, y: PUMP[1] - 22, w: 80, d: 44, r: 2 }, 5).map(([x, y]) => at([x, y, PUMP_BASE])), { size: 0.5 }) });
const PF = G.frameOf([PUMP[0], PUMP[1], PUMP_BASE], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const casing = (s) => 13.5 * Math.sqrt(Math.max(0, 1 - ((s - (Z_RET - PUMP_BASE)) / 12) ** 2));
turned("plant", PF, [[0, 0], [0, 11], [2.4, 11], [2.4, 7]], { tone: "mid" }, { name: "pump.foot", extra: Dots(G.dotsOf(PF, 2.4, 9, 4, P, { all: true, phase: Math.PI / 4 }), { size: 0.45 }) });
const CS = Z_RET - PUMP_BASE;
const casingProfile = [[2.4, 0], [2.4, 7], ...Array.from({ length: 11 }, (_, index) => {
  const s = CS - 9 + (18 * index) / 10;
  return [s, Math.max(7, casing(s)), index && index < 10 ? 1 : 0];
}), [CS + 9, 7], [CS + 9, 0]];
turned("plant", PF, casingProfile, { tone: "hi" }, { name: "pump.casing", owner: "pump" });
const noz = (sign) => {
  const centre = [PUMP[0] + sign * (casing(CS) - 1), PUMP[1], Z_RET];
  const length = NOZZLE / 2 - casing(CS) + 1;
  discAt("plant", centre, [sign, 0, 0], 0, length - 1.6, 4.8, { tone: "hi" }, { name: "pump.nozzle", owner: "pump" });
  discAt("plant", centre, [sign, 0, 0], length - 1.6, length, MAIN_R * 1.6 + 0.4, { tone: "hi" }, { name: "pump.flange", owner: "pump" });
};
noz(1);
noz(-1);
const LANTERN = [[CS + 9, 0], [CS + 9, 8.5], [CS + 15, 8.5], [CS + 15, 0]];
turned("plant", PF, LANTERN, { tone: "mid" }, { name: "pump.lantern", extra: Ln(G.arcOf(PF, CS + 12, 8.5, P), { tone: "faint" }) });
const MOTOR0 = CS + 15;
const MOTOR1 = MOTOR0 + 26;
turned("plant", PF, [[MOTOR0, 0], [MOTOR0, 11], [MOTOR1, 11], [MOTOR1, 0]], { tone: "hi" }, { name: "pump.motor", extra: k.fadedSvg(G.ribsOf(PF, MOTOR0 + 1, MOTOR1 - 1, 11, 28, P, { fade: [0.1, 0.55], seams: true }), { tone: "lo" }) });
turned("plant", PF, [[MOTOR1, 0], [MOTOR1, 11.6], [MOTOR1 + 6, 11.6], [MOTOR1 + 8.5, 8], [MOTOR1 + 8.5, 0]], { tone: "mid" }, { name: "pump.cowl", extra: Ln(G.circleOf(PF, MOTOR1 + 8.5, 4, P, 24), { tone: "lo" }) });
const JBOX = { x: PUMP[0] - 6, y: PUMP[1] + 10.5, w: 12, d: 7, r: 1 };
boxAt("plant", JBOX, PUMP_BASE + MOTOR0 + 6, 12, { tone: "mid" }, { name: "pump.jbox", extra: Ln(k.planOutline(k.insetPlan(JBOX, 1.2), PUMP_BASE + MOTOR0 + 18, P, 2), { tone: "faint" }) + `<g data-led="pump">${Dots([at([JBOX.x + JBOX.w / 2, JBOX.y + JBOX.d, PUMP_BASE + MOTOR0 + 14])], { size: 1, tone: "hi" })}</g>` });

// ---------- 电控板（立在左侧，正面朝 +x）：变频器、FQ24、FQ31 ----------
boxAt("plant", { x: PANEL.x - 1, y: PANEL.y - 4, w: 16, d: PANEL.d + 8, r: 1 }, 0, 4, { tone: "lo" }, { name: "stand.panelfoot", bevel: 0.4 });
boxAt("plant", PANEL, 4, 80, { tone: "mid" }, { name: "panel.board", bevel: 0.5, extra: Dots(k.corners(PANEL, 3).map(([x, y]) => at([x, y, 84])), { size: 0.4 }) });
// 端子排（一直都在）
boxAt("plant", { x: PANEL_FACE, y: PANEL.y + 8, w: 3, d: 82, r: 0.4 }, 12, 6, { tone: "mid" }, { name: "panel.terminals", bevel: 0, extra: Ln(Array.from({ length: 19 }, (_, index) => k.segment([PANEL_FACE + 3, PANEL.y + 12 + index * 4, 12], [PANEL_FACE + 3, PANEL.y + 12 + index * 4, 18], P)).join(""), { tone: "lo" }) });
// 底座（导轨夹），控制器装在这些底座上
const SOCKETS = { VFD: { y: PANEL.y + 8, d: 28, z: 24, h: 40 }, FQ24: { y: PANEL.y + 44, d: 18, z: 36, h: 22 }, FQ31: { y: PANEL.y + 70, d: 14, z: 38, h: 18 } };
for (const [key, s] of Object.entries(SOCKETS)) boxAt("plant", { x: PANEL_FACE, y: s.y - 1, w: 1.4, d: s.d + 2, r: 0.3 }, s.z - 1.5, 2, { tone: "lo" }, { name: `panel.rail.${key}`, bevel: 0 });
const deviceFace = (key, depth) => PANEL_FACE + 1.4 + depth;
// 变频器
{
  const s = SOCKETS.VFD;
  const plan = { x: PANEL_FACE + 1.4, y: s.y, w: 11, d: s.d, r: 1 };
  const fx = deviceFace("VFD", 11);
  const vents = [0, 1, 2, 3, 4].map((index) => k.segment([fx, s.y + 6, s.z + 3 + index * 2], [fx, s.y + s.d - 6, s.z + 3 + index * 2], P)).join("");
  boxAt("VFD", plan, s.z, s.h, { tone: "hi" }, {
    name: "VFD.body",
    extra:
      `<g transform="${k.sideMatrix([fx, s.y + s.d - 5], s.z + s.h - 5, P, "right")}"><rect x="0" y="0" width="18" height="8" rx="0.8" class="iso-screen"/><text class="iso-face-text" data-tone="hi" data-screen="vfd" x="9" y="6.2" font-size="5.6" text-anchor="middle">50.0</text></g>` +
      Dots([0, 1, 2].map((index) => at([fx, s.y + 8 + index * 5, s.z + 17])), { size: 1.1, tone: "mid" }) +
      Ln(vents, { tone: "faint" }),
  });
}
for (const key of ["FQ24", "FQ31"]) {
  const s = SOCKETS[key];
  const depth = key === "FQ24" ? 8 : 7;
  const plan = { x: PANEL_FACE + 1.4, y: s.y, w: depth, d: s.d, r: 0.8 };
  const fx = deviceFace(key, depth);
  boxAt(key, plan, s.z, s.h, { tone: "hi" }, {
    name: `${key}.body`,
    extra:
      Ln(k.segment([fx, s.y, s.z + s.h - 5], [fx, s.y + s.d, s.z + s.h - 5], P), { tone: "faint" }) +
      Dots([1, 2, 3].map((index) => at([fx, s.y + (s.d * index) / 4, s.z + 3])), { size: 0.5, tone: "mid" }) +
      `<g data-led="${key}">${Dots([at([fx, s.y + 3, s.z + s.h - 2.5])], { size: 1, tone: "hi" })}</g>`,
  });
}
// 电控板到水泵接线盒的电缆：沿板面走，再上到接线盒底部
const CABLE_Y = 82;
{
  const cableRoute = G.fillet([[PANEL_FACE + 3, PANEL.y + 84, 15], [PANEL_FACE + 14, PANEL.y + 84, 15], [PANEL_FACE + 14, PANEL.y + 84, 1.6], [PANEL_FACE + 20, CABLE_Y, 1.6], [JBOX.x + JBOX.w / 2, CABLE_Y, 1.6], [JBOX.x + JBOX.w / 2, JBOX.y + JBOX.d + 7, 1.6], [JBOX.x + JBOX.w / 2, JBOX.y + JBOX.d + 7, PUMP_BASE + MOTOR0 + 12], [JBOX.x + JBOX.w / 2, JBOX.y + JBOX.d, PUMP_BASE + MOTOR0 + 12]], 5, 10, { P, tube: 0.9 });
  tubeItems("plant", cableRoute, 0.9, { name: "cable.pump", tone: "mid", maxLength: 14 });
}

// ---------- 水管 ----------
// 供水：1# 模块出口 → 集管（-70）→ 往东 → 下到板面 → 沿楼前（-28）往东 → 进 3 号房
const SUP_TEE_R = Math.hypot(MAIN_R, BR_R) * 1.15;
const HDR_TEE_R = Math.hypot(MAIN_R, MAIN_R) * 1.06;
const supEnd = [BRANCH_X[2], SUP_Y, Z_SUP];
// 竖向下翻和转弯处用球形弯头，管子端面落在弯头球面上
const ELBOW_R = Math.hypot(MAIN_R, MAIN_R) * 0.98;
const into = (point, toward, R0, r) => {
  const dir = G.unit3(G.sub3(toward, point));
  return G.add3(point, G.mul3(dir, Math.sqrt(R0 * R0 - r * r)));
};
const E1 = [-8, HDR_Y, Z_SUP_HDR];
const E2 = [-8, HDR_Y, Z_SUP];
const E3 = [-8, SUP_Y, Z_SUP];
for (const [index, centre] of [E1, E2, E3].entries()) ballAt("plant", centre, ELBOW_R, { tone: "hi", name: `fitting.elbow${index + 1}` });
pipe("plant", [[PORT_X[0], MOD_FRONT, Z_SUP_HDR], [PORT_X[0], HDR_Y, Z_SUP_HDR], into(E1, [-300, HDR_Y, Z_SUP_HDR], ELBOW_R, MAIN_R)], MAIN_R, { name: "supply.header", flanges: [true, false], tees: [{ at: [PORT_X[1], HDR_Y, Z_SUP_HDR], R: HDR_TEE_R }] });
pipe("plant", [into(E1, E2, ELBOW_R, MAIN_R), into(E2, E1, ELBOW_R, MAIN_R)], MAIN_R, { name: "supply.drop", flanges: [false, false] });
pipe("plant", [into(E2, E3, ELBOW_R, MAIN_R), into(E3, E2, ELBOW_R, MAIN_R)], MAIN_R, { name: "supply.riser", flanges: [false, false] });
pipe("plant", [into(E3, supEnd, ELBOW_R, MAIN_R), [supEnd[0] - Math.sqrt(SUP_TEE_R ** 2 - MAIN_R ** 2), SUP_Y, Z_SUP]], MAIN_R, {
  name: "supply",
  flanges: [false, false],
  tees: [{ at: [BRANCH_X[0], SUP_Y, Z_SUP], R: SUP_TEE_R }, { at: [BRANCH_X[1], SUP_Y, Z_SUP], R: SUP_TEE_R }],
});
ballAt("plant", supEnd, SUP_TEE_R, { tone: "hi", name: "fitting.supply.end" });
pipe("plant", [[PORT_X[1], MOD_FRONT, Z_SUP_HDR], [PORT_X[1], HDR_Y - Math.sqrt(HDR_TEE_R ** 2 - MAIN_R ** 2), Z_SUP_HDR]], MAIN_R, { name: "supply.stub", flanges: [true, false] });
// 回水：3 号房 → 沿楼前（-28，高一层）往西 → 转向南到泵进口；泵出口 → 往西 → 北上到集管 → 进 2# 模块，1# 模块从三通取水
const retEnd = [BRANCH_X[2], MAIN_Y, Z_RET];
const RETURN = pipe("plant", [[retEnd[0] - Math.sqrt(SUP_TEE_R ** 2 - MAIN_R ** 2), MAIN_Y, Z_RET], [-60, MAIN_Y, Z_RET], [-60, PUMP[1], Z_RET], [PUMP[0] + NOZZLE / 2, PUMP[1], Z_RET]], MAIN_R, {
  name: "return",
  flanges: [false, true],
  tees: [{ at: [BRANCH_X[1], MAIN_Y, Z_RET], R: SUP_TEE_R }, { at: [BRANCH_X[0], MAIN_Y, Z_RET], R: SUP_TEE_R }],
});
ballAt("plant", retEnd, SUP_TEE_R, { tone: "hi", name: "fitting.return.end" });
const E4 = [-270, HDR_Y, Z_RET];
ballAt("plant", E4, ELBOW_R, { tone: "hi", name: "fitting.elbow4" });
pipe("plant", [[PUMP[0] - NOZZLE / 2, PUMP[1], Z_RET], [-270, PUMP[1], Z_RET], into(E4, [-270, PUMP[1], Z_RET], ELBOW_R, MAIN_R)], MAIN_R, { name: "return.pump", flanges: [true, false] });
pipe("plant", [into(E4, [0, HDR_Y, Z_RET], ELBOW_R, MAIN_R), [PORT_X[1], HDR_Y, Z_RET], [PORT_X[1], MOD_FRONT, Z_RET]], MAIN_R, {
  name: "return.plant",
  flanges: [false, true],
  tees: [{ at: [PORT_X[0], HDR_Y, Z_RET], R: HDR_TEE_R }],
});
pipe("plant", [[PORT_X[0], MOD_FRONT, Z_RET], [PORT_X[0], HDR_Y - Math.sqrt(HDR_TEE_R ** 2 - MAIN_R ** 2), Z_RET]], MAIN_R, { name: "return.stub", flanges: [true, false] });

// 每间房的支管：供水在下、回水在上，从主管三通出来往北，到墙根转向西接风机盘管；回水支管上装电动阀
const VALVES = [];
BRANCH_X.forEach((bx, index) => {
  const last = index === 2;
  for (const [z, kind, y0] of [[Z_SUP, "sup", SUP_Y], [Z_RET, "ret", MAIN_Y]]) {
    const R0 = SUP_TEE_R;
    const control = [[bx, y0 - Math.sqrt(R0 * R0 - BR_R * BR_R), z], [bx, PORT_Y, z], [FCU_END[index], PORT_Y, z]];
    const line = pipe("plant", control, BR_R, { name: `branch${index}.${kind}`, flanges: [false, true], tone: "hi", maxLength: 16, ...(kind === "ret" ? { valve: { at: [bx, VALVE_Y, z] } } : {}) });
    void last;
    if (kind === "ret") VALVES.push({ index, centre: line.valve.centre, top: line.valve.centre[2] + BR_R * 1.95 + 3.2 + 1.2 });
  }
});
// FQ71A 电动执行器：方盒 + 盖线 + 指示针（每帧按开度转）
VALVES.forEach(({ index, centre, top }) => {
  const plan = { x: centre[0] - 5, y: centre[1] - 5, w: 10, d: 10, r: 1 };
  boxAt("FQ71A", plan, top, 9, { tone: "hi" }, {
    name: `FQ71A.${index}`,
    extra: Ln(k.planOutline(k.insetPlan(plan, 1.2), top + 9, P, 2), { tone: "faint" }) + `<path class="iso-line" data-tone="lit" data-free="end" data-pointer="${index}" d="" style="stroke-width:1.1"/>` + Ln(k.ring(centre[0], centre[1], 1, top + 9, P, 12), { tone: "mid" }),
  });
});
// 温度传感器：供、回水主管各一支，从管侧（朝 +y）插入：凸台、杆、表头
for (const [y, z, name, owner] of [[SUP_Y, Z_SUP, "sup", "supply"], [MAIN_Y, Z_RET, "ret", "return"]]) {
  const boss = [40, y, z + MAIN_R - 0.45];
  const up = [0, 0, 1];
  discAt("TS", boss, up, 0, 2.2, 1.8, { tone: "hi" }, { name: `TS.${name}.boss`, owner });
  discAt("TS", boss, up, 2.2, 6.2, 0.8, { tone: "mid" }, { name: `TS.${name}.stem`, owner });
  discAt("TS", boss, up, 6.2, 9.4, 2.6, { tone: "hi" }, { name: `TS.${name}.head`, owner, extra: Ln(G.circleOf(G.frameAlong(boss, up), 9.4, 1.4, P, 16), { tone: "lo" }) });
}
// 管道支架
for (const [x, y, z, owner] of [[-270, 0, Z_RET, "return.pump"], [-210, PUMP[1], Z_RET, "return.pump"], [-60, 8, Z_RET, "return"], [-80, PUMP[1], Z_RET, "return"], [-200, HDR_Y, Z_RET, "return.plant"], [30, SUP_Y, Z_SUP, "supply"], [140, SUP_Y, Z_SUP, "supply"], [235, SUP_Y, Z_SUP, "supply"]]) support("plant", x, y, z, MAIN_R, owner);

// ---------- 排序、成图 ----------
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
const groups = R.items.map((item) => `<g class="it" data-piece="${item.piece}">${item.svg}</g>`).join("");

const svg = k.figureSvg({
  width: W,
  height: H,
  label: "风冷模块类小机房的教学模型：左后方两台风冷模块，左前方一台立式冷冻水泵和电控板，右后方剖开的三间客房，每间一台风机盘管。供水管从模块出来沿楼前送到各房，回水经水泵回到模块。",
  body: [...back, `<g class="ac-items">${groups}</g>`],
});

const DATA = {
  P,
  FANS,
  VALVES: VALVES.map(({ centre, top }) => ({ c: [centre[0], centre[1]], z: top + 9 })),
  MODES: M.MODES,
  PIECES: ["W01G", "FQ24", "F18G", "4G", "FQ71A", "FQ31", "VFD", "TS"],
  PRODUCT_OF: { W01G: "W01G", FQ24: "FQ24", F18G: "F18G", "4G温湿度": "4G", FQ71A: "FQ71A", FQ31: "FQ31", 变频器: "VFD", 温度传感器: "TS" },
  DROP: k.axisVector(P, [0, 0, 1]),
};

const modeButtons = M.MODES.map((mode) => `<button type="button" class="ac-mode" data-mode="${mode.id}"><span class="ac-num">${String(mode.id).padStart(2, "0")}</span>${mode.name}</button>`).join("");
const roomButtons = [0, 1, 2].map((index) => `<button type="button" class="ac-room" data-room="${index}">${index + 1} 号房 <b data-room-state="${index}">有人</b></button>`).join("");
const corners = `<div class="iso-plate-corners" aria-hidden="true"><span class="iso-plate-corner" data-corner="fig">展品 02</span><span class="iso-plate-corner" data-corner="title">风冷模块类小机房</span><span class="iso-plate-corner" data-corner="hint">左右移动指针调室外温度 · 点房间开关空调</span><span class="iso-plate-corner" data-corner="readout" data-readout>室外 30 ℃</span></div>`;
const stage = `<div class="iso-stage ac-stage" tabindex="0" role="slider" aria-label="风冷模块小机房。左右方向键调室外温度，数字键 1 到 5 切换方案。" aria-valuemin="22" aria-valuemax="36" aria-valuenow="30">${svg}</div>`;
const panel = `<div class="ac-panel"><div class="ac-modes" role="tablist">${modeButtons}</div><div class="ac-rule" data-rule></div><div class="ac-kit"><span class="ac-kit-label">本方案装上的产品</span><span data-kit></span></div><div class="ac-rooms">${roomButtons}</div><dl class="ac-stats" data-stats></dl></div>`;
const caption = "一块教具底板上的小机房：两台 65 kW 风冷模块并联，一台立式冷冻水泵把回水打回模块，三间客房各一台风机盘管。五种方案的设备完全一样，区别只在装了哪些飞奕控制器、用什么规则控制。切换方案时，对应的控制器会装到各自的底座上，下面的数字按同一套模型实时计算。参数是教学示意值：设计供回水 7/12 ℃，出水每升 1 ℃ 主机 COP 约升 2%，水泵功率与转速三次方成正比，变频下限 30 Hz。";
const body = `<figure class="iso-figure ac"><div class="iso-plate">${corners}${stage}</div><figcaption class="iso-legend">${panel}<span class="iso-caption">${caption}</span></figcaption></figure>`;

const CSS = readFileSync(join(HERE, "air-cooled.css"), "utf8");
const LIVE = `const MODEL = (() => { ${readFileSync(join(HERE, "model.mjs"), "utf8").replace(/^export /gm, "")}; return { MODES, solve, baseline, ROOM_SET, LWT_MIN }; })();\n` + readFileSync(join(HERE, "live.js"), "utf8").replace("__DATA__", JSON.stringify(DATA));
const page = k.pageHtml({ title: "风冷模块类小机房 · 飞奕群控数字展馆", theme: THEME, body: `<style>${CSS}</style><p class="ac-back"><a href="../../index.html">← 返回展馆</a></p>${body}`, script: kitScript() + LIVE, width: 1040 });
const out = join(HERE, "index.html");
writeFileSync(out, page);
console.log("wrote", out, `${(page.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);

A.auditOrExit(R, P, {});
