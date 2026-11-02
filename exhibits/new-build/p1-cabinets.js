// 外滩源一期制冷机房各控制柜的柜内布置（照外滩源项目 cabinet-interior.js，按《外滩源图纸交付材料》柜内摆件图）。
// 坐标为图纸毫米，原点在柜体正面中心，x 向右、y 向上；尺寸为器件外框（宽 × 高）。
// FQ31 / FQ22（KZ）/ W01P / FQ12 / 变频器用产品模型（装卸件），NO / NC / YY / II / IO 是 FQ22 的扩展子模块，其余器件按常见外形示意。
import { THREE } from "../../src/exhibit-kit.js";
import { block, box, cyl, mat } from "../../src/equipment.js";
import { fqSub } from "../../src/product-models.js";

const din = (x, y, label) => ({ kind: "module", x, y, w: 31, h: 90, label });
const modules = (x0, pitch, y, labels) => labels.map((label, index) => din(x0 + index * pitch, y, label));
const terminals = (x, y, n) => ({ kind: "terminals", x, y, n });

export const LAYOUTS = {
  // 一期 1#～3# 智能模块控制柜（一期制冷图纸 1～3，600×1000）
  "P1C-1": {
    rails: [[300, -232, 222], [71, -232, 222], [-185, -232, 222], [-360, -60, 60]],
    ducts: [430, 190, -55, -290, -440],
    items: [
      { kind: "jci", x: -88, y: 297, w: 251, h: 110 },
      { kind: "fq12", x: 96, y: 298, w: 100, h: 67 },
      { kind: "power", x: 178, y: 305, w: 53, h: 73 },
      { kind: "w01p", x: -144, y: 70, w: 149, h: 113 },
      { kind: "w01p", x: 6, y: 70, w: 149, h: 113 },
      din(99, 71, "FQ31"), din(133, 71, "FQ31"),
      terminals(178, 71, 8),
      { kind: "rcd", x: -177, y: -185, w: 64, h: 95 },
      { kind: "filter", x: -105, y: -185, w: 42, h: 72 },
      { kind: "socket", x: -49, y: -185, w: 35, h: 85 },
      { kind: "psu", x: -8, y: -184, w: 40, h: 127 },
      { kind: "switch", x: 103, y: -184, w: 177, h: 127 },
      terminals(3, -360, 8),
      { kind: "ground", x: -169, y: -360, w: 100, h: 18 },
    ],
  },
  "P1C-2": {
    rails: [[312, -232, 232], [75, -232, 222], [-174, -232, 222], [-362, -232, 0]],
    ducts: [430, 190, -50, -285, -440],
    items: [
      { kind: "switch", x: -130, y: 312, w: 175, h: 127 },
      ...modules(-24, 31.6, 312, ["FQ31", "FQ31", "FQ31", "KZ", "NO", "YY", "YY"]),
      { kind: "relay", x: 192, y: 312, w: 21, h: 56 }, { kind: "relay", x: 213, y: 312, w: 21, h: 56 },
      ...modules(-201, 32, 76, ["KZ", "NO", "NO", "YY", "YY"]),
      { kind: "relay", x: -46, y: 73, w: 21, h: 56 }, { kind: "relay", x: -25, y: 73, w: 21, h: 56 },
      ...modules(1, 32, 76, ["FQ31", "FQ31", "FQ31", "FQ31"]),
      terminals(170, 74, 16),
      { kind: "rcd", x: -185, y: -175, w: 63, h: 94 },
      { kind: "filter", x: -117, y: -175, w: 55, h: 72 },
      { kind: "psu", x: -58, y: -175, w: 40, h: 126 },
      terminals(6, -174, 12), terminals(62, -174, 6), terminals(109, -174, 8),
      terminals(146, -174, 2), terminals(168, -174, 2), terminals(187, -174, 1),
      terminals(-192, -362, 8), terminals(-140, -362, 8), terminals(-96, -362, 6), terminals(-53, -362, 6),
      { kind: "ground", x: 100, y: -362, w: 100, h: 18 },
    ],
  },
  "P1C-3": {
    rails: [[289, -232, 222], [53, -232, 222], [-192, -232, 222]],
    ducts: [420, 170, -70, -310, -440],
    items: [
      ...modules(-204, 31, 289, ["FQ31", "KZ", "NO", "NC", "YY", "YY", "YY", "II", "IO", "FQ31"]),
      { kind: "ai6", x: 138, y: 291, w: 90, h: 128 },
      ...modules(-204, 31, 53, ["KZ", "NO", "NC", "YY", "YY", "II", "IO", "FQ31"]),
      { kind: "ai6", x: 82, y: 53, w: 80, h: 124 },
      terminals(155, 53, 8), terminals(195, 53, 4),
      { kind: "rcd", x: -184, y: -191, w: 65, h: 98 },
      { kind: "filter", x: -112, y: -191, w: 55, h: 72 },
      { kind: "psu", x: -56, y: -191, w: 40, h: 126 },
      terminals(48, -192, 28), terminals(170, -192, 14),
      { kind: "ground", x: -150, y: -380, w: 100, h: 18 },
    ],
  },
  // 一期冷却塔 1#、2# 控制柜（一期制冷图纸 4、5，600×800）
  "P1T-1": {
    height: 800,
    rails: [[230, -232, 222], [20, -232, 222], [-190, -232, 222]],
    ducts: [335, 125, -85, -295],
    items: [
      { kind: "psu", x: -235, y: 230, w: 40, h: 126 },
      ...modules(-190, 31, 230, ["FQ31", "KZ", "NO", "NC", "YY", "YY", "YY", "II", "IO", "FQ31"]),
      { kind: "ai6", x: 160, y: 230, w: 80, h: 124 },
      { kind: "rcd", x: -235, y: 20, w: 63, h: 94 },
      { kind: "filter", x: -170, y: 20, w: 42, h: 72 },
      ...modules(-120, 31, 20, ["KZ", "NO", "NC", "YY", "YY", "YY", "II", "IO", "FQ31"]),
      terminals(-120, -190, 24), terminals(-20, -190, 6), terminals(30, -190, 4), terminals(140, -190, 30),
      { kind: "ground", x: -200, y: -340, w: 100, h: 18 },
    ],
  },
  "P1T-2": {
    height: 800,
    rails: [[200, -232, 222], [-40, -232, 222]],
    ducts: [320, 80, -160, -300],
    items: [
      ...modules(-220, 31, 200, ["FQ31", "KZ", "NO", "NO", "NO", "NO", "YY", "YY", "YY", "YY"]),
      ...[0, 1, 2, 3].map((index) => ({ kind: "relay", x: 95 + index * 22, y: 200, w: 21, h: 56 })),
      { kind: "rcd", x: -225, y: -40, w: 63, h: 94 },
      { kind: "filter", x: -160, y: -40, w: 42, h: 72 },
      { kind: "psu", x: -110, y: -40, w: 40, h: 126 },
      terminals(0, -40, 16), terminals(70, -40, 8), terminals(120, -40, 6), terminals(160, -40, 4), terminals(195, -40, 4), terminals(222, -40, 1),
      { kind: "ground", x: -200, y: -230, w: 100, h: 18 },
    ],
  },
  // 最不利末端温度采集柜（600×800，柜体同一期冷却塔控制柜）：一根导轨上 24V 电源、FQ31、温度采集模块
  WT: {
    height: 800,
    rails: [[60, -232, 222]],
    ducts: [180, -60],
    items: [
      { kind: "psu", x: -150, y: 60, w: 40, h: 126 },
      din(-90, 60, "FQ31"),
      { kind: "ai6", x: -10, y: 60, w: 80, h: 124 },
      terminals(120, 60, 12),
      { kind: "ground", x: -150, y: -250, w: 100, h: 18 },
    ],
  },
  // 集水井 4G 模块箱：一个 FQ31 经 4G 上传液位
  SUMP: {
    width: 400, height: 500,
    rails: [[40, -150, 150]],
    ducts: [160, -80],
    items: [
      { kind: "psu", x: -90, y: 40, w: 40, h: 126 },
      din(-30, 40, "FQ31"),
      terminals(70, 40, 8),
    ],
  },
  // 配电室 4# 柜（950×2200）：上部两台变频器，下面一排端子，再下面一排 FQ31 / FQ22 / NO / NC / YY / YY / II / IO 模块
  "DUTY-4": {
    width: 950, height: 2200,
    rails: [[-150, -400, 400], [-420, -400, 400]],
    ducts: [1030, -640],
    items: [
      { kind: "vfd", x: -200, y: 585, w: 250, h: 790 },
      { kind: "vfd", x: 200, y: 585, w: 250, h: 790 },
      { ...terminals(0, -150, 16), pitch: 12 },
      ...["FQ31", "KZ", "NO", "NC", "YY", "YY", "II", "IO"].map((label, index) => ({ kind: "module", x: -168 + index * 48, y: -420, w: 46, h: 134, label })),
      { kind: "ground", x: -320, y: -700, w: 100, h: 18 },
    ],
  },
};

const DEPTH = { module: 63, terminals: 42, rcd: 74, filter: 52, socket: 58, psu: 100, switch: 78, relay: 58, ai6: 60, jci: 62, power: 55, ground: 12 };
const C = {
  white: mat("#eef0ee", { rough: 0.5 }), grey: mat("#9aa1a6", { rough: 0.45 }), dark: mat("#3a3f45", { rough: 0.5 }), black: mat("#22262a", { rough: 0.5 }),
  alu: mat("#c4c8cb", { rough: 0.35, metal: 0.6 }), duct: mat("#b9bdc0", { rough: 0.6 }), rail: mat("#b8bec2", { rough: 0.3, metal: 0.8 }),
  copper: mat("#c58a4a", { rough: 0.35, metal: 0.7 }), blue: mat("#2f6fd8", { rough: 0.5 }), green: mat("#4dff7a", { emissive: "#4dff7a", emissiveIntensity: 1.4 }),
  screen: mat("#1b3a2a", { emissive: "#3cff7c", emissiveIntensity: 0.25 }), term: [mat("#b9bec2"), mat("#d9dde0")],
};
const NAMES = { FQ31: "FQ31 万能通讯模块", FQ22: "FQ22 IO 管理单元（KZ + NO / NC / YY / II / IO 子模块）" };

// 往 cabinet() 返回的柜子里装一张布置图。X：createExhibit 的返回值；screens：{ 器件种类: 标签里的读数 html }
export function fillCabinet(X, cab, name, { screens = {} } = {}) {
  const L = LAYOUTS[name];
  const k = cab.w / ((L.width ?? 600) / 1000) / 1000; // 图纸毫米 → 米（柜体按场景尺寸等比放大）
  const I = cab.inside;
  const at = (x, y) => [x * k, cab.h / 2 + y * k];
  const innerW = cab.w / 2 - 0.04;
  for (const y of L.ducts) block(I, [-innerW, at(0, y)[1] - 30 * k, 0.003], [innerW, at(0, y)[1] + 30 * k, 60 * k], C.duct); // 线槽
  for (const [y, x0, x1] of L.rails) block(I, [x0 * k, at(0, y)[1] - 17.5 * k, 0.003], [x1 * k, at(0, y)[1] + 17.5 * k, 10 * k], C.rail); // 导轨
  const counts = {}, first = {};
  const place = (piece, id, [x, y], h, scale) => {
    const g = X.piece(piece, I);
    g.position.set(x, y - h / 2, 0.012);
    g.userData.lift = 0.12;
    g.userData.cabinet = cab;
    cab.products.add(piece);
    const model = typeof id === "string" ? X.product(id, scale) : id;
    if (typeof id !== "string") model.scale.setScalar(0.001 * scale);
    g.add(model);
    counts[piece] = (counts[piece] ?? 0) + 1;
    first[piece] ??= g;
    return g;
  };
  for (const it of L.items) {
    const [x, y] = at(it.x, it.y);
    const w = (it.w ?? 0) * k, h = (it.h ?? 0) * k, d = (DEPTH[it.kind] ?? 50) * k;
    const bx = (mtl, dd = d) => block(I, [x - w / 2, y - h / 2, 0.012], [x + w / 2, y + h / 2, 0.012 + dd], mtl);
    if (it.kind === "module") {
      const s = (it.h / 90) * k * 1000;
      if (it.label === "FQ31") place("FQ31", "FQ31", [x, y], h, s);
      else if (it.label === "KZ") place("FQ22", "FQ22", [x, y], h, s);
      else place("FQ22", fqSub(it.label), [x, y], h, s);
    } else if (it.kind === "w01p") {
      const g = place("W01P", "W01P", [x, y], h, k * 1000);
      if (counts.W01P === 1) g.userData.label = X.tag(g, screens.w01p ?? "W01P 水机控制器", [0, 0.2, 0.15]);
    } else if (it.kind === "fq12") {
      const g = place("FQ12", "FQ12", [x, y], h, k * 1000);
      g.userData.label = X.tag(g, screens.fq12 ?? "FQ12 小型边缘终端", [0, 0.18, 0.15]);
    } else if (it.kind === "vfd") {
      const g = place("变频器", "变频器", [x, y], h, 1000);
      g.children[0].scale.set((it.w / 140) * k, (it.h / 220) * k, 0.9 * k);
      if (counts["变频器"] === 1) g.userData.label = X.tag(g, "变频器 · 冷冻泵", [0, h + 0.08, 0.2]);
      else g.userData.label = X.tag(g, "变频器 · 冷却泵", [0, h + 0.08, 0.2]);
    } else if (it.kind === "terminals") {
      const p = (it.pitch ?? 6.2) * k, x0 = x - ((it.n - 1) * p) / 2;
      for (let i = 0; i < it.n; i++) block(I, [x0 + i * p - p * 0.45, y - 25 * k, 0.012], [x0 + i * p + p * 0.45, y + 25 * k, 0.012 + DEPTH.terminals * k], C.term[i % 2]);
    } else if (it.kind === "ground") bx(C.copper);
    else if (it.kind === "psu") (bx(C.alu), block(I, [x - w * 0.3, y + h * 0.3, 0.012 + d], [x - w * 0.1, y + h * 0.36, 0.014 + d], C.green));
    else if (it.kind === "rcd") (bx(C.white), block(I, [x - w * 0.15, y - h * 0.05, 0.012 + d], [x + w * 0.15, y + h * 0.15, 0.03 + d], C.blue));
    else if (it.kind === "switch") (bx(C.dark), [...Array(10)].forEach((_, i) => block(I, [x - w * 0.42 + i * w * 0.085, y - h * 0.1, 0.012 + d], [x - w * 0.42 + i * w * 0.085 + w * 0.06, y + h * 0.05, 0.015 + d], C.black)));
    else if (it.kind === "jci") (bx(C.black), block(I, [x - w * 0.4, y + h * 0.05, 0.012 + d], [x - w * 0.05, y + h * 0.35, 0.014 + d], C.screen));
    else if (it.kind === "socket" || it.kind === "relay") bx(C.white);
    else bx(C.grey); // filter / ai6 / power
  }
  for (const piece of Object.keys(first)) if (!first[piece].userData.label) first[piece].userData.label = X.tag(first[piece], `${NAMES[piece] ?? piece}${counts[piece] > 1 ? ` × ${counts[piece]}` : ""}`, [0, 0.2, 0.15]);
  return cab;
}

// 柜门外的一排电表（随柜门开合）
export function doorMeters(X, cab, n, { y = cab.h * 0.62, text } = {}) {
  return Array.from({ length: n }, (_, i) => {
    const g = X.piece("电表", cab.pivot);
    g.position.set(cab.w / 2 + (i - (n - 1) / 2) * 0.19, y, 0.022);
    g.add(X.product("电表", 1.6));
    if (!i && text) g.userData.tag = X.tag(g, text, [0, 0.26, 0.05]);
    return g;
  });
}

export { THREE };
