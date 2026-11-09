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
import { ceilingFcu, block, pipe, mat } from "../kit/equipment.js";
import { mountRooms, ROOM_MAX } from "./a2-rooms.js";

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
    const r = { j, y, n, uRm: 0, uF: 0 };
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
    anim(`rm${j + 1}`, [M], (u) => (r.uRm = u), 1.0);
    // 墙上的 86 盒和原来的线：拆下温控器后露出来；接线那一步线伸到 F18G 背面
    const bx = new THREE.Group();
    bx.userData.lib = [M];
    world.add(bx);
    block(bx, [TX - 0.042, y + TY - 0.042, -2.999], [TX + 0.042, y + TY + 0.042, -2.994], BOXM);
    for (const [col, dx, dy] of WIRES) pipe(bx, [[TX + dx, y + TY + dy, -2.994], [TX + dx, y + TY + dy, -2.955], [TX + dx, y + TY + dy - 0.035, -2.955]], 0.0028, col); // 露在外面、往下垂
    r.box = bx;
    const wires = new THREE.Group();
    wires.userData.lib = [M];
    world.add(wires);
    for (const [col, dx, dy] of WIRES) pipe(wires, [[TX + dx, y + TY + dy, -2.994], [TX + dx, y + TY + dy, -2.87]], 0.0028, col); // 接到 F18G 背面的端子
    r.wires = wires;
    // F18G：接线那一步出现在 86 盒前面 14 厘米，装上那一步推回墙上
    r.g = F18[j];
    if (r.g) {
      Object.assign(r.g.userData, { lib: [M], when: () => LIB.installed.has(`w${j + 1}`) && !rowStage(), lift: 0.12 });
      r.scr = screenOf(r.g);
      anim(`f${j + 1}`, [M], (u) => (r.uF = u), 0.9);
      r.tip = new V3(TX, y + TY + 0.115, TZ + 0.03); // 上云起点：F18G 机身正上方（波纹不盖屏幕）
    }
    // 牌子
    const at = (dx, dy) => [TX + dx, y + TY + dy, -2.9];
    item("feel", [M], X.tag(world, j ? `4F 今天没人住 · 风盘还 <b>${OLD_SET[1].set} ℃ · ${OLD_SET[1].fan}速</b> 开着` : `客人把普通温控器拧到 <b>${OLD_SET[0].set} ℃ · ${OLD_SET[0].fan}速</b>`, at(0, 0.17), "tag tag-main tag-lib tag-warn"));
    if (!j) item("has86", [M], X.tag(world, `<b>已有：旧温控器后面的 86 盒 + 原来的线</b><br>电源 L / N · 风机高 / 中 / 低 · 水阀<br>F18G 直接换上去，不用另外布线`, at(-0.36, 0.0), "tag tag-main tag-lib tag-note"));
    item(() => LIB.installed.has(`rm${j + 1}`) && !LIB.installed.has(`w${j + 1}`) && r.uRm > 0.9, [M], X.tag(world, `86 盒里原来的线：电源 L / N · 风机高 / 中 / 低 · 水阀`, at(0, -0.14), "tag tag-main tag-lib"));
    item(() => LIB.installed.has(`w${j + 1}`) && !LIB.installed.has(`f${j + 1}`), [M], X.tag(world, `原来的线接到 F18G 对应的端子`, at(0, -0.14), "tag tag-main tag-lib"));
    item("f18rule", [M], X.tag(world, `<b>F18G × 1</b> · 每个原温控器一个`, at(0, 0.17), "tag tag-main tag-lib tag-rule"));
    if (!j) item(() => LIB.installed.has("f18rec") && !(LIB.stage === 3 && (LIB.tourI ?? 0) > 0), [M], X.tag( // ③ 拉远看两间房时收起，免得和配套牌叠在一起
world, `<b>F18G 4G 温控器</b><br>控风盘高 / 中 / 低速和水阀<br>装在原来的 86 盒里 · 自带 4G 上云`, at(-0.36, 0.0), "tag tag-main tag-lib tag-note tag-rec"));
    // ⑤ 每间房的状态牌（文字随时间变）
    const st = X.tag(world, "", at(0, 0.17), "tag tag-main tag-lib");
    item(() => LIB.fx, [M], st);
    r.st = st;
    // 上云：F18G 正面 → 云平台（⑥ 那一块由一排房间自己画）
    if (r.tip) {
      const wv = waves(SIG, r.tip.toArray(), { size: 0.11 });
      const up = link(SIG, r.tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.008, far: 0.12 }); // near 小：近看温控器时光点不比温控器还大
      const dn = link(SIG, CLOUDV, r.tip, { color: ORANGE, lift: 0.5, dots: 3, speed: 0.6, opacity: 0.95, near: 0.01, far: 0.13 });
      r.sig = (dt, on, fx, t) => {
        const upOn = on && LIB.installed.has("cloud") && !rowStage() && (!fx || t < 1.3); // ⑤ 指令下发以后镜头凑近温控器，上云线收起
        wv(dt, upOn ? 1 : 0, X.camera);
        up(dt, upOn ? 1 : 0, X.camera);
        dn(dt, on && fx && t > 1.3 && t < 2.8 ? 1 : 0, X.camera);
      };
    }
    return r;
  });
  item("nosee", [M], X.tag(world, `<b>？</b> 普通温控器不联网：工程部看不到、也管不了每间房`, [-8.8, FLOORS[3] - 0.35, -1.4], "tag tag-main tag-lib tag-warn"));
  // 云平台图标（共用的云只在第 1～4 条出现，本条自己画一个），位置跟着 CLOUDV（plan.cloudAt / stages[n].cloudAt）
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  const tour0 = () => !(LIB.fx && (LIB.tourI ?? 0) > 0); // ⑤ 巡看走到近景以后，云和它的牌子收起（不挤在温控器旁边、不被面板压住）
  item(() => LIB.installed.has("cloud") && tour0(), [M], cloud);
  // 两块牌子都在云的上方（放下面会压到 4F 客房的状态牌）
  item(() => LIB.fx && LIB.fxT > 0.5 && tour0(), [M], X.tag(SIG, `平台上看到每间房：开没开、设了多少度`, [CLOUD_A[0], CLOUD_A[1] + 1.2, CLOUD_A[2]], "tag tag-main tag-lib"));
  item(() => LIB.fx && LIB.fxT > 1.3 && tour0(), [M], X.tag(SIG, `远程下发：3F 设定改 <b>26 ℃ · 风速自动</b>；4F 空房 <b>关风盘</b>`, [CLOUD_A[0], CLOUD_A[1] + 0.68, CLOUD_A[2]], "tag tag-main tag-lib tag-cmd"));
  // ⑤ 巡看到 4F：风盘旁边一块「风盘已停」
  item(() => LIB.fx && LIB.fxT > 2.8 && LIB.tourI === 2, [M], X.tag(world, `风盘已停 · 空房不再白开`, [-5.55, FLOORS[3] + 2.3, -2.4], "tag tag-main tag-lib tag-cmd"));

  // ⑥ 一排房间：每间一台风盘 + 一台 F18G（墙上 86 盒），头上一块「房间 n · F18G × 1」
  const rooms = mountRooms(ctx, {
    modes: [M],
    count: () => LIB.qty?.stats ?? 2,
    fit: (g, sx, bx) => {
      ceilingFcu(g, [bx + 2.6, 0.03, -2.65]);
      const d = X.product("F18G", 1.6);
      d.position.set(sx, TY, -2.975);
      g.add(d);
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
  // ⑥ 按填的个数取景（画出来的房间：1、2 间在 3F / 4F 原来那两间，3、4 间往西一列，5、6 间再往西一列）；改个数时 calc 的 cam 会重新取景
  VIEW.b6row = () => {
    const n = Math.max(1, Math.min(ROOM_MAX, LIB.qty?.stats ?? 2)), west = n > 4 ? -19.4 : n > 2 ? -15.3 : -11.2;
    return { box: union(box3([west - 0.3, FLOORS[2], -3.0], [-7.25, FLOORS[3] + 2.9, 0.5]), ptBox(CLOUD_ROW, 0.6)), dir: [0.2, 0.24, 1] };
  };

  const ALL = ["rm1", "w1", "f1", "rm2", "w2", "f2"];
  const plan = {
    v2: true,
    mode: M,
    item: "风盘",
    cloudAt: CLOUD_A,
    roles: { F18G: "换掉原来的普通温控器：控风盘高 / 中 / 低速和水阀，自带 4G 上云，平台远程看、远程改" },
    stages: {
      1: { say: "客房用的是普通温控器，不联网：客人拧到 16 ℃ 高速、空房风盘也开着，工程部看不到也管不了。", keys: ["feel", "nosee"], doors: [], cam: "b6rooms", quiet: true,
        tour: [{ label: "两间客房", cam: "b6rooms", hold: 3.4 }, { label: "3F 普通温控器", cam: "b6th3" }] },
      2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）：F18G 直接换上去、自带 4G，不用布线。", keys: ["has86"], doors: [], cam: "b6has", quiet: true },
      3: { say: "每个原温控器换一个 F18G，装在原来的位置。", keys: [...ALL, "f18rule", "f18rec"], doors: [], cam: "b6rec3", quiet: true,
        tour: [{ label: "3F · F18G", cam: "b6rec3", hold: 3.6 }, { label: "两间客房", cam: "b6rooms" }] },
      4: { say: "跟着中上方「下一步」一步步换：先 3F、再 4F，最后上云。", cloudScale: 1.8 },
      5: { say: "平台看到每间房 → 远程改设定、关空房风盘 → 风盘少开、少开高速。", keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "b6up", fx: true, quiet: true, cloudScale: 1.8, // hide：④ 上云那一步的配套牌 ⑤ 里不要（近看会盖住 4F 的 F18G，11-09 回归）
        tour: [{ label: "平台 → 客房", cam: "b6up", hold: 3.4 }, { label: "3F 改成 26 ℃", cam: "b6th3", hold: 2.2 }, { label: "4F 风盘关掉", cam: "b6fx4" }] },
      6: { say: "填原温控器个数，画面里的房间跟着加减，清单跟着变。", keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "b6row", row: true, roomRow: true, quiet: true, cloudAt: CLOUD_ROW, cloudScale: 2.2 },
    },
    steps: [
      { text: "3F 客房：先关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["rm1"], cam: "b6th3", doors: [] },
      { text: "原来的线接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（不用另外布线）", show: ["w1"], cam: "b6wire3", doors: [] },
      { text: "F18G 推进原来的 86 盒、拧好螺丝，通电，屏幕亮（先沿用原来的设定）", show: ["f1"], cam: "b6th3", doors: [] },
      { text: "4F 客房同样：关电，拆下原来的温控器", show: ["rm2"], cam: "b6th4", doors: [] },
      { text: "原来的线接到 F18G", show: ["w2"], cam: "b6wire4", doors: [] },
      { text: "F18G 装进 86 盒、通电（每个原温控器换一个）", show: ["f2"], cam: "b6th4", doors: [] },
      { text: "上云：两台 F18G 自带 4G，连到飞奕云平台", show: ["cloud", "f18rule"], cam: "b6up", doors: [] }, // f18rule：拉远时标出两台 F18G 在哪
    ],
    fx: { text: "平台看到 3F 设了 16 ℃ 高速、4F 空房风盘还开着 → 远程把 3F 改成 26 ℃ · 风速自动，4F 关掉风盘", dur: 3.6 },
    calc: [{ key: "stats", label: "原温控器个数", def: 2, min: 1, max: 40, cam: "b6row" }],
    bom: (v) => [["F18G", v.stats, "每个原温控器一个"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  let held = false, f18TagHidden = false;
  function tick(dt, mode) {
    const on = LIB.open && mode === M;
    const st = LIB.plan?.stages?.[LIB.stage];
    const fx = on && LIB.fx, t = LIB.fxT;
    const after = fx && t > 2.8; // ⑤ 指令到了
    // main.js 的自动插拔卡：本条里先停住（插着），⑤ 远程关机后借它把 4F 风盘停下；离开本条恢复
    if (on) (CARD.timer = 0), (CARD.in = !after), (held = true);
    else if (held) (CARD.in = true), (CARD.timer = 0), (held = false);
    // 4F 那台 F18G 自带的读数牌（「F18G 开 · 26 ℃」）和本条讲的不一样：本条里收起
    const t4 = R[1].g?.userData.tag;
    if (t4 && on !== f18TagHidden) (t4.userData.hidden = on), (f18TagHidden = on);
    for (const r of R) {
      const k = r.j + 1, rm = LIB.installed.has(`rm${k}`), w = LIB.installed.has(`w${k}`), f = LIB.installed.has(`f${k}`);
      const live = on && !rowStage();
      r.old.visible = live && r.uRm < 0.999;
      r.old.position.set(TX, r.y + TY - r.uRm * 0.06, TZ + r.uRm * 0.16);
      r.box.visible = live && rm && !w && r.uRm > 0.5;
      r.wires.visible = live && w && !f;
      if (r.g) {
        r.g.position.z = TZ + (on ? (1 - r.uF) * 0.14 : 0);
        r.scr.scr.visible = on && r.scr.fit();
        const powered = on && f && r.uF > 0.999;
        r.scr.draw(powered ? (after ? FX_SET[r.j] : PRE_SET[r.j]) : null);
        r.sig?.(dt, on, fx, t);
      }
      // ⑤ 状态牌
      if (fx) {
        const html = r.j ? (after ? "4F 空房 · 风盘 <b>已远程关掉</b>" : "4F 空房 · 风盘 <b>24 ℃ · 中速开着</b>") : after ? "3F 客房 · 设定 <b>26 ℃ · 风速自动</b>" : "3F 客房 · 设定 <b>16 ℃ · 高速</b>";
        if (r.st.element.innerHTML !== html) r.st.element.innerHTML = html;
        r.st.element.classList.toggle("tag-cmd", after);
      }
    }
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
