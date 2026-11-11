// 酒店客房（2026-11-09 01-1 窗口；用户：「整个场景再优化，现在有些粗糙、太简陋，尤其是房间里」）。
// 换掉 kit/equipment.js 的 guestRoom（一张床 + 一个床头柜）：hotelRoom(parent, x, y, z, opts) 参数和 guestRoom 一样——
//   x 是床的西边（床宽 1.6 m 往 +x）、y 是地面、z 是后墙内皮（床头靠着它，床往 +z 伸 2.1 m）。床的位置和原来完全一样，方案里装的产品不用挪。
// 画的东西：木地板 + 床下地毯、床头墙饰面 + 踢脚线、软包床头（竖向分格）、床（床架、床垫、被子、床尾巾、枕头、靠枕）、
//   两侧床头柜（抽屉缝、拉手）+ 台灯（灯罩微亮）、床头上方挂画、床尾凳；可选：书桌 + 椅子 + 墙上电视、衣柜、单人沙发 + 小圆几 + 落地灯、西侧隔墙（带挂画）。
// 演示用的产品位置要留空（按各楼的产品来，opts 里关掉 / 挪开会挡住产品的件）：
//   A 楼 3F、4F（main.js，x = -11.2）：4G 温湿度 + 插座在 x -8.2～-7.4、离地 1.0～1.6 m；F18G / 插卡取电在 x -6.7～-6.2、离地 1.0～1.6 m；风盘在 x -5.55 吊顶里 → 书桌放 x -5.95～-4.85（电视顶 1.7 m，在风盘下面），衣柜放东边前面。
//   C 楼（main.js，x = 21.6）：西边已有柜机 / 挂机 + FD02G 插座 + 茶几椅子 → 不画沙发、衣柜、隔墙；书桌放床东边。
//   D 楼（bld-d.js，x = -4.8，z = -5）：F18G 在 x -2.3、1F 后墙 4G 温湿度在 x -5.2 离地 1.45 m、FQ71A 和回水管在 x -0.3 一带 → 书桌在 x -2.0～-0.9，不画衣柜。
// 性能：每间房的零件按材质合并成 6 个网格左右（⑥ 里一排房间会复制很多间）。挂画、电视屏是画布贴图，各一块小网格。
import { THREE } from "../kit/exhibit-kit.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// ---------- 合并网格：按材质分组收集，最后每组合成一个网格 ----------
const KINDS = {
  wood: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.02 }),
  fabric: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
  plain: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }),
  gloss: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1 }),
  metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7 }),
  glow: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0xffd9a0, emissiveIntensity: 0.55 }),
};
const MATS = {};
const matOf = (k) => (MATS[k] ??= KINDS[k]());
class Kit {
  constructor() { this.lists = Object.fromEntries(Object.keys(KINDS).map((k) => [k, []])); }
  add(geo, color, kind) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    const c = new THREE.Color(color), n = g.getAttribute("position").count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.lists[kind].push(g);
  }
  block(a, b, color, kind = "wood") {
    const s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    this.add(new THREE.BoxGeometry(...s).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), color, kind);
  }
  // 圆角块（床垫、被子、软包、坐垫）：倒角近似成「中间一块 + 四边各收一点」
  soft(a, b, color, kind = "fabric", r = 0.03) {
    this.block([a[0] + r, a[1], a[2]], [b[0] - r, b[1], b[2]], color, kind);
    this.block([a[0], a[1] + r * 0.6, a[2] + r], [b[0], b[1] - r * 0.6, b[2] - r], color, kind);
  }
  cyl([x, y, z], r, h, color, kind = "wood", { r2 = r, seg = 20 } = {}) {
    this.add(new THREE.CylinderGeometry(r2, r, h, seg).translate(x, y, z), color, kind);
  }
  build(parent) {
    for (const [k, list] of Object.entries(this.lists)) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list, false), matOf(k));
      for (const g of list) g.dispose();
      m.castShadow = k !== "glow";
      m.receiveShadow = true;
      parent.add(m);
    }
  }
}

// ---------- 画布贴图：挂画（抽象山水色块）、电视屏、木地板纹 ----------
const TEX = {};
function canvasTex(key, w, h, draw) {
  if (TEX[key]) return TEX[key];
  const cv = document.createElement("canvas");
  cv.width = w, cv.height = h;
  draw(cv.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (TEX[key] = t);
}
const artTex = (v) => canvasTex(`art${v}`, v ? 320 : 512, v ? 470 : 320, (c, W, H) => { // v = 1：竖幅（隔墙上那幅）
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, v ? "#e9e4da" : "#ece6db");
  g.addColorStop(1, v ? "#d9d0c2" : "#ded4c4");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // 远山（三层，越近越深）
  const hills = v ? [["#b9c4c9", 0.55], ["#8fa1aa", 0.68], ["#5f7480", 0.82]] : [["#c9c0b0", 0.52], ["#a99a83", 0.66], ["#7d6c57", 0.8]];
  hills.forEach(([col, base], i) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, H * (base - 0.12 * Math.sin((x / W) * Math.PI * (1.3 + i * 0.6) + i * 1.7) - 0.05 * Math.sin((x / W) * 9 + i)));
    c.lineTo(W, H);
    c.fill();
  });
  c.fillStyle = v ? "#c98f5a" : "#b5543c"; // 一轮淡淡的日头
  c.globalAlpha = 0.8;
  c.beginPath();
  c.arc(W * 0.72, H * 0.3, H * 0.09, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
});
const tvTex = () => canvasTex("tv", 256, 144, (c, W, H) => {
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#1b2a38");
  g.addColorStop(1, "#0d1218");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,0.08)";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(W * 0.45, 0);
  c.lineTo(W * 0.15, H);
  c.lineTo(0, H);
  c.fill();
});
// 墙布：暖灰底 + 细竖条纹 + 小菱形暗纹（方案库里楼板虚化后不再投影，墙面被照得很亮，纯色会发白，有纹理才看得出是墙）
const wallTex = () => {
  const t = canvasTex("wall", 256, 256, (c, W, H) => {
    c.fillStyle = "#cdbfa6";
    c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 32) {
      c.fillStyle = "rgba(255, 250, 240, 0.22)";
      c.fillRect(x, 0, 12, H);
      c.fillStyle = "rgba(120, 100, 75, 0.12)";
      c.fillRect(x + 12, 0, 2, H);
    }
    c.fillStyle = "rgba(120, 100, 75, 0.14)";
    for (let y = 16; y < H; y += 64) for (let x = 22; x < W; x += 64) {
      c.beginPath();
      c.moveTo(x, y - 7); c.lineTo(x + 5, y); c.lineTo(x, y + 7); c.lineTo(x - 5, y);
      c.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const floorTex = () => {
  const t = canvasTex("floor", 512, 512, (c, W, H) => {
    c.fillStyle = "#cfb48f";
    c.fillRect(0, 0, W, H);
    const rows = 8, rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (W / 3);
      for (let x = -off; x < W; x += W / 1.5) {
        const k = ((r * 7 + Math.round(x)) % 5) / 5;
        c.fillStyle = `rgb(${200 + k * 18}, ${172 + k * 14}, ${132 + k * 12})`;
        c.fillRect(x + 1, r * rh + 1, W / 1.5 - 2, rh - 2);
        c.strokeStyle = "rgba(120, 90, 60, 0.18)";
        for (let i = 0; i < 4; i++) { // 木纹
          c.beginPath();
          const yy = r * rh + rh * (0.2 + 0.2 * i);
          c.moveTo(x, yy);
          c.bezierCurveTo(x + W * 0.2, yy - 3, x + W * 0.4, yy + 3, x + W / 1.5, yy);
          c.stroke();
        }
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// 贴图面板（挂画、电视屏、地板）：材质按贴图缓存
const PANEL = {};
function panel(parent, tex, w, h, at, { rotY = 0, rotX = 0, repeat = null, rough = 0.8, key } = {}) {
  const k = key ?? tex.uuid;
  let m = PANEL[k];
  if (!m) {
    const t = repeat ? tex.clone() : tex;
    if (repeat) (t.needsUpdate = true), t.repeat.set(...repeat);
    m = PANEL[k] = new THREE.MeshStandardMaterial({ map: t, roughness: rough });
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(...at);
  mesh.rotation.set(rotX, rotY, 0);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// 颜色
const C = {
  walnut: "#7b5a40", walnutDark: "#5a4030", oak: "#c8b08c", wall: "#e3dbcf", wallAccent: "#d4c8b6", base: "#8b7864",
  head: "#9a8f83", headLine: "#857a6f", sheet: "#f8f7f3", duvet: "#f3f1ec", runner: "#33506e", runnerGold: "#b99a5a",
  pillow: "#fbfaf6", cushion: "#c4a06b", carpet: "#b7ad9f", carpetEdge: "#9f9486", lamp: "#f3e4c6", brass: "#b8955a",
  black: "#2a2c2f", chair: "#6f7f8e", sofa: "#5d6f7f", tvFrame: "#1a1b1d", handle: "#c8c3ba",
};

// 床头柜 + 台灯：cx 柜子中心 x
function nightstand(K, cx, y, z) {
  K.block([cx - 0.25, y, z + 0.02], [cx + 0.25, y + 0.52, z + 0.44], C.walnut, "wood");
  K.block([cx - 0.235, y + 0.27, z + 0.44], [cx + 0.235, y + 0.275, z + 0.443], C.walnutDark, "plain"); // 抽屉缝
  K.block([cx - 0.06, y + 0.385, z + 0.44], [cx + 0.06, y + 0.395, z + 0.455], C.handle, "metal"); // 拉手
  K.block([cx - 0.06, y + 0.155, z + 0.44], [cx + 0.06, y + 0.165, z + 0.455], C.handle, "metal");
  K.block([cx - 0.26, y + 0.52, z + 0.01], [cx + 0.26, y + 0.545, z + 0.45], C.walnutDark, "wood"); // 台面
  K.cyl([cx + 0.05, y + 0.56, z + 0.2], 0.06, 0.03, C.brass, "metal"); // 台灯底座
  K.cyl([cx + 0.05, y + 0.7, z + 0.2], 0.012, 0.26, C.brass, "metal");
  K.cyl([cx + 0.05, y + 0.9, z + 0.2], 0.11, 0.2, C.lamp, "glow", { r2: 0.085, seg: 24 }); // 灯罩（微亮）
  K.block([cx - 0.17, y + 0.545, z + 0.24], [cx - 0.05, y + 0.575, z + 0.33], "#d8d2c8", "plain"); // 一本书
}

export function hotelRoom(parent, x, y, z = -3, opts = {}) {
  const o = {
    left: true, art: true, bench: true,
    floor: [-1.3, 6.6, 3.8], // 地板：x + 起止、往 +z 的进深；false 不画
    desk: { dx: 5.25 }, // 书桌西边离床西边的距离；false 不画
    wardrobe: { dx: 5.9, dz: 1.8 }, // 衣柜西边、前后（离后墙）
    lounge: { dx: -0.8, dz: 2.75 }, // 单人沙发中心
    partition: -1.35, // 西侧隔墙的 x（相对床西边）；null 不画
    finish: true, // 整面后墙贴一层暖色墙布（原来的楼墙是冷白色，近看温湿度、温控器像悬在半空）
    ...opts,
  };
  const g = new THREE.Group();
  parent.add(g);
  const K = new Kit();
  // ---------- 地面：木地板（贴图）+ 床下地毯 ----------
  if (o.floor) {
    const [f0, f1, d] = o.floor;
    const fl = panel(g, floorTex(), f1 - f0, d, [x + (f0 + f1) / 2, y + 0.004, z + d / 2], { rotX: -Math.PI / 2, repeat: [(f1 - f0) / 2.4, d / 2.4], rough: 0.55, key: `floor${f1 - f0}x${d}` });
    fl.castShadow = false;
    K.block([x + o.floor[0], y, z], [x + o.floor[1], y + 0.08, z + 0.012], C.base, "plain"); // 后墙踢脚线
    if (o.finish) {
      // 墙布（暖灰）+ 下半截木饰面墙裙（到 0.9 m，插座在 1.0 m 以上不受影响）+ 顶角线：近看产品背后是一面有质感的墙，不再像悬在半空
      const fw = o.floor[1] - o.floor[0], fh = 1.85;
      panel(g, wallTex(), fw, fh, [x + (o.floor[0] + o.floor[1]) / 2, y + 0.9 + fh / 2, z + 0.004], { repeat: [fw / 0.9, fh / 0.9], rough: 0.9, key: `wall${fw.toFixed(2)}` });
      K.block([x + o.floor[0], y + 0.08, z], [x + o.floor[1], y + 0.88, z + 0.012], "#b59a78", "wood");
      K.block([x + o.floor[0], y + 0.88, z], [x + o.floor[1], y + 0.91, z + 0.022], C.walnutDark, "wood"); // 墙裙压条
      K.block([x + o.floor[0], y + 2.75, z], [x + o.floor[1], y + 2.82, z + 0.03], "#f3efe8", "plain"); // 顶角线
    }
  }
  K.block([x - 0.55, y + 0.005, z + 0.9], [x + 2.15, y + 0.016, z + 2.75], C.carpetEdge, "fabric"); // 地毯（压边 + 中间）
  K.block([x - 0.5, y + 0.006, z + 0.95], [x + 2.1, y + 0.019, z + 2.7], C.carpet, "fabric");
  // ---------- 床头墙：饰面板（比墙深一点）+ 软包床头 ----------
  K.block([x - 0.62, y + 0.08, z], [x + 2.22, y + 2.62, z + 0.015], "#c2b39b", "plain"); // 床头饰面板（比墙布深一档）
  K.block([x - 0.25, y + 0.12, z + 0.015], [x + 1.85, y + 1.22, z + 0.09], C.head, "fabric");
  for (let i = 1; i < 7; i++) K.block([x - 0.25 + i * 0.3 - 0.006, y + 0.14, z + 0.09], [x - 0.25 + i * 0.3 + 0.006, y + 1.2, z + 0.096], C.headLine, "fabric"); // 竖向分格
  K.block([x - 0.27, y + 1.22, z + 0.015], [x + 1.87, y + 1.25, z + 0.1], C.walnutDark, "wood"); // 床头顶边
  // ---------- 床 ----------
  K.block([x + 0.04, y, z + 0.12], [x + 1.56, y + 0.08, z + 2.06], C.walnutDark, "wood"); // 床脚（缩进去）
  K.block([x, y + 0.08, z + 0.09], [x + 1.6, y + 0.3, z + 2.1], C.walnut, "wood"); // 床架
  K.soft([x + 0.03, y + 0.3, z + 0.11], [x + 1.57, y + 0.52, z + 2.08], C.sheet, "fabric", 0.035); // 床垫
  K.soft([x - 0.02, y + 0.46, z + 0.62], [x + 1.62, y + 0.565, z + 2.12], C.duvet, "fabric", 0.04); // 被子（从枕头前面盖到床尾）
  K.block([x - 0.035, y + 0.3, z + 1.5], [x + 1.635, y + 0.575, z + 1.9], C.runner, "fabric"); // 床尾巾（两侧垂下来）
  K.block([x - 0.036, y + 0.4, z + 1.53], [x + 1.636, y + 0.408, z + 1.87], C.runnerGold, "fabric");
  for (const dx of [0.4, 1.2]) K.soft([x + dx - 0.33, y + 0.52, z + 0.14], [x + dx + 0.33, y + 0.66, z + 0.5], C.pillow, "fabric", 0.04); // 两个大枕头
  for (const dx of [0.48, 1.12]) K.soft([x + dx - 0.2, y + 0.53, z + 0.45], [x + dx + 0.2, y + 0.75, z + 0.56], C.cushion, "fabric", 0.03); // 两个靠枕
  // ---------- 床头柜 + 台灯 ----------
  nightstand(K, x + 2.0, y, z);
  if (o.left) nightstand(K, x - 0.4, y, z);
  // ---------- 床尾凳 ----------
  if (o.bench) {
    K.soft([x + 0.15, y + 0.38, z + 2.2], [x + 1.45, y + 0.46, z + 2.55], C.runner, "fabric", 0.025);
    for (const [dx, dz] of [[0.2, 2.24], [1.38, 2.24], [0.2, 2.49], [1.38, 2.49]]) K.block([x + dx, y, z + dz], [x + dx + 0.04, y + 0.38, z + dz + 0.04], C.brass, "metal");
  }
  // ---------- 挂画（床头上方） ----------
  if (o.art) {
    K.block([x + 0.17, y + 1.42, z + 0.015], [x + 1.43, y + 2.2, z + 0.045], C.walnutDark, "wood"); // 画框
    panel(g, artTex(0), 1.18, 0.7, [x + 0.8, y + 1.81, z + 0.047]);
  }
  // ---------- 书桌 + 椅子 + 墙上电视 ----------
  if (o.desk) {
    const d0 = x + o.desk.dx, d1 = d0 + 1.1;
    K.block([d0, y + 0.71, z + 0.02], [d1, y + 0.75, z + 0.56], C.walnut, "wood"); // 桌面
    K.block([d0 + 0.02, y + 0.55, z + 0.03], [d1 - 0.02, y + 0.71, z + 0.52], C.walnutDark, "wood"); // 抽屉
    for (const dx of [0.03, 1.03]) K.block([d0 + dx, y, z + 0.04], [d0 + dx + 0.04, y + 0.55, z + 0.5], C.walnutDark, "wood"); // 桌腿板
    K.block([d0 + 0.4, y + 0.62, z + 0.52], [d1 - 0.4, y + 0.635, z + 0.535], C.handle, "metal");
    // 椅子（面朝桌子）
    const cx = d0 + 0.55, cz = z + 0.95;
    K.soft([cx - 0.24, y + 0.44, cz - 0.22], [cx + 0.24, y + 0.52, cz + 0.22], C.chair, "fabric", 0.03);
    K.soft([cx - 0.24, y + 0.52, cz + 0.16], [cx + 0.24, y + 0.95, cz + 0.24], C.chair, "fabric", 0.03);
    for (const [dx, dz] of [[-0.2, -0.18], [0.17, -0.18], [-0.2, 0.17], [0.17, 0.17]]) K.block([cx + dx, y, cz + dz], [cx + dx + 0.03, y + 0.44, cz + dz + 0.03], C.black, "metal");
    // 电视（壁挂，屏幕顶 1.7 m）
    K.block([d0 + 0.1, y + 1.13, z + 0.015], [d1 - 0.1, y + 1.7, z + 0.05], C.tvFrame, "gloss");
    panel(g, tvTex(), 0.86, 0.53, [d0 + 0.55, y + 1.415, z + 0.052], { rough: 0.25 });
    K.block([d0 + 0.75, y + 0.75, z + 0.18], [d0 + 0.95, y + 0.77, z + 0.32], "#e8e4dc", "plain"); // 桌上一个记事本
  }
  // ---------- 衣柜（推拉门） ----------
  if (o.wardrobe) {
    const w0 = x + o.wardrobe.dx, zw = z + o.wardrobe.dz;
    K.block([w0, y, zw], [w0 + 0.6, y + 2.2, zw + 1.6], C.oak, "wood");
    K.block([w0 - 0.006, y + 0.06, zw + 0.8 - 0.004], [w0, y + 2.14, zw + 0.8 + 0.004], C.walnutDark, "plain"); // 两扇门中缝
    for (const dz of [0.74, 0.86]) K.block([w0 - 0.02, y + 0.95, zw + dz - 0.008], [w0, y + 1.35, zw + dz + 0.008], C.handle, "metal"); // 竖拉手
    K.block([w0 - 0.01, y, zw], [w0 + 0.6, y + 0.06, zw + 1.6], C.base, "plain"); // 踢脚
  }
  // ---------- 单人沙发 + 小圆几 + 落地灯 ----------
  if (o.lounge) {
    const sx = x + o.lounge.dx, sz = z + o.lounge.dz;
    K.soft([sx - 0.36, y + 0.1, sz - 0.36], [sx + 0.36, y + 0.42, sz + 0.36], C.sofa, "fabric", 0.04); // 座
    K.soft([sx - 0.36, y + 0.42, sz - 0.36], [sx - 0.2, y + 0.82, sz + 0.36], C.sofa, "fabric", 0.04); // 靠背（朝东坐）
    for (const s of [-1, 1]) K.soft([sx - 0.36, y + 0.42, sz + s * 0.36 - (s > 0 ? 0.14 : 0)], [sx + 0.36, y + 0.6, sz + s * 0.36 + (s < 0 ? 0.14 : 0)], C.sofa, "fabric", 0.03); // 扶手
    K.soft([sx - 0.2, y + 0.42, sz - 0.2], [sx + 0.05, y + 0.6, sz + 0.2], C.cushion, "fabric", 0.03); // 靠枕
    for (const [dx, dz] of [[-0.32, -0.32], [0.29, -0.32], [-0.32, 0.29], [0.29, 0.29]]) K.block([sx + dx, y, sz + dz], [sx + dx + 0.03, y + 0.1, sz + dz + 0.03], C.black, "metal");
    const tx = sx + 0.62, tz = sz - 0.15;
    K.cyl([tx, y + 0.55, tz], 0.24, 0.025, C.walnut, "wood", { seg: 28 });
    K.cyl([tx, y + 0.27, tz], 0.025, 0.54, C.brass, "metal");
    K.cyl([tx, y + 0.01, tz], 0.16, 0.02, C.brass, "metal", { seg: 24 });
    K.cyl([tx + 0.05, y + 0.6, tz], 0.04, 0.07, "#e8e2d6", "gloss"); // 杯子
    const lx = sx - 0.25, lz = sz - 0.6; // 落地灯
    K.cyl([lx, y + 0.015, lz], 0.13, 0.03, C.black, "metal");
    K.cyl([lx, y + 0.8, lz], 0.014, 1.55, C.black, "metal");
    K.cyl([lx, y + 1.62, lz], 0.18, 0.26, C.lamp, "glow", { r2: 0.13, seg: 24 });
  }
  // ---------- 西侧隔墙（和隔壁房间分开）+ 一幅竖画 ----------
  if (o.partition != null && o.floor) {
    const px = x + o.partition, d = o.floor[2];
    K.block([px - 0.06, y, z], [px + 0.06, y + 2.95, z + d], C.wall, "plain");
    K.block([px + 0.06, y, z], [px + 0.075, y + 0.08, z + d], C.base, "plain");
    K.block([px + 0.06, y + 0.9, z + 1.35], [px + 0.09, y + 1.9, z + 2.05], C.walnutDark, "wood");
    panel(g, artTex(1), 0.64, 0.94, [px + 0.092, y + 1.4, z + 1.7], { rotY: Math.PI / 2 });
  }
  K.build(g);
  return g;
}
