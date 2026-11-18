// 方案库 · 水冷机组 · 中投资 · 序号 6「本地风盘温控器更换4G」（原文 10%*20%：F18G 每个原温控器一个）。A 楼，方案号 10。原文第 48-51 行。
// 2026-11-09 01-1 窗口照 plans/a1.js、a2.js 写成「画面为主」（v2）。原文只有 F18G 一样，不加别的产品。
// 作用的原有设备：3F、4F 客房的风机盘管和墙上原来的普通温控器（main.js 的 FCUS；原来那两台 F18G 在方案库里先藏起来，④ 里一台台换上去）。
// 故事：① 两间客房用的是普通温控器（旋钮 + 风速拨杆，不联网）：3F 客人拧到 16 ℃ 高速，4F 今天没人住、风盘也一直开着；工程部看不到也管不了 →
//   ② 墙上已有 86 盒和原来的线（电源 L / N、风机高 / 中 / 低、水阀），F18G 直接换上去、自带 4G，不用布线 → ③ 每个原温控器换一个 F18G →
//   ④ 照施工顺序：拆旧 → 原来的线接到 F18G → 推进 86 盒、通电（3F、4F 各一遍）→ 上云 →
//   ⑤ 平台看到每间房 → 橙线下发：3F 设定 16 → 26 ℃、风速自动；4F 空房远程关风盘 → 风盘少开、少开高速 → ⑥ 填原温控器个数，画面里的房间跟着加减。
// F18G 的接线端子、16～32 ℃、风速自动 / 低 / 中 / 高、86 底壳安装，摘自产品知识库 04（来源是 PRD，标「待核」，量产版以手册为准）；
//   「4G 上云」照 data/products.json（PRD 写的是米家 MESH 模组，4G 版待核）。远程统一改设定、关空房风盘是教学示意。
// 数字（16 → 26 ℃、风盘用电约省 10%）都是教学示意，不是实测。
// 4F 客房的插卡取电开关是原有设备、和这一条无关：虚化；方案库里先停住 main.js 的自动插拔卡（不然 4F 风盘每 5 秒开关一次），⑤ 远程关机时借它把 4F 风盘停下。
// 两种装法（11-11 用户定；01-2 窗口做。plan.ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有 86 盒里换装」：就是上面的做法——拆掉旧温控器，原来的线接到 F18G，F18G 装回墙上原来的 86 盒。这一种的画面、步骤、文字都没动。
//   方式二 new「新装明装盒」：原来的 86 盒盖上盲板，旁边墙面（旧温控器西边 0.3 m）新装一个飞奕明装底盒（侧面贴一张小的飞奕标），原来的线从 86 盒经一小段明装线槽引到明装盒，
//     F18G 装在明装盒上，再通电、上云。步骤键：nSpot ② 墙上的预留位、nb1 / nb2 装空的明装盒、nt1 / nt2 明装线槽引线 + 原 86 盒盖盲板；rm / w / f / cloud 两种装法共用。
//     方式二的 F18G 是本条自己另建的一台（装在明装盒上），不挪 main.js 那台；盲板、线槽、明装盒是辅材，都按 1.6 倍画（和 F18G、旧温控器一个比例），样子是示意。
//   F18G 自带 4G、接原来的 220V，不配开关电源。清单只写 F18G（每个原温控器一个）；明装盒是辅材不进清单，⑥ 的说明里写「方式二每台另配一个明装盒」。3F、4F 两间客房都按装法装。
import { ceilingFcu, block, pipe, mat } from "../kit/equipment.js";
import { mountRooms, ROOM_MAX } from "./a2-rooms.js";
import { Parts } from "../parts.js";
import { dashedBox } from "./a7-parts.js";
import { createInstallerHand } from "./a8-installation-hand.js";
import { setRealismLook } from "../realism-look.js";
import logoUrl from "../../../src/assets/feiyi-logo.svg";
import { cloudFrame } from '../../../data/cloud-scenarios.js';

export const META = { mode: 10, name: "水冷机组 · 本地风盘温控器更换4G", products: ["F18G"] };

export default function planA6(ctx) {
  const { X, THREE, LIB, world, item, anim, FLOORS, CARD, SIG, CLOUDV, VIEW, box, ptBox, union, sprite, drawCloud, link, waves, BLUE, ORANGE } = ctx;
  const M = META.mode;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const TX = -6.5, TZ = -2.99, TY = 1.3; // 原来温控器 / F18G 的位置（main.js：x -6.5、离地 1.3 m、贴后墙）
  const CLOUD_A = [-2.4, FLOORS[3] + 3.6, 1.0]; // 云平台：4F 客房东边上方、楼外半空（不压风盘的水管，牌子不和两间房的状态牌叠在一起）
  const CLOUD_ROW = [-5.0, FLOORS[3] - 0.2, 1.0]; // ⑥：一排房间的东头
  const ROOMS = [2, 3].map((fi, j) => ({ fi, j, y: FLOORS[fi], n: fi + 1 }));
  const rowStage = () => !!LIB.plan?.stages?.[LIB.stage]?.row;
  const has = (k) => LIB.installed.has(k);
  const NEW = () => LIB.way === "new"; // 方式二「新装明装盒」（LIB.way 是当前这条方案的装法：只在本条打开时才有意义，用的地方都先判断是不是本条）
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[window.__lib?.S?.step ?? -1]?.show?.includes(k); // 这一步装的是不是 k

  // ---------- 方式二的辅材：盲板、明装线槽、飞奕明装底盒 ----------
  // 都按 1.6 倍画。F18G 模型（1.6 倍）约 0.137 × 0.138 × 0.075 m，原点在底边正中、厚度的中间：HALF 是它半个身高
  const DX = 0.3, HALF = 0.069, BW = 0.15, BD = 0.05; // 明装盒在原 86 盒西边 0.3 m（盒心到盒心）；明装盒外形 0.15 × 0.15、厚 0.05
  const WZ = -2.996; // 客房后墙的墙面
  const XB = TX - DX, ZN = WZ + BD + 0.006; // 明装盒中心的 x；F18G 装在明装盒上时原点的 z（后半截在盒里）
  // 飞奕标小贴纸：白底 + 标，一张贴图大家共用（标是另外加载的，加载完再画上去）
  let logoMat = null;
  const sticker = () => {
    if (logoMat) return logoMat;
    const cv = document.createElement("canvas");
    (cv.width = 256), (cv.height = 136);
    const c = cv.getContext("2d");
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const draw = (img) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, 256, 136);
      c.strokeStyle = "#c9cdd0";
      c.lineWidth = 4;
      c.strokeRect(2, 2, 252, 132);
      if (img) c.drawImage(img, 14, 7, 228, 122);
      tex.needsUpdate = true;
    };
    draw(null);
    const img = new Image();
    img.onload = () => draw(img);
    img.onerror = () => console.warn("方案库序号 6：飞奕标没加载出来，明装盒侧面先留一张白贴纸");
    img.src = logoUrl;
    return (logoMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  };
  // surfaceKit(父组, [原 86 盒中心 x, y, 墙面 z])：返回三个组，各自能单独动——blank 盲板（盖在原 86 盒上）、trunk 明装线槽（从盲板西沿到明装盒，原点在东头，scale.x 从 0 长到 1）、box 明装底盒（正面敞开，东侧面贴飞奕标）
  function surfaceKit(parent, [cx, cy, wz]) {
    const WHITE = "#f1f1ee", LID = "#f8f8f5";
    const blank = new THREE.Group(), trunk = new THREE.Group(), boxG = new THREE.Group();
    blank.position.set(cx, cy, wz);
    trunk.position.set(cx - 0.07, cy, wz);
    boxG.position.set(cx - DX, cy, wz);
    parent.add(blank, trunk, boxG);
    {
      const P = new Parts();
      P.block([-0.07, -0.07, 0], [0.07, 0.07, 0.01], WHITE, "gloss");
      P.block([-0.062, -0.062, 0.01], [0.062, 0.062, 0.012], LID, "gloss");
      for (const sx of [-0.045, 0.045]) P.cyl([sx, 0, 0.0125], 0.005, 0.001, "#c9cdd0", { axis: "z", seg: 12, kind: "metal" }); // 两颗固定螺丝
      P.build(blank);
    }
    {
      const P = new Parts(), len = DX - BW / 2 - 0.07;
      P.block([-len, -0.016, 0], [0, 0.016, 0.012], WHITE, "gloss");
      P.block([-len, -0.012, 0.012], [0, 0.012, 0.015], LID, "gloss"); // 线槽盖
      P.build(trunk);
    }
    {
      const P = new Parts(), h = BW / 2, t = 0.007;
      P.block([-h, -h, 0], [h, h, t], WHITE, "gloss"); // 底板（贴墙）
      P.block([-h, -h, t], [-h + t, h, BD], WHITE, "gloss");
      P.block([h - t, -h, t], [h, h, BD], WHITE, "gloss");
      P.block([-h + t, -h, t], [h - t, -h + t, BD], WHITE, "gloss");
      P.block([-h + t, h - t, t], [h - t, h, BD], WHITE, "gloss");
      for (const sx of [-0.05, 0.05]) P.cyl([sx, 0, BD / 2], 0.007, BD - t, "#e3e3df", { axis: "z", seg: 10 }); // 两根螺丝柱（F18G 拧在上面）
      for (const screwX of [-0.05, 0.05]) {
        P.cyl([screwX, 0, BD - 0.002], 0.004, 0.003, "#929a9c", { axis: "z", seg: 16, kind: "metal" });
        P.box([screwX, 0, BD], [0.005, 0.001, 0.0008], "#37464b");
      }
      P.box([0, -0.045, 0.012], [0.055, 0.014, 0.012], "#4f7773");
      for (const terminalX of [-0.018, -0.006, 0.006, 0.018]) P.cyl([terminalX, -0.045, 0.019], 0.0025, 0.002, "#a0a8aa", { axis: "z", seg: 12, kind: "metal" });
      P.build(boxG);
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.0192), sticker()); // 东侧面（朝旧 86 盒那一面）上半截，线槽从中间进盒
      logo.rotation.y = Math.PI / 2;
      logo.position.set(h + 0.0006, 0.045, BD / 2 + 0.003);
      boxG.add(logo);
    }
    return { blank, trunk, box: boxG };
  }

  // ---------- 原来的 F18G：方案库里归本条管，④ 装到那一步才出现 ----------
  const F18 = (X.pieces["F18G"] ?? []).filter((g) => g && Math.abs(g.position.x - TX) < 0.02 && Math.abs(g.position.z - TZ) < 0.02).sort((a, b) => (a.userData.home ?? a.position.y) - (b.userData.home ?? b.position.y));
  if (F18.length !== 2) console.warn("方案库序号 6：没找到 3F、4F 客房那两台 F18G，这一条的 F18G 先不画", F18.length);

  // 屏幕：盖在 F18G 正面（照 main.js 4F 那台的量法：液晶区约占宽 88%、高 62%，中心离顶 35%），本条自己画设定温度、风速、关机
  function screenOf(g) {
    const model = g.children.find((c) => !c.isCSS2DObject && !c.isMesh);
    const cv = document.createElement("canvas");
    cv.width = 360, cv.height = 252;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    scr.visible = false;
    g.add(scr);
    let fitted = false, shown = null;
    const inv = new THREE.Matrix4();
    const fit = () => {
      if (fitted || !model) return fitted;
      g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(model);
      if (b.isEmpty()) return false;
      b.applyMatrix4(inv.copy(g.matrixWorld).invert()); // 换到 F18G 自己的坐标（不管现在是不是正在落下、缩放）
      const W = b.max.x - b.min.x, H = b.max.y - b.min.y;
      scr.scale.set(W * 0.88, H * 0.62, 1);
      scr.position.set((b.min.x + b.max.x) / 2, b.max.y - H * 0.353, b.max.z + 0.0018); // 比 main.js 那块屏再靠前一点，盖住它
      return (fitted = true);
    };
    const draw = (st) => {
      const key = st ? `${st.set}|${st.fan}|${st.room}` : "off";
      if (key === shown) return;
      shown = key;
      const c = cv.getContext("2d");
      c.fillStyle = st ? "#d9f1ff" : "#3a3f43";
      c.fillRect(0, 0, 360, 252);
      if (st) {
        c.fillStyle = "#16242e";
        c.textBaseline = "alphabetic";
        c.font = "26px sans-serif";
        c.fillText("空调", 16, 38);
        c.fillText(`室内温度 ${st.room}℃`, 186, 38);
        c.fillText("设定", 16, 120);
        c.font = "bold 120px sans-serif";
        c.fillText(String(st.set), 92, 172);
        c.font = "bold 48px sans-serif";
        c.fillText("℃", 244, 172);
        c.font = "26px sans-serif";
        c.fillText(`❄ 制冷    风速 ${st.fan}`, 16, 232);
      }
      tex.needsUpdate = true;
    };
    return { scr, fit, draw };
  }

  // ---------- 原来的普通温控器（旋钮调温度 + 风速拨杆，不联网） ----------
  function oldFace(set, fan) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const c = cv.getContext("2d");
    c.fillStyle = "#f3efe6";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#c9c2b2";
    c.lineWidth = 6;
    c.strokeRect(8, 8, 240, 240);
    const cx = 128, cy = 112, r = 66, a0 = (-225 * Math.PI) / 180, a1 = (45 * Math.PI) / 180;
    const ang = (t) => a0 + ((t - 10) / 20) * (a1 - a0);
    c.strokeStyle = "#8b8574";
    c.lineWidth = 3;
    for (let t = 10; t <= 30; t += 2) {
      const a = ang(t), k = t % 10 ? 0.88 : 0.8;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k);
      c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      c.stroke();
    }
    c.fillStyle = "#5b5648";
    c.font = "bold 20px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const t of [10, 20, 30]) c.fillText(String(t), cx + Math.cos(ang(t)) * r * 0.62, cy + Math.sin(ang(t)) * r * 0.62);
    // 旋钮 + 指针
    c.fillStyle = "#e2dccd";
    c.beginPath();
    c.arc(cx, cy, 30, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#a59f8e";
    c.stroke();
    c.strokeStyle = "#c2410c";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(ang(set)) * 44, cy + Math.sin(ang(set)) * 44);
    c.stroke();
    // 风速拨杆：关 低 中 高
    const labels = ["关", "低", "中", "高"], xs = [56, 104, 152, 200];
    c.fillStyle = "#d8d2c3";
    c.fillRect(44, 206, 168, 12);
    labels.forEach((t, i) => {
      c.fillStyle = "#5b5648";
      c.font = "18px sans-serif";
      c.fillText(t, xs[i], 236);
    });
    c.fillStyle = "#4b4638";
    c.fillRect(xs[labels.indexOf(fan)] - 10, 198, 20, 28);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const PLATE = mat("#efe9dc", { rough: 0.55 }), BOXM = mat("#2a2d31", { rough: 0.8 });
  const WIRES = [["#8b4a1c", -0.022, 0.012], ["#2a5bd7", 0, 0.012], ["#d73a2a", 0.022, 0.012], ["#e0b21a", -0.022, -0.012], ["#2f9e44", 0, -0.012], ["#e9e9e9", 0.022, -0.012]]; // L、N、高、中、低、水阀
  const OLD_SET = [{ set: 16, fan: "高" }, { set: 24, fan: "中" }];
  const FX_SET = [{ set: 26, fan: "自动", room: 22 }, null]; // ⑤ 之后：3F 26 ℃ 自动；4F 远程关掉
  const PRE_SET = [{ set: 16, fan: "高", room: 22 }, { set: 24, fan: "中", room: 25 }]; // 刚换上时先沿用原来的设定

  const R = ROOMS.map(({ fi, j, y, n }) => {
    const r = { j, y, n, uRm: 0, uF: 0, uNb: 0, uNt: 0 };
    // 原来的普通温控器：拆的那一步往前拔出来、往下落，然后收起
    const old = new THREE.Group();
    old.position.set(TX, y + TY, TZ);
    old.userData.lib = [M]; // 方案库聚焦时不虚化
    world.add(old);
    block(old, [-0.07, -0.07, -0.01], [0.07, 0.07, 0.006], PLATE);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: oldFace(OLD_SET[j].set, OLD_SET[j].fan), toneMapped: false }));
    face.position.z = 0.0065;
    old.add(face);
    r.old = old;
    r.oldMaterials = [];
    old.traverse(object => {
      if (!object.isMesh) return;
      object.material = object.material.clone();
      r.oldMaterials.push(object.material);
    });
    anim(`rm${j + 1}`, [M], (u) => (r.uRm = u), 1.0);
    // 墙上的 86 盒和原来的线：拆下温控器后露出来；接线那一步线伸到 F18G 背面
    //   盒子和露在外面的线头分成两个组：方式一接线以后两样一起收起（和原来一样）；方式二盒子留着（后面盖上盲板），线头在引进线槽以后收起
    const grp = () => {
      const g = new THREE.Group();
      g.userData.lib = [M];
      world.add(g);
      return g;
    };
    const bx = grp(), tails = grp();
    block(bx, [TX - 0.042, y + TY - 0.042, -2.999], [TX + 0.042, y + TY + 0.042, -2.994], BOXM);
    for (const [col, dx, dy] of WIRES) pipe(tails, [[TX + dx, y + TY + dy, -2.994], [TX + dx, y + TY + dy, -2.955], [TX + dx, y + TY + dy - 0.035, -2.955]], 0.0028, col); // 露在外面、往下垂
    r.box = bx;
    r.tails = tails;
    const wires = new THREE.Group();
    wires.userData.lib = [M];
    world.add(wires);
    for (const [col, dx, dy] of WIRES) pipe(wires, [[TX + dx, y + TY + dy, -2.994], [TX + dx, y + TY + dy, -2.87]], 0.0028, col); // 接到 F18G 背面的端子
    r.wires = wires;
    // F18G：接线那一步出现在 86 盒前面 14 厘米，装上那一步推回墙上
    r.g = F18[j];
    anim(`f${j + 1}`, [M], (u) => (r.uF = u), 0.9);
    if (r.g) {
      r.g.userData.equipmentName = 'F18G 温控器';
      Object.assign(r.g.userData, { lib: [M], when: () => has(`w${j + 1}`) && !NEW() && !rowStage(), lift: 0.12 }); // 方式二不用这一台（另有一台装在明装盒上）
      r.scr = screenOf(r.g);
      r.tip = new V3(TX, y + TY + 0.115, TZ + 0.03); // 上云起点：F18G 机身正上方（波纹不盖屏幕）
    }
    // ---------- 方式二：盲板、明装线槽、明装底盒，和装在明装盒上的那台 F18G ----------
    const k = j + 1;
    r.kit = surfaceKit(world, [TX, y + TY, WZ]);
    for (const g of Object.values(r.kit)) (g.userData.lib = [M]), (g.visible = false);
    anim(`nb${k}`, [M], (u) => (r.uNb = u), 0.9); // 明装盒从墙外 14 厘米推到墙上
    // 线槽、盲板：3F 自己占一步；4F 和「装空的明装盒」是同一步，先等盒子装好（0.9 秒）再走线槽
    r.ntDur = j ? 2.3 : 1.4;
    r.ntDelay = j ? 0.9 : 0;
    anim(`nt${k}`, [M], (u) => (r.uNt = u), r.ntDur);
    // 86 盒 → 线槽东头：盲板下面那一小段线（盖上盲板以后看不见）
    r.bridge = grp();
    for (const [col, , dy] of WIRES) pipe(r.bridge, [[TX - 0.03, y + TY + dy * 0.8, WZ + 0.005], [TX - 0.074, y + TY + dy * 0.8, WZ + 0.005]], 0.0028, col);
    // 明装盒里露出来的线头（线槽引过来以后、接 F18G 以前）；接线那一步线伸到 F18G 背面
    r.tailsN = grp();
    for (const [col, dx, dy] of WIRES) pipe(r.tailsN, [[XB + dx, y + TY + dy, WZ + 0.012], [XB + dx, y + TY + dy, WZ + BD + 0.016], [XB + dx, y + TY + dy - 0.035, WZ + BD + 0.016]], 0.0028, col);
    r.wiresN = grp();
    for (const [col, dx, dy] of WIRES) pipe(r.wiresN, [[XB + dx, y + TY + dy, WZ + 0.012], [XB + dx, y + TY + dy, ZN + 0.12]], 0.0028, col);
    // F18G（方式二专用的一台，中心对着原 86 盒的高度）：接线那一步出现在明装盒前面 14 厘米，装上那一步推到明装盒上
    r.gN = X.piece("F18G");
    r.gN.userData.equipmentName = 'F18G 温控器';
    Object.assign(r.gN.userData, { lib: [M], libOnly: true, when: () => has(`w${k}`) && NEW() && !rowStage(), lift: 0.12 });
    r.gN.position.set(XB, y + TY - HALF, ZN);
    r.gN.add(X.product("F18G", 1.6));
    r.scrN = screenOf(r.gN);
    r.tipN = new V3(XB, y + TY - HALF + 0.115, ZN + 0.03);
    // ② 墙上的预留位：一圈和明装盒一样大的绿色虚线框
    item("nSpot", [M], dashedBox(world, [XB - BW / 2, y + TY - BW / 2, WZ], [XB + BW / 2, y + TY + BW / 2, WZ + BD], { t: 0.005, pitch: 0.03 }));
    // 牌子
    const at = (dx, dy) => [TX + dx, y + TY + dy, -2.9];
    item("feel", [M], X.tag(world, j ? `4F 今天没人住 · 风盘还 <b>${OLD_SET[1].set} ℃ · ${OLD_SET[1].fan}速</b> 开着` : `客人把普通温控器拧到 <b>${OLD_SET[0].set} ℃ · ${OLD_SET[0].fan}速</b>`, at(0, 0.17), "tag tag-main tag-lib tag-warn"));
    const NOTE = "tag tag-main tag-lib tag-note", TGM = "tag tag-main tag-lib";
    // ② 已有什么：方式一「F18G 直接换上去」；方式二 86 盒不动、旁边留着装明装盒的位置
    if (!j) item(() => has("has86") && !NEW(), [M], X.tag(world, `<b>已有：旧温控器后面的 86 盒 + 原来的线</b><br>电源 L / N · 风机高 / 中 / 低 · 水阀<br>F18G 直接换上去，不用另外布线`, at(-0.36, 0.0), NOTE));
    if (!j) item(() => has("has86") && NEW(), [M], X.tag(world, `<b>已有：旧温控器后面的 86 盒 + 原来的线</b><br>电源 L / N · 风机高 / 中 / 低 · 水阀<br>86 盒不动，线引到旁边新装的明装盒`, at(0.02, -0.18), NOTE));
    if (!j) item(() => has("nSpot"), [M], X.tag(world, `<b>预留</b> · 飞奕明装盒装这里（旧温控器旁边的墙面）`, at(-DX, 0.14), NOTE));
    // ④ 拆下旧温控器以后：86 盒里原来的线（方式一到接线为止；方式二到装明装盒为止）
    item(() => has(`rm${k}`) && !has(NEW() ? `nb${k}` : `w${k}`) && r.uRm > 0.9, [M], X.tag(world, `86 盒里原来的线：电源 L / N · 风机高 / 中 / 低 · 水阀`, at(0, -0.14), TGM));
    item(() => has(`w${k}`) && !has(`f${k}`) && !NEW(), [M], X.tag(world, `原来的线接到 F18G 对应的端子`, at(0, -0.14), TGM));
    item(() => has(`w${k}`) && !has(`f${k}`) && NEW(), [M], X.tag(world, `原来的线接到 F18G 对应的端子`, at(-DX, -0.14), TGM));
    // ④ 方式二：装空的明装盒、线槽引线 + 盖盲板
    item(() => NEW() && stepIs(`nb${k}`), [M], X.tag(world, `<b>飞奕明装盒</b> · 先装空盒（辅材）· 侧面贴飞奕标`, at(-DX, 0.14), NOTE));
    item(() => NEW() && stepIs(`nt${k}`), [M], X.tag(world, `原 86 盒<b>盖盲板</b> · 线经<b>明装线槽</b>引到明装盒`, at(-0.03, -0.13), NOTE));
    item(() => has("f18rule") && !NEW(), [M], X.tag(world, `<b>F18G × 1</b> · 每个原温控器一个`, at(0, 0.17), "tag tag-main tag-lib tag-rule"));
    item(() => has("f18rule") && NEW(), [M], X.tag(world, `<b>F18G × 1</b> · 每个原温控器一个`, at(-DX, 0.11), "tag tag-main tag-lib tag-rule"));
    const recOn = () => has("f18rec") && !(LIB.stage === 3 && (LIB.tourI ?? 0) > 0); // ③ 拉远看两间房时收起，免得和配套牌叠在一起
    if (!j) item(() => recOn() && !NEW(), [M], X.tag(world, `<b>F18G 4G 温控器</b><br>控风盘高 / 中 / 低速和水阀<br>装在原来的 86 盒里 · 自带 4G 上云`, at(-0.36, 0.0), "tag tag-main tag-lib tag-note tag-rec"));
    if (!j) item(() => recOn() && NEW(), [M], X.tag(world, `<b>F18G 4G 温控器</b><br>控风盘高 / 中 / 低速和水阀<br>装在新加的飞奕明装盒上 · 自带 4G 上云`, at(-DX, -0.19), "tag tag-main tag-lib tag-note tag-rec"),
      X.tag(world, `原 86 盒<b>盖盲板</b> · 线经<b>明装线槽</b>引到明装盒`, at(0.03, 0.13), NOTE));
    // ⑤ 每间房的状态牌（文字随时间变）：跟着 F18G 走，两种装法各一块
    r.st = [X.tag(world, "", at(0, 0.17), TGM), X.tag(world, "", at(-DX, 0.11), TGM)];
    item(() => LIB.fx && !NEW(), [M], r.st[0]);
    item(() => LIB.fx && NEW(), [M], r.st[1]);
    // 上云：F18G 正面 → 云平台（⑥ 那一块由一排房间自己画）；两种装法各一套，从各自那台 F18G 出发
    const mkSig = (tip) => ({
      wv: waves(SIG, tip.toArray(), { size: 0.11 }),
      up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.008, far: 0.12 }), // near 小：近看温控器时光点不比温控器还大
      dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.5, dots: 3, speed: 0.6, opacity: 0.95, near: 0.01, far: 0.13 }),
    });
    const sigs = [r.tip ? mkSig(r.tip) : null, mkSig(r.tipN)];
    r.sig = (dt, on, fx, t, neu) => {
      const upOn = on && has("cloud") && !rowStage() && (!fx || t < 1.3); // ⑤ 指令下发以后镜头凑近温控器，上云线收起
      const dnOn = on && fx && LIB.stage !== 5 && t > 1.3 && t < 2.8;
      sigs.forEach((S, i) => {
        if (!S) return;
        const mine = i === (neu ? 1 : 0);
        S.wv(dt, upOn && mine && LIB.stage !== 5 ? 1 : 0, X.camera);
        S.up(dt, upOn && mine && LIB.stage !== 5 ? 1 : 0, X.camera);
        S.dn(dt, dnOn && mine ? 1 : 0, X.camera);
      });
    };
    return r;
  });
  item("nosee", [M], X.tag(world, `<b>？</b> 普通温控器不联网：工程部看不到、也管不了每间房`, [-8.8, FLOORS[3] - 0.35, -1.4], "tag tag-main tag-lib tag-warn"));
  // 云平台图标（共用的云只在第 1～4 条出现，本条自己画一个），位置跟着 CLOUDV（plan.cloudAt / stages[n].cloudAt）
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  const tour0 = () => !(LIB.fx && (LIB.tourI ?? 0) > 0); // ⑤ 巡看走到近景以后，云和它的牌子收起（不挤在温控器旁边、不被面板压住）
  item(() => LIB.installed.has("cloud") && tour0() && LIB.stage !== 5, [M], cloud);
  // 两块牌子都在云的上方（放下面会压到 4F 客房的状态牌）
  // ⑤ 巡看到 4F：风盘旁边一块「风盘已停」
  item(() => LIB.fx && cloudFrame(47, LIB.fxT, plan.fx.dur).action >= .5 && LIB.tourI === 2, [M], X.tag(world, `风盘已停 · 空房不再白开`, [-5.55, FLOORS[3] + 2.3, -2.4], "tag tag-main tag-lib tag-cmd"));

  // ⑥ 一排房间：每间一台风盘 + 一台 F18G（墙上 86 盒），头上一块「房间 n · F18G × 1」
  //   每间房两套，按装法只显示一套：方式一 F18G 在原 86 盒的位置；方式二 原 86 盒盖盲板 + 明装线槽 + 明装盒，F18G 在明装盒上
  const rowVar = [];
  const rooms = mountRooms(ctx, {
    modes: [M],
    count: () => LIB.qty?.stats ?? 2,
    fit: (g, sx, bx) => {
      ceilingFcu(g, [bx + 2.6, 0.03, -2.65]);
      const o = new THREE.Group(), nw = new THREE.Group();
      g.add(o, nw);
      const d = X.product("F18G", 1.6);
      d.position.set(sx, TY, -2.975);
      o.add(d);
      const wz = -2.976; // 这一排房间的墙面
      surfaceKit(nw, [sx, TY + HALF, wz]);
      const d2 = X.product("F18G", 1.6);
      d2.position.set(sx - DX, TY, wz + BD + 0.006);
      nw.add(d2);
      nw.visible = false;
      rowVar.push([o, nw]);
      return { label: "F18G × 1", tip: [sx, TY + 0.08, -2.9] };
    },
    more: (n) => `另有 <b>${n}</b> 个原温控器（画面只画 ${ROOM_MAX} 间房，清单照填的数）`,
  });

  // ---------- 镜头 ----------
  const S_DIR = [0.22, 0.2, 1]; // 从南边、略偏东、略高看（前墙落下）
  const roomsBox = () => box3([-11.4, FLOORS[2] + 0.3, -3.0], [-4.9, FLOORS[3] + 2.95, -0.9]); // 两间客房：床、温控器、风盘
  // 近看温控器：只框温控器上下各十几厘米（上面的牌子、下面的线牌都在框里），左边留出说明牌的位置时 left 放宽
  const near = (fi, left = 0.22) => ({ box: box3([TX - left, FLOORS[fi] + TY - 0.17, -3.0], [TX + 0.22, FLOORS[fi] + TY + 0.21, -2.85]), dir: [0.12, 0.1, 1] });
  VIEW.b6rooms = () => ({ box: roomsBox(), dir: S_DIR });
  VIEW.b6th3 = () => near(2);
  VIEW.b6th4 = () => near(3);
  VIEW.b6has = () => near(2, 0.5); // ② 3F 温控器 + 左边的说明牌
  VIEW.b6rec3 = () => near(2, 0.5); // ③ 3F F18G + 左边的说明牌、头上的配套牌
  VIEW.b6up = () => ({ box: union(roomsBox(), ptBox(CLOUD_A, 0.7)), dir: S_DIR });
  // ④ 接线：斜着看，86 盒里的线一直接到拉在墙外的 F18G 背面（正对着看会被 F18G 挡住）
  const wireView = (fi) => ({ box: box3([TX - 0.12, FLOORS[fi] + TY - 0.12, -3.0], [TX + 0.12, FLOORS[fi] + TY + 0.2, -2.8]), dir: [0.85, 0.18, 0.62] });
  VIEW.b6wire3 = () => wireView(2);
  VIEW.b6wire4 = () => wireView(3);
  // ⑤ 4F：温控器 + 头顶的风盘一起看（风盘停了，送风没了）
  VIEW.b6fx4 = () => ({ box: box3([-6.75, FLOORS[3] + 1.1, -3.0], [-4.95, FLOORS[3] + 2.95, -2.3]), dir: [0.15, 0.1, 1] });
  // 方式二：明装盒在旧温控器西边 0.3 m，近景往西放宽；装明装盒、走线槽、接线那几步从东边斜着看（明装盒东侧面的飞奕标看得见）
  const nearN = (fi, { l = 0.2, r = 0.22, up = 0.2, dn = 0.2 } = {}) => ({ box: box3([XB - l, FLOORS[fi] + TY - dn, -3.0], [TX + r, FLOORS[fi] + TY + up, -2.85]), dir: [0.12, 0.1, 1] });
  const sideN = (fi, front = 0.08) => ({ box: box3([XB - 0.11, FLOORS[fi] + TY - 0.14, -3.0], [TX + 0.09, FLOORS[fi] + TY + 0.19, WZ + front]), dir: [0.85, 0.18, 0.62] });
  VIEW.b6nSpot = () => nearN(2, { l: 0.3, r: 0.32, up: 0.22, dn: 0.27 }); // ② 旧温控器 + 旁边的预留位 + 两块牌
  VIEW.b6nRec3 = () => nearN(2, { l: 0.3, r: 0.32, up: 0.22, dn: 0.28 }); // ③ 盲板、线槽、明装盒上的 F18G + 说明牌
  VIEW.b6nTh3 = () => nearN(2);
  VIEW.b6nTh4 = () => nearN(3);
  VIEW.b6nBox3 = () => sideN(2);
  VIEW.b6nBox4 = () => sideN(3);
  VIEW.b6nWire3 = () => sideN(2, 0.24);
  VIEW.b6nWire4 = () => sideN(3, 0.24);
  VIEW.b6nFx4 = () => ({ box: box3([XB - 0.25, FLOORS[3] + 1.1, -3.0], [-4.95, FLOORS[3] + 2.95, -2.3]), dir: [0.15, 0.1, 1] }); // ⑤ 4F：明装盒上的 F18G + 头顶的风盘
  // ⑥ 按填的个数取景（画出来的房间：1、2 间在 3F / 4F 原来那两间，3、4 间往西一列，5、6 间再往西一列）；改个数时 calc 的 cam 会重新取景
  VIEW.b6row = () => {
    const n = Math.max(1, Math.min(ROOM_MAX, LIB.qty?.stats ?? 2)), west = n > 4 ? -19.4 : n > 2 ? -15.3 : -11.2;
    return { box: union(box3([west - 0.3, FLOORS[2], -3.0], [-7.25, FLOORS[3] + 2.9, 0.5]), ptBox(CLOUD_ROW, 0.6)), dir: [0.2, 0.24, 1] };
  };

  const ALL = ["rm1", "w1", "f1", "rm2", "w2", "f2"];
  const ALLN = ["rm1", "nb1", "nt1", "w1", "f1", "rm2", "nb2", "nt2", "w2", "f2"];
  const cloudStep = { text: "上云：两台 F18G 自带 4G，连到飞奕云平台", show: ["cloud", "f18rule"], cam: "b6up", doors: [] }; // f18rule：拉远时标出两台 F18G 在哪
  const tour5 = (th3, fx4) => [{ label: "平台 → 客房", cam: "b6up", hold: 3.4 }, { label: "3F 改成 26 ℃", cam: th3, hold: 2.2 }, { label: "4F 风盘关掉", cam: fx4 }];
  plan = {
    v2: true,
    mode: M,
    line: 47,
    cloudAnchors: () => ({ sensor: NEW() ? R[1].gN : R[1].g, gateway: NEW() ? R[1].gN : R[1].g, controller: NEW() ? R[1].gN : R[1].g, equipment: [-5.55, FLOORS[3] + 2.3, -2.4] }),
    item: "风盘",
    cloudAt: CLOUD_A,
    roles: { F18G: "换掉原来的普通温控器：控风盘高 / 中 / 低速和水阀，自带 4G 上云，平台远程看、远程改。方式一装回原来的 86 盒，方式二装在旁边新加的飞奕明装盒上" },
    stages: {
      1: { say: "客房用的是普通温控器，不联网：客人拧到 16 ℃ 高速、空房风盘也开着，工程部看不到也管不了。", keys: ["feel", "nosee"], doors: [], cam: "b6rooms", quiet: true,
        tour: [{ label: "两间客房", cam: "b6rooms", hold: 3.4 }, { label: "3F 普通温控器", cam: "b6th3" }] },
      2: { keys: ["has86"], doors: [], cam: "b6has", quiet: true },
      3: { keys: [], doors: [], cam: "b6rec3", quiet: true },
      4: { say: "首间客房演示拆旧、接线、固定新温控器，其余房间同步完成换装，最后通电上云。", cloudScale: 1.8 },
      5: { say: "平台看到每间房 → 远程改设定、关空房风盘 → 风盘少开、少开高速。", keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "b6up", fx: true, quiet: true, cloudScale: 1.8 }, // hide：④ 上云那一步的配套牌 ⑤ 里不要（近看会盖住 4F 的 F18G，11-09 回归）
      6: { keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "b6row", row: true, roomRow: true, quiet: true, cloudAt: CLOUD_ROW, cloudScale: 2.2 },
    },
    ways: [
      {
        key: "old",
        name: "原有 86 盒里换装",
        stages: {
          2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）：F18G 直接换上去、自带 4G，不用布线。" },
          3: { say: "每个原温控器换一个 F18G，装在原来的位置。", keys: [...ALL, "f18rule", "f18rec"], tour: [{ label: "3F · F18G", cam: "b6rec3", hold: 3.6 }, { label: "两间客房", cam: "b6rooms" }] },
          5: { tour: tour5("b6th3", "b6fx4") },
          6: { say: "填原温控器个数，画面里的房间跟着加减，清单跟着变。" },
        },
        steps: [
          { text: "已断电验电。松开首间客房的固定螺钉，将旧温控器拆出并淡出，露出原 86 盒和线头。", show: ["rm1"], cam: "b6th3", doors: [], duration: 2.4 },
          { text: "原来的线接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（不用另外布线）", show: ["w1"], cam: "b6wire3", doors: [] },
          { text: "将首台 F18G 对准 86 盒压入、紧固；其余房间统一完成换装，通电确认显示和风机水阀响应。", show: ["f1", "rm2", "w2", "f2"], cam: "b6th3", doors: [], duration: 2.6 },
          cloudStep,
        ],
      },
      {
        key: "new",
        name: "新装明装盒",
        stages: {
          2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）；旁边墙面留着装飞奕明装盒的位置：原 86 盒不动，线引到明装盒。", keys: ["has86", "nSpot"], cam: "b6nSpot" },
          3: { say: "每个原温控器换一个 F18G，装在旁边新加的飞奕明装盒上；原来的 86 盒盖盲板，线经一小段明装线槽引过去。明装盒是辅材，每台另配一个。", keys: [...ALLN, "f18rule", "f18rec"], cam: "b6nRec3", tour: [{ label: "3F · F18G 装在明装盒上", cam: "b6nRec3", hold: 3.8 }, { label: "两间客房", cam: "b6rooms" }] },
          5: { tour: tour5("b6nTh3", "b6nFx4") },
          6: { say: "填原温控器个数，画面里的房间跟着加减，清单跟着变；方式二每台另配一个明装盒（辅材，不进清单）。" },
        },
        steps: [
          { text: "已断电验电。松开固定螺钉，将首台旧温控器拆出并淡出，保留 86 盒与原有线缆。", show: ["rm1"], cam: "b6nTh3", doors: [], duration: 2.4 },
          { text: "旁边墙面的预留位先装一个空的飞奕明装底盒（辅材，侧面贴飞奕标）", show: ["nb1"], cam: "b6nBox3", doors: [] },
          { text: "装一小段明装线槽，把原来的线从 86 盒引到明装盒；原来的 86 盒盖上盲板", show: ["nt1"], cam: "b6nBox3", doors: [] },
          { text: "原来的线接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（接原来的 220V，不另配电源）", show: ["w1"], cam: "b6nWire3", doors: [] },
          { text: "将首台 F18G 压入明装底盒、紧固，其余房间同步完成底盒和温控器换装；通电检验。", show: ["f1", "rm2", "nb2", "nt2", "w2", "f2"], cam: "b6nTh3", doors: [], duration: 2.6 },
          cloudStep,
        ],
      },
    ],
    fx: { text: "F18G 自带 4G 上传房间状态 → 云端下发占用排程与设定 → 温控器控制本房风盘 → 运行状态回传", dur: 5.8 },
    calc: [{ key: "stats", label: "原温控器个数", def: 2, min: 1, max: 40, cam: "b6row" }],
    // 清单只有 F18G：明装盒（方式二每台另配一个）、盲板、线槽是辅材，不进清单；F18G 接原来的 220V，不配开关电源
    bom: (v, way) => [["F18G", v.stats, way === "new" ? "每个原温控器一个（装在新加的明装盒上）" : "每个原温控器一个（装回原来的 86 盒）"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  let held = false, f18TagHidden = false;
  const installer = createInstallerHand();
  installer.group.name = "a6-installation-hand";
  installer.group.userData.lib = [M];
  installer.group.userData.campusSkip = true;
  installer.group.scale.setScalar(0.24);
  world.add(installer.group);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let actionToken = null, actionTime = 0, lastActionTime = performance.now();
  function tick(dt, mode) {
    setRealismLook(X, LIB.open && [10, 12].includes(LIB.plan?.mode));
    const on = LIB.open && mode === M, neu = on && NEW();
    const now = performance.now();
    const actionDelta = document.hidden ? 0 : Math.max(0, (now - lastActionTime) / 1000);
    lastActionTime = now;
    if (actionToken !== LIB.anim) { actionToken = LIB.anim; actionTime = 0; }
    else actionTime = on && LIB.stage === 4 ? LIB.installElapsed ?? actionTime + (LIB.installPaused ? 0 : actionDelta) : actionTime + actionDelta;
    const activeStep = on && LIB.stage === 4 ? plan.steps[window.__lib?.S.step ?? 0] : null;
    const duration = activeStep?.duration ?? 3;
    const progress = reduced.matches ? 1 : clamp01(actionTime / duration);
    installer.group.visible = !!activeStep && !activeStep.show.includes("cloud") && progress < 1 && !reduced.matches;
    if (installer.group.visible) {
      const mounting = activeStep.show.includes("f1"), removing = activeStep.show.includes("rm1");
      installer.pose(0.82, !removing, removing ? "grasp" : mounting ? "pinch" : "tool");
      installer.setOpacity(clamp01(progress * 9) * clamp01((1 - progress) * 6));
      const offset = removing ? clamp01(progress / 0.65) * 0.16 : mounting ? (1 - progress) * 0.14 : 0.12;
      installer.placeAt(new V3(neu && !removing ? XB : TX, R[0].y + TY + 0.02, (neu && !removing ? ZN : TZ) + offset + 0.04));
    }
    const st = LIB.plan?.stages?.[LIB.stage];
    const fx = on && LIB.fx, t = LIB.fxT;
    const cloudState = fx ? cloudFrame(47, t, plan.fx.dur) : null;
    const after = fx && cloudState.action >= .5;
    // main.js 的自动插拔卡：本条里先停住（插着），⑤ 远程关机后借它把 4F 风盘停下；离开本条恢复
    if (on) (CARD.timer = 0), (CARD.in = !after), (held = true);
    else if (held) (CARD.in = true), (CARD.timer = 0), (held = false);
    // 4F 那台 F18G 自带的读数牌（「F18G 开 · 26 ℃」）和本条讲的不一样：本条里收起
    const t4 = R[1].g?.userData.tag;
    if (t4 && on !== f18TagHidden) (t4.userData.hidden = on), (f18TagHidden = on);
    for (const r of R) {
      const k = r.j + 1, rm = has(`rm${k}`), w = has(`w${k}`), f = has(`f${k}`), nt = has(`nt${k}`);
      const live = on && !rowStage();
      const amount = key => !has(key) ? 0 : !activeStep?.show.includes(key) ? 1 : r.j ? (progress >= 0.88 ? 1 : 0) : progress;
      r.uRm = amount(`rm${k}`);
      r.uF = amount(`f${k}`);
      r.uNb = amount(`nb${k}`);
      r.uNt = amount(`nt${k}`);
      const opacity = 1 - clamp01((r.uRm - 0.55) / 0.45);
      for (const material of r.oldMaterials) {
        const transparent = opacity < 1;
        if (material.transparent !== transparent) material.needsUpdate = true;
        material.transparent = transparent;
        material.depthWrite = !transparent;
        material.opacity = opacity;
      }
      r.old.visible = live && r.uRm < 0.999;
      r.old.position.set(TX, r.y + TY - r.uRm * 0.06, TZ + r.uRm * 0.16);
      // 86 盒和露在外面的线头：方式一接线以后一起收起；方式二盒子留着（后面盖盲板），线头引进线槽以后收起
      r.box.visible = live && rm && r.uRm > 0.5 && (neu || !w);
      r.tails.visible = live && rm && r.uRm > 0.5 && !(neu ? nt : w);
      r.wires.visible = live && !neu && w && !f;
      // 方式二：明装盒推到墙上；线槽从盲板那头长到明装盒，然后盲板盖到原 86 盒上；线头从明装盒里露出来
      const kNt = clamp01((r.uNt * r.ntDur - r.ntDelay) / (r.ntDur - r.ntDelay));
      const { blank, trunk, box: nbox } = r.kit;
      nbox.visible = live && neu && r.uNb > 0.001;
      nbox.position.z = WZ + (1 - r.uNb) * 0.14;
      trunk.visible = r.bridge.visible = live && neu && kNt > 0.001;
      trunk.scale.x = Math.max(0.001, Math.min(1, kNt / 0.55));
      blank.visible = live && neu && kNt > 0.5;
      blank.position.z = WZ + (1 - clamp01((kNt - 0.55) / 0.45)) * 0.12;
      r.tailsN.visible = live && neu && kNt > 0.6 && !w;
      r.wiresN.visible = live && neu && w && !f;
      const powered = on && f && r.uF > 0.999;
      const face = powered ? (after ? FX_SET[r.j] : PRE_SET[r.j]) : null;
      if (r.g) {
        if (on) { r.g.scale.setScalar(1); r.g.position.y = r.y + TY; }
        r.g.position.z = TZ + (on ? (1 - r.uF) * 0.14 : 0);
        r.scr.scr.visible = on && r.scr.fit();
        r.scr.draw(face);
      }
      r.gN.position.z = ZN + (1 - r.uF) * 0.14;
      if (on) r.gN.scale.setScalar(1);
      r.scrN.scr.visible = on && r.scrN.fit();
      r.scrN.draw(face);
      r.sig(dt, on, fx, t, neu);
      // ⑤ 状态牌
      if (fx) {
        const html = r.j ? (after ? "4F 空房 · 风盘 <b>已远程关掉</b>" : "4F 空房 · 风盘 <b>24 ℃ · 中速开着</b>") : after ? "3F 客房 · 设定 <b>26 ℃ · 风速自动</b>" : "3F 客房 · 设定 <b>16 ℃ · 高速</b>";
        for (const tg of r.st) {
          if (tg.element.innerHTML !== html) tg.element.innerHTML = html;
          tg.element.classList.toggle("tag-cmd", after);
        }
      }
    }
    for (const [o, nw] of rowVar) (o.visible = !neu), (nw.visible = neu); // ⑥ 一排房间：按装法只显示一套
    cloud.position.copy(CLOUDV);
    const s = st?.cloudScale ?? 1;
    cloud.scale.set(0.7 * s, 0.42 * s, 1);
    rooms.tick(dt, mode);
  }
  // 保留区域：两间客房（床、风盘、温控器）；4F 插卡取电开关那一条（x -6.42～-6.28）和这一条无关，虚化
  // z 从 -3.25 起：客房后墙也留着，温控器不再像悬在半空（11-09 走查）
  const region = ROOMS.flatMap(({ y }) => [box(-12.6, y, -3.25, -6.42, y + 3.0, 0.8), box(-6.28, y, -3.25, -4.6, y + 3.0, 0.8)]);
  return { plan, tick, region };
}
