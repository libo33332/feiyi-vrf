// 方案库 · 换温控器（F18G）这一套，第 3 条（原文 98）和第 6 条（原文 118）共用（2026-11-12 01-1 窗口照 01 的 plans/a6.js 改：01 是 3F、4F 两间，这里是 1F、2F 两间）。
// 现场：1F～3F 各一间客房，后墙离地 1.42 m 一个 86 盒，装着原来的普通温控器（lib-ac.js 的 OLDT：旋钮 + 风速拨杆，不联网），盒里有原来的线（电源 L / N、风机高 / 中 / 低、水阀）。
// 两种装法（11-12 大脑：98 照 01 第 6 条做两种）：
//   方式一 old「原有 86 盒里换装」：拆旧温控器 → 原来的线接到 F18G → F18G 推进原来的 86 盒、通电。
//   方式二 new「新装明装盒」：拆旧温控器 → 旁边墙面（西边 0.3 m）装空的飞奕明装底盒（侧面贴飞奕标）→ 明装线槽把原来的线引过去、原 86 盒盖盲板 → 接线 → F18G 装到明装盒上。
//   明装盒、盲板、线槽是辅材，不进清单；F18G 接原来的 220V，不配开关电源。
// 步骤键（k = 1～3 对应 1F～3F；和 W01P 的 w1 等错开，第 6 条两样都有）：sr{k} 拆旧温控器、sw{k} 接线、sf{k} F18G 装好、sb{k} 装空明装盒、st{k} 线槽 + 盲板；
//   has86 ② 已有 86 盒牌、nSpot86 ② 明装盒预留位、feel ① 牌、f18rule / f18rec ③ 配套牌 / 说明牌。
// mountStats(ctx, { M, floors, way, cloud })：floors 这一条换哪几间（默认 [0, 1]）；way() 当前装法（"old" / "new"）；返回 { R, tick(dt, mode, { after, upOn, dnOn, face }), views, … }。
//   tick 的 dnOn：给了就按它画「云 → F18G」下发（第 3 条 ③ 分步演示自己排时间、自己画，传 false）；不给照原来 ③ 第 1.3～2.8 秒。
//   face(r, 原来要画的屏幕)：给了就按它返回的画 F18G 屏幕（第 3 条 ③ 第 5 步：设定闪两下 26、风速 高 → 自动）。
// 2026-11-18 晚（bbx-03b，照 01 小投资四条 11-18 定型）：牌子先写在哪（ctx.loc）；④ 接线那一步 6 根线用 ctx.wire 画、登记成步骤键 sw{k}，照 01 一根根长出来；
//   拆旧、装 F18G、装明装盒这几样等镜头飞到（LEAD 秒）再动，不然镜头还在路上就装完了。
//   ⑤ 配套数量（这一块写 row: true 或 statRow: true）：前 n 间（LIB.qty.stats）画成换好的样子，其余还是旧温控器；多于 3 间写「另有」（方案自己写）。
import { THREE } from "../kit/exhibit-kit.js";
import { block, cyl, pipe, mat } from "../kit/equipment.js";
import logoUrl from "../../../src/assets/feiyi-logo.svg";

const DX = 0.3, HALF = 0.069, BW = 0.15, BD = 0.05; // 明装盒在原 86 盒西边 0.3 m（盒心到盒心）；明装盒外形 0.15 × 0.15、厚 0.05；F18G（1.6 倍）半个身高
const WIRES = [["#8b4a1c", -0.022, 0.012], ["#2a5bd7", 0, 0.012], ["#d73a2a", 0.022, 0.012], ["#e0b21a", -0.022, -0.012], ["#2f9e44", 0, -0.012], ["#e9e9e9", 0.022, -0.012]]; // L、N、高、中、低、水阀
const clamp01 = (x) => Math.max(0, Math.min(1, x));
// ④ 拆旧、装 F18G、装明装盒、走线槽：进这一步先等 LEAD 秒（镜头飞过去约 1 秒）再动。anim 的总时长 = 动作 + LEAD，late 把前 LEAD 秒压成 0
const LEAD = 0.9;
const late = (u, dur) => clamp01((u * (dur + LEAD) - LEAD) / dur);

// stTour(巡看第几站, 第几间)：③ 里每间房的状态牌在哪几站出（默认：第 0 站两间都出，第 1 站 1F、第 2 站 2F——镜头凑近哪间出哪间，免得压在节能横条下；第 6 条只在第 0 站出）
// feelTour(巡看第几站)：① 里「客人拧到 16 ℃」这几块在哪几站出（默认都出）
// noseeAt：① 那块「普通温控器不联网」放哪（世界坐标；不给就在最上面那间客房顶上）
export function mountStats(ctx, { M, floors = [0, 1], way = () => "old", rowKey = "stats", stTour = (ti, j) => ti === 0 || ti === j + 1, feelTour = () => true, noseeAt = null }) {
  const { X, THREE: T3 = THREE, LIB, world, item, anim, FLOORS, OLDT, TX, TY, WZ, SIG, CLOUDV, link, waves, BLUE, ORANGE, TG } = ctx;
  const V3 = T3.Vector3;
  const has = (k) => LIB.installed.has(k);
  const line = ctx.wire ?? ((parent, pts, r, col) => pipe(parent, pts, r, col)); // 柜里那种细导线（哑光、圆弧拐角），没有就用 pipe
  const L = ctx.loc ?? ((a, b) => `${a}｜${b}`), RM = ctx.ROOM ?? ((n) => `${n}F 客房`), WALL = (k) => `${RM(k)} · 床头墙上`; // 牌子先写在哪（plans/loc-tag.js）
  const NEW = () => way() === "new";
  const rowStage = () => !!LIB.plan?.stages?.[LIB.stage]?.statRow;
  const nRow = () => Math.round(LIB.qty?.[rowKey] ?? floors.length);
  const TZ = WZ + 0.01, XB = TX - DX, ZN = WZ + BD + 0.006;
  // 飞奕标小贴纸（明装盒侧面）
  let logoMat = null;
  const sticker = () => {
    if (logoMat) return logoMat;
    const cv = document.createElement("canvas");
    (cv.width = 256), (cv.height = 136);
    const c = cv.getContext("2d");
    const tex = new T3.CanvasTexture(cv);
    tex.colorSpace = T3.SRGBColorSpace;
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
    img.onerror = () => console.warn("方案库：飞奕标没加载出来，明装盒侧面先留一张白贴纸");
    img.src = logoUrl;
    return (logoMat = new T3.MeshBasicMaterial({ map: tex, toneMapped: false }));
  };
  const WHITE = mat("#f1f1ee", { rough: 0.35 }), LID = mat("#f8f8f5", { rough: 0.3 }), SCREW = mat("#c9cdd0", { rough: 0.3, metal: 0.6 });
  function surfaceKit(parent, [cx, cy, wz]) {
    const blank = new T3.Group(), trunk = new T3.Group(), boxG = new T3.Group();
    blank.position.set(cx, cy, wz);
    trunk.position.set(cx - 0.07, cy, wz);
    boxG.position.set(cx - DX, cy, wz);
    parent.add(blank, trunk, boxG);
    block(blank, [-0.07, -0.07, 0], [0.07, 0.07, 0.01], WHITE);
    block(blank, [-0.062, -0.062, 0.01], [0.062, 0.062, 0.012], LID);
    for (const sx of [-0.045, 0.045]) cyl(blank, 0.005, 0.001, [sx, 0, 0.0125], SCREW, { axis: "z", segments: 12 });
    const len = DX - BW / 2 - 0.07;
    block(trunk, [-len, -0.016, 0], [0, 0.016, 0.012], WHITE);
    block(trunk, [-len, -0.012, 0.012], [0, 0.012, 0.015], LID);
    const h = BW / 2, t = 0.007;
    block(boxG, [-h, -h, 0], [h, h, t], WHITE);
    block(boxG, [-h, -h, t], [-h + t, h, BD], WHITE);
    block(boxG, [h - t, -h, t], [h, h, BD], WHITE);
    block(boxG, [-h + t, -h, t], [h - t, -h + t, BD], WHITE);
    block(boxG, [-h + t, h - t, t], [h - t, h, BD], WHITE);
    for (const sx of [-0.05, 0.05]) cyl(boxG, 0.007, BD - t, [sx, 0, BD / 2], mat("#e3e3df"), { axis: "z", segments: 10 });
    const logo = new T3.Mesh(new T3.PlaneGeometry(0.036, 0.0192), sticker());
    logo.rotation.y = Math.PI / 2;
    logo.position.set(h + 0.0006, 0.045, BD / 2 + 0.003);
    boxG.add(logo);
    return { blank, trunk, box: boxG };
  }
  // F18G 屏幕：盖在 F18G 正面（按模型整体外形量：液晶区约占宽 88%、高 62%，中心离顶 35%；不按模型里的零件找）
  function screenOf(g) {
    const cv = document.createElement("canvas");
    (cv.width = 360), (cv.height = 252);
    const tex = new T3.CanvasTexture(cv);
    tex.colorSpace = T3.SRGBColorSpace;
    const scr = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: tex, toneMapped: false }));
    scr.visible = false;
    g.add(scr);
    let fitted = false, shown = null;
    const inv = new T3.Matrix4();
    const fit = () => {
      const model = g.children.find((c) => !c.isCSS2DObject && !c.isMesh);
      if (fitted || !model) return fitted;
      g.updateMatrixWorld(true);
      const b = new T3.Box3().setFromObject(model);
      if (b.isEmpty()) return false;
      b.applyMatrix4(inv.copy(g.matrixWorld).invert());
      const W = b.max.x - b.min.x, H = b.max.y - b.min.y;
      scr.scale.set(W * 0.88, H * 0.62, 1);
      scr.position.set((b.min.x + b.max.x) / 2, b.max.y - H * 0.353, b.max.z + 0.0018);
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
  const BOXM = mat("#2a2d31", { rough: 0.8 });
  const PRE_SET = [{ set: 16, fan: "高", room: 22 }, { set: 24, fan: "中", room: 25 }, { set: 25, fan: "中", room: 25 }]; // 刚换上时先沿用原来的设定
  const FX_SET = [{ set: 26, fan: "自动", room: 22 }, null, { set: 25, fan: "中", room: 25 }]; // ③ 之后：1F 26 ℃ 自动；2F 空房远程关掉
  const grp = () => {
    const g = new T3.Group();
    world.add(g);
    return g;
  };
  // 每间房一套（3 间都建：⑤ 配套数量里第 3 间也会换上）
  const R = FLOORS.map((y, j) => {
    const k = j + 1, use = floors.includes(j);
    const r = { j, k, y, use, uRm: 0, uF: 0, uNb: 0, uNt: 0 };
    anim(`sr${k}`, [M], (u) => (r.uRm = late(u, 1.0)), 1.0 + LEAD);
    anim(`sf${k}`, [M], (u) => (r.uF = late(u, 0.9)), 0.9 + LEAD);
    anim(`sb${k}`, [M], (u) => (r.uNb = late(u, 0.9)), 0.9 + LEAD);
    // 线槽 + 盲板：自己占一步时 1.4 秒；和「装空明装盒」同一步时先等盒子装好（0.9 秒）再走线槽（照 01 第 6 条 4F）
    r.ntDur = 2.3;
    r.ntDelay = 0.9;
    anim(`st${k}`, [M], (u) => (r.uNt = late(u, r.ntDur)), r.ntDur + LEAD);
    // 86 盒 + 露在外面往下垂的线头；接到 F18G 背面的线
    r.box = grp(), r.tails = grp(), r.wires = grp();
    block(r.box, [TX - 0.042, y + TY - 0.042, WZ], [TX + 0.042, y + TY + 0.042, WZ + 0.005], BOXM);
    for (const [col, dx, dy] of WIRES) pipe(r.tails, [[TX + dx, y + TY + dy, WZ + 0.005], [TX + dx, y + TY + dy, WZ + 0.044], [TX + dx, y + TY + dy - 0.035, WZ + 0.044]], 0.0028, col);
    // 接到 F18G 背面的 6 根线：ctx.wire 画（④ 接线那一步照 01 一根根长出来，lib-ac.js 的 growWire 认 item 登记的步骤键）
    item(`sw${k}`, [M], ...WIRES.map(([col, dx, dy]) => line(r.wires, [[TX + dx, y + TY + dy, WZ + 0.005], [TX + dx, y + TY + dy, WZ + 0.13]], 0.0028, col)));
    // F18G（方式一：装在原 86 盒的位置）
    r.g = X.piece("F18G");
    Object.assign(r.g.userData, { lib: [M], libOnly: true, when: () => (rowStage() ? j < nRow() : has(`sw${k}`)) && !NEW(), lift: 0.12 });
    r.g.position.set(TX, y + TY - HALF, TZ);
    r.g.add(X.product("F18G", 1.6));
    r.scr = screenOf(r.g);
    r.tip = new V3(TX, y + TY + 0.115, TZ + 0.03);
    // 方式二：盲板、明装线槽、明装底盒，和装在明装盒上的那台 F18G
    r.kit = surfaceKit(world, [TX, y + TY, WZ]);
    for (const g of Object.values(r.kit)) g.visible = false;
    r.bridge = grp();
    for (const [col, , dy] of WIRES) pipe(r.bridge, [[TX - 0.03, y + TY + dy * 0.8, WZ + 0.005], [TX - 0.074, y + TY + dy * 0.8, WZ + 0.005]], 0.0028, col);
    r.tailsN = grp(), r.wiresN = grp();
    for (const [col, dx, dy] of WIRES) pipe(r.tailsN, [[XB + dx, y + TY + dy, WZ + 0.012], [XB + dx, y + TY + dy, WZ + BD + 0.016], [XB + dx, y + TY + dy - 0.035, WZ + BD + 0.016]], 0.0028, col);
    item(`sw${k}`, [M], ...WIRES.map(([col, dx, dy]) => line(r.wiresN, [[XB + dx, y + TY + dy, WZ + 0.012], [XB + dx, y + TY + dy, ZN + 0.12]], 0.0028, col)));
    r.gN = X.piece("F18G");
    Object.assign(r.gN.userData, { lib: [M], libOnly: true, when: () => (rowStage() ? j < nRow() : has(`sw${k}`)) && NEW(), lift: 0.12 });
    r.gN.position.set(XB, y + TY - HALF, ZN);
    r.gN.add(X.product("F18G", 1.6));
    r.scrN = screenOf(r.gN);
    r.tipN = new V3(XB, y + TY + 0.115, ZN + 0.03);
    for (const g of [r.box, r.tails, r.wires, r.bridge, r.tailsN, r.wiresN]) g.visible = false;
    // ② 预留位：和明装盒一样大的绿色虚线框
    if (use) {
      const g = new T3.Group(), MF = new T3.MeshBasicMaterial({ color: "#35c46a", transparent: true, opacity: 0.9, depthWrite: false });
      g.position.set(XB, y + TY, WZ + 0.004);
      for (let i = 0; i < 6; i++) {
        const u = (i + 0.5) / 6;
        for (const [x, yy, w, h] of [[-BW / 2 + u * BW, BW / 2, 0.012, 0.005], [-BW / 2 + u * BW, -BW / 2, 0.012, 0.005], [-BW / 2, -BW / 2 + u * BW, 0.005, 0.012], [BW / 2, -BW / 2 + u * BW, 0.005, 0.012]]) {
          const m = new T3.Mesh(new T3.PlaneGeometry(w, h), MF);
          m.position.set(x, yy, 0);
          g.add(m);
        }
      }
      world.add(g);
      item("nSpot86", [M], g);
    }
    // 牌子（只给这一条换的那几间）
    const at = (dx, dy) => [TX + dx, y + TY + dy, WZ + 0.1];
    const NOTE = `${TG} tag-note`;
    if (use) {
      item(() => has("feel") && feelTour(LIB.tourI ?? 0), [M], X.tag(world, L(RM(k), j ? "今天没人住 · 风盘还 <b>24 ℃ · 中速</b> 开着" : "客人把普通温控器拧到 <b>16 ℃ · 高速</b>"), at(0, 0.18), `${TG} tag-warn`));
      item(() => has(`sr${k}`) && !has(NEW() ? `sb${k}` : `sw${k}`) && r.uRm > 0.9, [M], X.tag(world, L(`${WALL(k)} 86 盒`, "原来的线：电源 L / N · 风机高 / 中 / 低 · 水阀"), at(0, -0.14), TG));
      item(() => has(`sw${k}`) && !has(`sf${k}`), [M], X.tag(world, L(WALL(k), "原来的线接到 F18G 对应的端子"), at(NEW() ? -DX : 0, -0.14), TG));
      item(() => NEW() && LIB.stage === 4 && has(`sb${k}`) && !has(`st${k}`), [M], X.tag(world, L(`${WALL(k)}（86 盒左边）`, "<b>飞奕明装盒</b>：先装空盒（辅材）· 侧面贴飞奕标"), at(-DX, 0.15), NOTE));
      item(() => NEW() && LIB.stage === 4 && has(`st${k}`) && !has(`sw${k}`), [M], X.tag(world, L(`${WALL(k)} 86 盒`, "原 86 盒<b>盖盲板</b> · 线经<b>明装线槽</b>引到明装盒"), at(-0.03, -0.13), NOTE));
      item(() => has("f18rule") && !NEW(), [M], X.tag(world, L(RM(k), "<b>F18G × 1</b> · 每个原温控器一个"), at(0, 0.17), `${TG} tag-rule`));
      item(() => has("f18rule") && NEW(), [M], X.tag(world, L(RM(k), "<b>F18G × 1</b> · 每个原温控器一个"), at(-DX, 0.13), `${TG} tag-rule`));
    }
    if (j === floors[0]) {
      item(() => has("has86") && !NEW() && ctx.onCam(/has|th\d|nSpot/), [M], X.tag(world, L(`${WALL(k)} · 旧温控器后面`, "<b>已有</b> 86 盒 + 原来的线（电源、风机三速、水阀）：F18G 直接换上去"), at(0.42, -0.02), NOTE));
      item(() => has("has86") && NEW() && ctx.onCam(/has|th\d|nSpot/), [M], X.tag(world, L(`${WALL(k)} · 旧温控器后面`, "<b>已有</b> 86 盒 + 原来的线（电源、风机三速、水阀）：线引到旁边明装盒"), at(0.42, -0.02), NOTE));
      item(() => has("nSpot86") && ctx.onCam(/nSpot|nBox/), [M], X.tag(world, L(`${WALL(k)}（86 盒左边）`, "<b>预留</b>：飞奕明装盒装这里"), at(-DX, 0.15), NOTE));
      const recOn = () => has("f18rec") && !(LIB.stage === 3 && (LIB.tourI ?? 0) > 0);
      item(() => recOn() && !NEW(), [M], X.tag(world, L(`${WALL(k)} · 原来的 86 盒里`, "<b>F18G 4G 温控器</b>：控风盘三速和水阀 · 自带 4G 上云"), at(0.45, -0.02), `${NOTE} tag-rec`));
      item(() => recOn() && NEW(), [M], X.tag(world, L(`${WALL(k)} · 新加的飞奕明装盒上`, "<b>F18G 4G 温控器</b>：控风盘三速和水阀 · 自带 4G 上云（原 86 盒盖盲板）"), at(0.45, -0.02), `${NOTE} tag-rec`));
    }
    // ⑤ 配套数量：换好的那几间头上一块「nF · F18G × 1」
    const rowTag = X.tag(world, L(RM(k), "<b>F18G × 1</b>"), [TX, y + 2.3, WZ + 0.3], `${TG} tag-rule`);
    item(() => rowStage() && j < nRow(), [M], rowTag);
    // ③ 状态牌（文字随时间变）：两种装法各一块
    r.st = [X.tag(world, "", at(0, 0.17), TG), X.tag(world, "", at(-DX, 0.13), TG)];
    item(() => use && LIB.fx && !NEW() && stTour(LIB.tourI ?? 0, j), [M], r.st[0]);
    item(() => use && LIB.fx && NEW() && stTour(LIB.tourI ?? 0, j), [M], r.st[1]);
    // 上云：F18G 正面上方 → 云平台；下发：云平台 → F18G
    const mkSig = (tip) => ({ wv: waves(SIG, tip.toArray(), { size: 0.11 }), up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.008, far: 0.12 }), dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.5, dots: 3, speed: 0.6, opacity: 0.95, near: 0.01, far: 0.13 }) });
    r.sigs = [mkSig(r.tip), mkSig(r.tipN)];
    return r;
  });
  const NOTE = `${TG} tag-note`;
  // noseeAt 给了就放那里（第 6 条放到 1F 牌子下面）；① 有巡看时只在第一站（全景）出，拉近看温控器那站不出
  item(() => has("nosee") && (LIB.stage !== 1 || (LIB.tourI ?? 0) === 0), [M], X.tag(world, L(`${floors.map((f) => `${f + 1}F`).join("、")} 客房`, "<b>？</b> 普通温控器不联网：工程部看不到、也管不了每间房"), noseeAt ?? [TX + 0.4, FLOORS[floors[floors.length - 1]] + 2.45, WZ + 0.6], `${TG} tag-warn`));
  // 2F 风盘停掉：借场景原来的房间开关（main.js 的 state.rooms：风盘指示灯、送风、水流都跟着它），离开本条恢复
  let held = false;
  function tick(dt, mode, { after = false, upOn = true, dnOn = null, face: faceOf = null } = {}) {
    const on = LIB.open && mode === M, neu = on && NEW(), row = on && rowStage(), n = nRow();
    if (on) (X.state.rooms[1] = !after), (held = true);
    else if (held) (X.state.rooms[1] = true), (held = false);
    for (const r of R) {
      const k = r.k;
      const done = row ? r.j < n : null; // ⑤ 配套数量：前 n 间画成换好的样子
      const rm = done ?? has(`sr${k}`), w = done ?? has(`sw${k}`), f = done ?? has(`sf${k}`), nt = done ?? has(`st${k}`);
      const uRm = done === null ? r.uRm : done ? 1 : 0, uF = done === null ? r.uF : done ? 1 : 0, uNb = done === null ? r.uNb : done ? 1 : 0, uNt = done === null ? r.uNt : done ? 1 : 0;
      const old = OLDT[r.j].g;
      if (on) {
        old.visible = uRm < 0.999;
        old.position.set(TX, r.y + TY - uRm * 0.06, WZ + 0.012 + uRm * 0.16);
        r.moved = true;
      } else if (r.moved) old.position.set(TX, r.y + TY, WZ + 0.012), (r.moved = false); // 只还原自己挪过的（第 3、6 条各有一套，别把对方正在用的挪回去）
      r.box.visible = on && rm && uRm > 0.5 && (neu || !w);
      r.tails.visible = on && rm && uRm > 0.5 && !(neu ? nt : w);
      r.wires.visible = on && !neu && w && !f;
      const together = LIB.stage === 4 && LIB.anim.has(`sb${k}`) && LIB.anim.has(`st${k}`); // 同一步装盒子和走线槽：线槽等盒子
      const kNt = done !== null || !LIB.anim.has(`st${k}`) ? clamp01(uNt) : together ? clamp01((uNt * r.ntDur - r.ntDelay) / (r.ntDur - r.ntDelay)) : clamp01((uNt * r.ntDur) / 1.4);
      const { blank, trunk, box: nbox } = r.kit;
      nbox.visible = on && neu && uNb > 0.001;
      nbox.position.z = WZ + (1 - uNb) * 0.14;
      trunk.visible = r.bridge.visible = on && neu && kNt > 0.001;
      trunk.scale.x = Math.max(0.001, Math.min(1, kNt / 0.55));
      blank.visible = on && neu && kNt > 0.5;
      blank.position.z = WZ + (1 - clamp01((kNt - 0.55) / 0.45)) * 0.12;
      r.tailsN.visible = on && neu && kNt > 0.6 && !w;
      r.wiresN.visible = on && neu && w && !f;
      const powered = on && f && uF > 0.999;
      const face = powered ? (after && r.use ? FX_SET[r.j] : PRE_SET[r.j]) : null;
      r.g.position.z = TZ + (on ? (1 - uF) * 0.14 : 0);
      r.gN.position.z = ZN + (on ? (1 - uF) * 0.14 : 0);
      r.scr.scr.visible = on && r.scr.fit();
      r.scrN.scr.visible = on && r.scrN.fit();
      const shownFace = faceOf && on ? faceOf(r, face) : face; // 第 3 条 ③ 第 5 步自己排屏幕上的字
      r.scr.draw(shownFace);
      r.scrN.draw(shownFace);
      // 上云（④ 上云以后、③ 前半）、下发（③ 1.3～2.8 秒）
      const live = on && (row ? r.j < n : r.use);
      const up = live && has("cloud") && upOn && powered;
      const dn = dnOn ?? (live && !row && LIB.fx && LIB.fxT > 1.3 && LIB.fxT < 2.8);
      r.sigs.forEach((S, i) => {
        const mine = i === (neu ? 1 : 0);
        S.wv(dt, up && mine ? 1 : 0, X.camera);
        S.up(dt, up && mine ? 1 : 0, X.camera);
        S.dn(dt, dn && mine ? 1 : 0, X.camera);
      });
      if (on && LIB.fx && r.use) {
        const html = r.j ? (after ? "2F 空房 · 风盘 <b>已远程关掉</b>" : "2F 空房 · 风盘 <b>24 ℃ · 中速开着</b>") : after ? "1F 客房 · 设定 <b>26 ℃ · 风速自动</b>" : "1F 客房 · 设定 <b>16 ℃ · 高速</b>";
        for (const tg of r.st) {
          if (tg.element.innerHTML !== html) tg.element.innerHTML = html;
          tg.element.classList.toggle("tag-cmd", after);
        }
      }
    }
  }
  // 温控器近景镜头（名字带前缀，第 3、6 条各登记一套）。近景都从西边（画面左边）略斜着看：东边是风盘，送风流线正好横在温控器前面
  const { VIEW, box3 } = ctx;
  function views(p) {
    const near = (fi, { l = 0.22, r = 0.22, up = 0.22, dn = 0.18 } = {}) => ({ box: box3([TX - l, FLOORS[fi] + TY - dn, WZ], [TX + r, FLOORS[fi] + TY + up, WZ + 0.15]), dir: [-0.25, 0.1, 1] });
    const wireView = (fi) => ({ box: box3([TX - 0.12, FLOORS[fi] + TY - 0.12, WZ], [TX + 0.12, FLOORS[fi] + TY + 0.2, WZ + 0.2]), dir: [0.85, 0.18, 0.62] });
    const nearN = (fi, { l = 0.2, r = 0.22, up = 0.22, dn = 0.2 } = {}) => ({ box: box3([XB - l, FLOORS[fi] + TY - dn, WZ], [TX + r, FLOORS[fi] + TY + up, WZ + 0.15]), dir: [-0.25, 0.1, 1] });
    const sideN = (fi, front = 0.08) => ({ box: box3([XB - 0.11, FLOORS[fi] + TY - 0.14, WZ], [TX + 0.09, FLOORS[fi] + TY + 0.19, WZ + front]), dir: [0.85, 0.18, 0.62] });
    Object.assign(VIEW, {
      [`${p}th1`]: () => near(0),
      [`${p}th2`]: () => near(1),
      [`${p}has`]: () => near(0, { r: 0.85 }), // ② 1F 温控器 + 右边的说明牌
      [`${p}rec`]: () => near(0, { r: 0.85, up: 0.26 }), // ③ 1F F18G + 右边的说明牌、头上的配套牌
      [`${p}wire1`]: () => wireView(0),
      [`${p}wire2`]: () => wireView(1),
      [`${p}fx2`]: () => ({ box: box3([-4.9, FLOORS[1] + 0.3, WZ], [-0.95, FLOORS[1] + 2.95, -3.2]), dir: [-0.15, 0.15, 1] }), // 2F：整间空房 + 温控器 + 头顶的风盘
      [`${p}nSpot`]: () => nearN(0, { l: 0.3, r: 0.85, up: 0.24, dn: 0.22 }),
      [`${p}nRec`]: () => nearN(0, { l: 0.3, r: 0.85, up: 0.26, dn: 0.24 }),
      [`${p}nTh1`]: () => nearN(0),
      [`${p}nTh2`]: () => nearN(1),
      [`${p}nBox1`]: () => sideN(0),
      [`${p}nBox2`]: () => sideN(1),
      [`${p}nWire1`]: () => sideN(0, 0.24),
      [`${p}nWire2`]: () => sideN(1, 0.24),
    });
    VIEW[`${p}nFx2`] = VIEW[`${p}fx2`];
  }
  return { R, tick, views, DX, XB, HALF, BW, BD };
}
