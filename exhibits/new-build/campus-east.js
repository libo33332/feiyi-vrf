// 01 新建项目群控 · 园区后排三栋 D / E / F（2026-11-05 用户：把 03 风冷模块类小机房、09 直膨机控制、10 风管机控制合进 01；E、F 楼各做 3 个场景）。
// 园区排成前后两排三列：前排 A / B / C（原来的），后排 D / E / F 各在 A / B / C 正后方、中线对齐（11-06 用户「让六个楼均匀摆放」「ABC 放到前面来，DEF 放后面」），中间一条园区大道。
// D 楼：照 03 原样搬（bld-d.js，11-06 用户：「风冷模块类小机房落下了很多东西，比如电表箱」）。
// E 楼（10 风管机控制，11-06 用户：「E 楼和 F 楼的场景演示有些粗糙」→ 按 10 的画法重做）：三层三个场景，每层吊顶里一拖一风管机：
//   内机带吊杆、送风静压箱 + 下送风口、回风箱 + 下回风口，+x 端板后半边电控盒、前半边挂 B25LG（照 10：通讯线并到主板线控通讯端子、从内机 L N 取电），
//   吊顶上开检修口，墙上原线控器（照 10：和 B25LG 共存）；B25LG 顶上 4G 电波，飞奕云在楼顶上空；外机在屋面。
//   1F 连锁门店（营业日程 09:00–21:00）、2F 办公室（上班日程 08:30–18:00）——方案「快速上云远程控制，支持日程」：到点飞奕云下发指令，光点飞到 B25LG，内机才开 / 关；
//   3F 机房两台互为备用，每 4 小时轮换——方案「多机互为备用」。机房控制箱里只装一台 B25LG（两根 2 芯通讯线分别接两台内机的线控通讯端子，内机上不再挂 B25LG），
//     主备轮换、故障切换由飞奕云经 4G 下发；轮换、故障时线上有光点从控制箱跑到内机，坏的那台变红、另一台接管。
//     （11-06 曾做成「本地版 FQ12 + B25L / 只用一个 B25LG」两种可切；11-09 用户：只保留只用一个 B25LG）
//   场景时钟 1 秒 = 10 分钟。
// F 楼（09 直膨机控制，按 09 重做）：三层三个恒温恒湿场景，每层一台风管送风式恒温恒湿直膨机，前面板剖开看四段（照 09）：
//   表冷段（盘管，降温 / 除湿时变蓝、滴冷凝水）→ 电加热段（三根加热管，加温 / 再热时发红）→ 加湿段（电极加湿罐，加湿时冒蒸汽）→ 风机段（叶轮转），
//   送风颜色按主要动作（降温蓝、加温橙、加湿青、除湿紫，照 09）；后墙电箱里 W01P（一根 485 通讯线接内机电控盒）+ 给它供电的 30W开关电源 + 24V 导轨电源（给 4G 温湿度供电）、
//   4G 温湿度（后墙上不画线控器：11-06 用户说那个就是 F16G，删掉）；1F 电箱里多装一台 FQ12，485 串三层 W01P（11-06 用户：不要两个箱子，一个小箱子就够了）。
//   四种天气（照 09）：梅雨季 28 ℃ / 90%（下大雨）、夏季干热 34 ℃ / 15%、冬季 2 ℃ / 45%（下雪）、回南天 18 ℃ / 95%（毛毛雨）；
//   1F 医药阴凉库（GSP / 药典「阴凉处」≤ 20 ℃，35–75%）、2F 档案库（JGJ 25-2010 纸质档案库 14–24 ℃，45–60%）、3F 精密仪器室（20 ± 2 ℃，50 ± 10%，教学示意）。
//   产品：原来是 W03G（11-05 起，和 09 一样）；2026-11-16 用户：用到 W03G 的地方都换成 W01P，每个 W01P 配一个产品库的 30W开关电源（和 09 同一天一起改）。
//   W01P 暂无手册，接直膨机的端口、和 FQ12 怎么接待核。
// 坐标：每栋楼一个组，组内 z 同 B / C 楼（-3～3），整组往后挪到 z = DEF_ROW.DZ；楼的东面、前面剖开（同 B / C 楼）。
import { THREE } from "./kit/exhibit-kit.js";
import { M as MAT, REFRIG, CABLE, building, officeDesk, outdoorUnit, duct, block, box, cyl, ball, mat, label, pipe } from "./kit/equipment.js";
import { waves, link, pulse, BLUE, GREEN } from "./signals.js";
import { mountD, D_SIZE } from "./bld-d.js";

// 后排三栋楼西墙的 x：中线对齐前排 A（-11）/ B（7.6）/ C（21.8）；D 楼照 03 宽 16.2 米、E 楼 9 米、F 楼 10 米；整排往后挪到 z = DZ
export const DEF_ROW = { DZ: -24, D: -11 - (D_SIZE.x0 + D_SIZE.x1) / 2, E: 3.1, F: 16.8 };
export const EAST_X1 = DEF_ROW.F + 10; // 后排最东（F 楼东沿）
export const DEF_Z0 = DEF_ROW.DZ + D_SIZE.z0 - 2.8; // 后排楼底座后沿（D 楼最深）

// 冷媒管：气管粗、液管细，整体错开一点，任何走向上都不重叠（同 main.js 的 refrig）
const OFF = [0.05, -0.06, 0.05];
function refrig(parent, pts) {
  pipe(parent, pts, 0.028, REFRIG);
  pipe(parent, pts.map(([x, y, z]) => [x + OFF[0], y + OFF[1], z + OFF[2]]), 0.017, REFRIG);
}
const wire = (parent, pts, r = 0.009) => pipe(parent, pts, r, CABLE);
const SHEATH = "#1e2124"; // 黑色圆护套线（照 10）
const cable = (parent, pts) => pipe(parent, pts, 0.0042, SHEATH);
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
const curveOf = (pts) => {
  const c = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i++) c.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]), new THREE.Vector3(...pts[i + 1])));
  return c;
};
const canvasTex = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w, c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { c, g: c.getContext("2d"), t };
};
// 24V 导轨电源（示意块）：浅灰外壳，正面印「24V DC」；x0 / x1 是在电箱安装板上的左右边
let PSU_TEX = null;
function psu24(inside, [x0, x1]) {
  if (!PSU_TEX) {
    const T = canvasTex(64, 80);
    T.g.fillStyle = "#d9dcde";
    T.g.fillRect(0, 0, 64, 80);
    T.g.fillStyle = "#1d2226";
    T.g.textAlign = "center";
    T.g.font = `bold 26px ${FONT}`;
    T.g.fillText("24V", 32, 36);
    T.g.font = `16px ${FONT}`;
    T.g.fillText("DC", 32, 62);
    PSU_TEX = T.t;
  }
  block(inside, [x0, 0.12, 0.012], [x1, 0.282, 0.112], mat("#d9dcde", { rough: 0.5 }));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.01, 0.07), new THREE.MeshStandardMaterial({ map: PSU_TEX, roughness: 0.5 }));
  f.position.set((x0 + x1) / 2, 0.225, 0.1125);
  inside.add(f);
}
const FONT = "'PingFang SC','Microsoft YaHei',sans-serif";

// mountEast(X, { FLOORS, GRADE, dropWall })：dropWall 用 main.js 的「镜头转到楼后面时落下的后墙」
export function mountEast(X, { FLOORS, GRADE, dropWall }) {
  const { world, piece, tag, cabinet, din, focusable, airFlow, onFrame, camera } = X;
  const DZ = DEF_ROW.DZ;
  const FL3 = FLOORS.slice(0, 3);

  // ---------- 公共小件 ----------
  const group = (gx) => {
    const G = new THREE.Group();
    G.position.set(gx, 0, DZ);
    world.add(G);
    G.updateMatrixWorld(true);
    return G;
  };
  const W = (G, p) => G.localToWorld(new THREE.Vector3(...p)).toArray();
  const air = (G, p, o) => airFlow(W(G, p), o); // 送风流线要世界坐标
  function shell(G, [x0, x1], floors, roof, lift) {
    const S = new THREE.Group();
    S.position.y = GRADE + lift;
    G.add(S);
    building(S, { x0, x1, floors: floors.map((y) => ({ y: y - GRADE })), roof: roof - GRADE, b1: false, back: false });
    block(S, [x0, 0, -3], [x1, 0.2, 3], MAT.conc);
    const gx = G.position.x, LV = [GRADE, ...floors, roof, roof + 0.9];
    for (let k = 0; k < LV.length - 1; k++) dropWall([[[x0 - 0.2 + gx, LV[k], -3.2 + DZ], [x1 + gx, LV[k + 1], -3 + DZ]]], (cam) => cam.z < DZ - 3.2, MAT.wall, LV[k]);
  }
  // 飞奕云：楼顶上空一朵云 + 名字（照 10：B25LG → 4G → 飞奕云平台，运营商基站不画）
  const CLOUD_M = new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.9, emissive: "#cfe2ff", emissiveIntensity: 0.25 });
  function cloud(G, at) {
    const c = new THREE.Group();
    c.position.set(...at);
    G.add(c);
    for (const [x, y, z, r] of [[0, 0, 0, 0.7], [0.75, -0.12, 0.1, 0.5], [-0.75, -0.14, 0, 0.52], [0.3, 0.36, -0.05, 0.48], [-0.32, 0.3, 0.1, 0.46]]) ball(c, r, [x, y, z], CLOUD_M);
    label(c, "飞奕云平台", [0, 1.05, 0], "tag tag-floor");
    c.userData.noFrame = true; // 进楼取景时不算它（不然楼被缩得很小）
    return c;
  }
  // 飞线（数据从 B25LG 飞到云、指令从云飞到 B25LG）要用世界坐标：放在园区根上的一个组里，只在看这栋楼时显示
  const LINKS = new THREE.Group();
  LINKS.userData.campusSkip = true;
  world.add(LINKS);
  // 一行字幕：演示时画面上方说一句发生了什么，几秒后收起
  const cap = document.createElement("div");
  cap.className = "demo-caption campus-cap";
  document.body.appendChild(cap);
  let capT = 0, capP = 0;
  // prio：故障这类重要的字幕（2）显示期间，到点开关机这种（1）不顶掉它
  const say = (html, sec = 4.5, prio = 1) => {
    if (capT > 0 && prio < capP) return;
    cap.innerHTML = html;
    cap.classList.add("on");
    capT = sec;
    capP = prio;
  };
  // 原线控器（照 10：86 mm 面板，放大 1.45 倍），屏幕内容由 set(lines, on) 画
  function wallCtrl(G, [x, y, z]) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    G.add(g);
    const S = 0.125;
    block(g, [-S / 2, -S / 2, 0], [S / 2, S / 2, 0.014], mat("#f4f4f1", { rough: 0.45 }));
    const T = canvasTex(160, 112);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.72, S * 0.5), new THREE.MeshBasicMaterial({ map: T.t, toneMapped: false }));
    scr.position.set(0, S * 0.08, 0.0145);
    g.add(scr);
    for (const dx of [-0.03, 0, 0.03]) block(g, [dx - 0.011, -S * 0.36, 0.014], [dx + 0.011, -S * 0.28, 0.018], mat("#d9dbdc"));
    let last = "";
    const set = (lines, on) => {
      const k = on + lines.join("|");
      if (k === last) return;
      last = k;
      const c = T.g;
      c.fillStyle = on ? "#cfe9ff" : "#2e3236";
      c.fillRect(0, 0, 160, 112);
      if (on) {
        c.fillStyle = "#13222e";
        c.textAlign = "center";
        c.font = `bold 46px ${FONT}`;
        c.fillText(lines[0], 80, 56);
        c.font = `20px ${FONT}`;
        c.fillText(lines[1] ?? "", 80, 92);
      }
      T.t.needsUpdate = true;
    };
    set([], false);
    return { g, set };
  }

  // ================= D 楼 · 风冷模块类小机房（03，照原样） =================
  const D = mountD(X, { FLOORS, GRADE, dropWall, gx: DEF_ROW.D, gz: DZ });

  // ================= E 楼 · 风管机（10），三层三个场景 =================
  const EG = group(DEF_ROW.E), E1 = 9, RE = FLOORS[3], EL = 0.009;
  shell(EG, [0, E1], FL3, RE, EL);
  const LBL_E = tag(EG, `E 楼 · 风管机 <b data-screen="eclk"></b>`, [E1 / 2, RE + 4.4, 1.5], "tag tag-main");
  [["1F · 门店", "e1"], ["2F · 办公室", "e2"], ["3F · 机房", "e3"]].forEach(([t, k], i) => tag(EG, `${t} <b data-screen="${k}"></b>`, [E1 + 0.3, FLOORS[i] + 0.35, 3.1], "tag tag-floor"));
  const E_CLOUD = cloud(EG, [E1 / 2 - 0.5, RE + 6.6, -0.6]);
  const CEIL_M = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.38, roughness: 0.9, depthWrite: false });
  const PCB = (() => {
    const T = canvasTex(256, 96);
    const c = T.g;
    c.fillStyle = "#1f5d3a"; c.fillRect(0, 0, 256, 96);
    c.fillStyle = "#e9ebea"; for (let i = 0; i < 6; i++) c.fillRect(20 + i * 36, 10, 24, 14);
    c.fillStyle = "#111"; for (let i = 0; i < 4; i++) c.fillRect(30 + i * 50, 44, 30, 22);
    c.fillStyle = "#f1c232"; c.fillRect(200, 60, 40, 22);
    c.fillStyle = "#fff"; c.font = "bold 14px sans-serif"; c.fillText("WIRED", 196, 22);
    return T.t;
  })();
  const E_UNITS = [];
  // 一套一拖一：ux 内机中心 x；ox / jz 屋面外机 x、冷媒管在屋面横走的 z（几台错开不相碰）；cx 原线控器在后墙上的 x
  // gw = false：内机上不挂 B25LG（3F 机房由控制箱里的 B25LG 用通讯线接内机），通讯线由调用方从电控盒后侧引出
  function ductSet(ux, floor, { name, screen, ox, jz, cx, gw = true }) {
    const y = FLOORS[floor] + EL, SB = y + 3.05, LU = 1.2, HU = 0.26, DU = 0.7, UZ = -2.1, YB = SB - 0.06 - HU, CEIL = y + 2.62;
    const ex = ux + LU / 2;
    // 内机本体 + 前后面板 + 吊架吊杆
    const body = new THREE.Group();
    body.position.set(ux, YB, UZ);
    EG.add(body);
    box(body, [LU, HU, DU], [0, HU / 2, 0], mat("#eceeed", { rough: 0.5 }));
    box(body, [LU - 0.14, HU - 0.07, 0.02], [0, HU / 2, DU / 2 + 0.01], mat("#d4d8d9", { rough: 0.5 }));
    box(body, [LU - 0.14, HU - 0.07, 0.02], [0, HU / 2, -DU / 2 - 0.01], mat("#b8bfc3", { rough: 0.7 }));
    const led = ball(body, 0.012, [LU / 2 - 0.12, HU / 2, DU / 2 + 0.022], new THREE.MeshStandardMaterial({ color: "#4a5055", emissive: "#2fbf71", emissiveIntensity: 0 }));
    led.userData.keep = true;
    for (const bx of [-LU / 2 + 0.12, LU / 2 - 0.12]) for (const bz of [-DU / 2 - 0.025, DU / 2 + 0.025]) {
      box(body, [0.09, 0.045, 0.03], [bx, HU - 0.03, bz], MAT.steel);
      const h = SB - (YB + HU - 0.03);
      cyl(body, 0.006, h, [bx, HU - 0.03 + h / 2, bz], MAT.steel, { segments: 6 });
    }
    const tagObj = tag(body, `${name} <b data-screen="${screen}"></b>`, [0, -0.34, 0.75], "tag tag-dim");
    focusable(body, { dir: [0.3, -0.2, 1], dist: 3.0, lift: -0.3, tag: tagObj });
    // 送风静压箱 + 下送风口（前），回风箱 + 下回风口（后）
    block(EG, [ux - 0.5, CEIL, UZ + DU / 2 + 0.02], [ux + 0.5, YB + 0.22, UZ + DU / 2 + 0.44], mat("#e4e7e7", { rough: 0.5 }));
    block(EG, [ux - 0.48, CEIL - 0.016, UZ + DU / 2 + 0.05], [ux + 0.48, CEIL, UZ + DU / 2 + 0.41], mat("#3d4348"), { cast: false });
    block(EG, [ux - 0.5, CEIL, UZ - DU / 2 - 0.27], [ux + 0.5, YB + 0.22, UZ - DU / 2 - 0.02], mat("#dfe3e4", { rough: 0.6 }));
    block(EG, [ux - 0.48, CEIL - 0.016, UZ - DU / 2 - 0.25], [ux + 0.48, CEIL, UZ - DU / 2 - 0.04], mat("#6f777e"), { cast: false });
    // 吊顶（半透明）+ 电控盒正下方的检修口（黑框）
    block(EG, [ux - 1.1, CEIL - 0.03, -2.99], [ux + 1.3, CEIL - 0.012, UZ + DU / 2 + 0.75], CEIL_M, { cast: false });
    const HX = ex + 0.06;
    for (const [a, b] of [[[HX - 0.3, UZ - 0.3], [HX + 0.3, UZ - 0.27]], [[HX - 0.3, UZ + 0.27], [HX + 0.3, UZ + 0.3]], [[HX - 0.3, UZ - 0.27], [HX - 0.27, UZ + 0.27]], [[HX + 0.27, UZ - 0.27], [HX + 0.3, UZ + 0.27]]]) block(EG, [a[0], CEIL - 0.034, a[1]], [b[0], CEIL - 0.008, b[1]], mat("#5d646a", { rough: 0.5 }), { cast: false });
    label(EG, "检修口", [HX, CEIL - 0.15, UZ + 0.5], "tag tag-dim");
    // 电控盒：+x 端板后半边，外壳 + 主板（WIRED 线控通讯端子）+ 端子排，盖板装着；前半边空出来挂 B25LG
    const shellM = mat("#e2e5e6", { rough: 0.5 });
    block(EG, [ex, YB + 0.027, UZ - 0.33], [ex + 0.12, YB + 0.238, UZ + 0.055], shellM);
    const lidSt = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.085), new THREE.MeshStandardMaterial({ map: PCB, roughness: 0.6 }));
    lidSt.rotation.y = Math.PI / 2;
    lidSt.position.set(ex + 0.1205, YB + 0.15, UZ - 0.14);
    EG.add(lidSt);
    for (const [sy, sz] of [[0.05, -0.3], [0.05, 0.03], [0.215, -0.3], [0.215, 0.03]]) cyl(EG, 0.006, 0.004, [ex + 0.122, YB + sy, UZ + sz], MAT.steel, { axis: "x", segments: 10 });
    // B25LG：放大 1.7 倍，竖着挂在端板前半边，正面朝外（+x），背后一块挂板（照 10）
    let b = null, wv = () => {};
    if (gw) {
      block(EG, [ex + 0.001, YB + 0.02, UZ + 0.1], [ex + 0.008, YB + 0.2, UZ + 0.28], mat("#c3c8cc", { rough: 0.5 }));
      b = piece("B25LG", EG);
      b.position.set(ex + 0.008, YB + 0.03, UZ + 0.19);
      b.rotation.y = Math.PI / 2;
      b.userData.lift = 0.05;
      b.add(X.product("B25LG", 1.7));
      b.userData.tag = tag(b, `B25LG <b data-screen="${screen}b"></b>`, [0, 0.27, 0.05]);
      focusable(b, { dir: [1, -0.15, 0.35], dist: 0.75, tag: b.userData.tag });
      // 两根护套线：电源线（内机 L N → B25LG 上排火L 零N）、2 芯屏蔽双绞线（主板线控通讯端子 → B25LG 下排 P1 P2），从电控盒前侧板出来
      cable(EG, [[ex + 0.03, YB + 0.205, UZ + 0.055], [ex + 0.03, YB + 0.205, UZ + 0.15], [ex + 0.03, YB + 0.178, UZ + 0.15]]);
      cable(EG, [[ex + 0.045, YB + 0.11, UZ + 0.055], [ex + 0.045, YB + 0.012, UZ + 0.055], [ex + 0.045, YB + 0.012, UZ + 0.13], [ex + 0.03, YB + 0.012, UZ + 0.13], [ex + 0.03, YB + 0.03, UZ + 0.13]]);
      wv = waves(EG, [ex + 0.03, YB + 0.19, UZ + 0.19], { size: 0.32 });
    }
    // 原线控器：后墙上，线沿墙上到吊顶、进电控盒后侧
    const ctrl = wallCtrl(EG, [cx, y + 1.4, -2.99]);
    cable(EG, [[cx, y + 1.465, -2.982], [cx, YB + 0.1, -2.982], [ex + 0.06, YB + 0.1, -2.982], [ex + 0.06, YB + 0.1, UZ - 0.33]]);
    focusable(ctrl.g, { dir: [0.1, 0.05, 1], dist: 0.6, tag: tag(ctrl.g, "原线控器（和 B25LG 共存）", [0, 0.12, 0.02], "tag tag-dim") });
    // 冷媒管：内机西头出来贴后墙竖上屋面，屋面上往前拐、横到自己那台外机背面
    const xr = ux - 0.75, hy = RE + 0.4;
    refrig(EG, [[ux - LU / 2, YB + 0.13, UZ - 0.2], [xr, YB + 0.13, UZ - 0.2], [xr, YB + 0.13, -2.92], [xr, hy, -2.92], [xr, hy, jz], [ox, hy, jz], [ox, hy, -1.69]]);
    block(EG, [ox - 0.55, RE, -1.75], [ox + 0.55, RE + 0.04, -1.25], MAT.conc);
    const odu = outdoorUnit(EG, [ox, RE + 0.1, -1.5], { w: 1.0, h: 0.75, d: 0.38 });
    const u = { body, led, odu, b, wv, ctrl, tagObj, want: true, on: true, wait: 0, flash: 0, fault: false, ex, YB, UZ };
    u.air = air(EG, [ux, CEIL - 0.02, UZ + DU / 2 + 0.23], { width: 0.8, dir: [0, 0, 1], drop: 1.5, count: 7 });
    u.link = gw ? link(LINKS, b, E_CLOUD, { color: BLUE, lift: 1.2, dots: 3, speed: 0.55 }) : () => {};
    X.running(body, () => u.on);
    X.running(odu.g, () => u.on);
    E_UNITS.push(u);
    return u;
  }
  // 1F 连锁门店：两排货架、收银台；营业时间 09:00–21:00 按日程开关
  const SHOP = (() => {
    const y = FLOORS[0], yf = y + EL + 0.001;
    const SHELF = mat("#e9ebea", { rough: 0.6 });
    const GOODS = ["#e07a5f", "#3d85c6", "#81b29a", "#f2cc8f", "#9b72cf"].map((c) => mat(c, { rough: 0.7 }));
    for (const [z0, z1] of [[-1.0, -0.4], [0.6, 1.2]]) {
      block(EG, [0.8, yf, z0], [4.4, yf + 1.4, z1], SHELF);
      let n = 0;
      for (let x = 0.88; x < 4.2; x += 0.46) for (const ly of [0.3, 0.75, 1.15]) for (const [a, b] of [[z0 - 0.1, z0], [z1, z1 + 0.1]]) block(EG, [x, yf + ly, a], [x + 0.38, yf + ly + 0.24, b], GOODS[n++ % 5]);
    }
    block(EG, [6.4, yf, 1.6], [8.2, yf + 1.0, 2.2], mat("#c9a77c", { rough: 0.6 })); // 收银台
    block(EG, [7.0, yf + 1.0, 1.75], [7.4, yf + 1.3, 2.05], MAT.dark); // 收银机
    return ductSet(5.6, 0, { name: "门店风管机", screen: "eu0", ox: 4.4, jz: -2.5, cx: 7.6 });
  })();
  // 2F 办公室：三组工位；上班日程 08:30–18:00
  const OFFICE = (() => {
    const y = FLOORS[1], yf = y + EL + 0.001;
    for (const [x, z] of [[0.8, 0.3], [3.2, 0.3], [5.6, 0.3]]) {
      officeDesk(EG, x, yf, z);
      for (const dx of [0.35, 1.05]) box(EG, [0.45, 0.45, 0.45], [x + dx, yf + 0.225, z + 1.05], MAT.fabric);
      block(EG, [x + 0.5, yf + 0.75, z + 0.1], [x + 0.9, yf + 1.05, z + 0.13], MAT.dark); // 显示器
    }
    return ductSet(3.0, 1, { name: "办公室风管机", screen: "eu1", ox: 2.8, jz: -2.3, cx: 5.0 });
  })();
  // 3F 机房：一排服务器机柜在中间；两台风管机互为备用，机房控制箱挂后墙
  //   11-06 用户：「电箱被穿透了」——原来箱子在 x = 5.0，1F 门店的冷媒管（x 4.85 / 4.9）沿后墙上屋面，从箱子中间穿过。
  //   箱子挪到 x = 4.1：西边是 1# 原线控器的线（x 3.3），东边是那两根冷媒管，都不碰
  //   箱里只装一台 B25LG，主备由飞奕云经 4G 下发（11-09 用户：去掉本地版 FQ12 + B25L 和切换按钮）
  //   11-09 用户：机柜挡着后面的控制箱，往左挪。机柜从 x 3.4–5.86 挪到 0.8–3.26，右边离控制箱左边（3.87）0.6 m，从正面看不挡箱子和 1# 原线控器（x 3.3）
  const ROOM = (() => {
    const y = FLOORS[2], yf = y + EL + 0.001;
    const RACK = mat("#2b2f35", { rough: 0.5 }), DOORM = mat("#3a3f46", { rough: 0.45, metal: 0.2 });
    const LED = new THREE.MeshStandardMaterial({ color: "#2fbf71", emissive: "#3fe07a", emissiveIntensity: 1.2 });
    for (let k = 0; k < 4; k++) {
      const x0 = 0.8 + k * 0.62;
      block(EG, [x0, yf, -0.4], [x0 + 0.6, yf + 1.8, 0.6], RACK); // 1.8 m 高：从前面看，吊顶里的两台风管机不被机柜挡住
      block(EG, [x0 + 0.03, yf + 0.05, 0.6], [x0 + 0.57, yf + 1.75, 0.615], DOORM);
      for (let j = 0; j < 5; j++) block(EG, [x0 + 0.08, yf + 0.35 + j * 0.27, 0.615], [x0 + 0.14, yf + 0.37 + j * 0.27, 0.62], LED);
    }
    label(EG, "服务器机柜", [2.03, y + 2.0, 0.3], "tag tag-dim");
    const m1 = ductSet(2.0, 2, { name: "1# 风管机", screen: "em1", ox: 1.2, jz: -2.5, cx: 3.3, gw: false });
    const m2 = ductSet(6.2, 2, { name: "2# 风管机", screen: "em2", ox: 6.0, jz: -2.3, cx: 7.5, gw: false });
    const FX = 4.1, CY = y + 1.2, CZ = -2.9, CW = 0.46, CH = 0.5, GX = -0.1; // GX：B25LG 在箱里偏左
    const cab = cabinet({ parent: EG, fly: true, at: [FX, CY, CZ], w: CW, h: CH, d: 0.18, plate: ["主备", "控制箱"], name: "3F 机房控制箱", near: true });
    const vCloud = new THREE.Group();
    cab.inside.add(vCloud);
    const put = (v, name, id, [x, yy], scale, text, labelAt) => {
      const g = piece(name, v);
      g.position.set(x, yy, 0.012);
      g.userData.lift = 0.12;
      g.userData.cabinet = cab;
      cab.products.add(name);
      g.add(X.product(id, scale));
      g.userData.label = tag(g, text, labelAt);
      return g;
    };
    // 箱里只有一台 B25LG，两根通讯线接两台内机
    const gwC = put(vCloud, "B25LG", "B25LG", [GX, 0.17], 1.4, `B25LG · 云端主备 <b data-screen="efq12"></b>`, [0, -0.07, 0.06]);
    // 两根 2 芯通讯线：内机电控盒后侧出线（在原线控器那根线下面 3 厘米）→ 贴后墙 → 横到控制箱上方 → 从箱顶进线 → B25LG 顶边
    //   原线控器的线照旧接电控盒后侧（和控制器共存）。轮换、故障时线上有光点从控制箱跑到内机
    const bus = [m1, m2].map((m, k) => {
      const ox = m.ex + 0.09, oy = m.YB + 0.07, dx = FX + GX + (k ? 0.03 : -0.03);
      const pts = [[ox, oy, m.UZ - 0.33], [ox, oy, -2.965], [dx, oy, -2.965], [dx, CY + CH + 0.06, -2.965], [dx, CY + CH + 0.06, -2.93], [dx, CY + 0.29, -2.93]];
      cable(EG, pts);
      return pulse(EG, curveOf([...pts].reverse()), { color: GREEN, r: 0.02 });
    });
    // 控制箱上方的 4G 电波和到飞奕云的光点：云端下发指令 / B25LG 上报告警
    const top = new THREE.Object3D();
    top.position.set(FX + GX, CY + CH + 0.12, CZ);
    EG.add(top);
    const wv = waves(EG, [FX + GX, CY + CH + 0.1, CZ + 0.02], { size: 0.3 });
    const lnk = link(LINKS, top, E_CLOUD, { color: BLUE, lift: 1.2, dots: 3, speed: 0.55 });
    return { m1, m2, cab, bus, vCloud, gwC, wv, lnk, FX };
  })();

  // ================= F 楼 · 直膨机（09 直膨机控制），三层三个场景；楼名叫「直膨机」（11-06 用户：别乱改名） =================
  const FG = group(DEF_ROW.F), F1 = 10, RF = FLOORS[3], FLF = 0.012;
  shell(FG, [0, F1], FL3, RF, FLF);
  const LBL_F = tag(FG, `F 楼 · 直膨机 <b data-screen="fout"></b>`, [F1 / 2, RF + 2.2, 1.5], "tag tag-main");
  const F_CLOUD = cloud(FG, [F1 / 2, RF + 4.6, -0.8]);
  // 四种天气（照 09）；每间房在这个天气下要做的动作
  const SEASONS = {
    rain: { name: "梅雨季", out: "28 ℃ / 90%", wx: "rain" },
    dry: { name: "夏季干热", out: "34 ℃ / 15%", wx: null },
    winter: { name: "冬季", out: "2 ℃ / 45%", wx: "snow" },
    damp: { name: "回南天", out: "18 ℃ / 95%", wx: "drizzle" },
  };
  const F_ROOMS = [
    { name: "1F · 医药阴凉库", band: "≤ 20 ℃ · 35–75%", T: 16.2, RH: 55, act: { rain: ["cool", "dry"], dry: ["cool", "hum"], winter: ["heat", "hum"], damp: ["dry", "heat"] } },
    { name: "2F · 档案库", band: "14–24 ℃ · 45–60%", T: 19.8, RH: 52, act: { rain: ["dry", "heat"], dry: ["cool", "hum"], winter: ["heat", "hum"], damp: ["dry", "heat"] } },
    { name: "3F · 精密仪器室", band: "20 ± 2 ℃ · 50 ± 10%", T: 20.1, RH: 48, act: { rain: ["cool", "dry"], dry: ["cool", "hum"], winter: ["heat", "hum"], damp: ["dry", "heat"] } },
  ];
  const ACT_NAME = { cool: "降温", heat: "加温", hum: "加湿", dry: "除湿" };
  const actText = (acts) => acts.map((a) => (a === "heat" && acts.includes("dry") ? "再热" : ACT_NAME[a])).join(" + "); // 除湿时开电加热 = 再热（照 09）
  const AIR_RGB = { cool: [0.3, 0.58, 0.93], heat: [0.94, 0.47, 0.2], hum: [0.2, 0.74, 0.8], dry: [0.56, 0.42, 0.88] };
  const mainAct = (acts) => (acts.includes("dry") ? "dry" : acts.includes("heat") ? "heat" : acts.includes("cool") ? "cool" : "hum"); // 照 09
  const FS = { season: "rain" };
  // 盘管翅片贴图
  const FIN = (() => {
    const T = canvasTex(128, 64);
    const c = T.g;
    c.fillStyle = "#b9c3c9"; c.fillRect(0, 0, 128, 64);
    c.fillStyle = "#8d989f"; for (let x = 0; x < 128; x += 4) c.fillRect(x, 0, 1.5, 64);
    c.fillStyle = "#c27a45"; for (let y = 8; y < 64; y += 14) c.fillRect(0, y, 128, 3);
    T.t.wrapS = T.t.wrapT = THREE.RepeatWrapping;
    return T.t;
  })();
  const UX0 = 7.4, UX1 = 9.0, UZ0 = -2.75, UZ1 = -2.05, SW = (UX1 - UX0 - 0.04) / 4;
  const XR_F = [6.9, 7.05, 7.2], JZ_F = [-2.6, -2.4, -2.2], XO_F = [3.2, 4.8, 6.4];
  const STEAM_GEO = new THREE.SphereGeometry(1, 8, 6), DROP_GEO = new THREE.SphereGeometry(0.008, 6, 4);
  F_ROOMS.forEach((room, k) => {
    const y = FLOORS[k] + FLF, yf = y + 0.001;
    tag(FG, `${room.name} <b data-screen="ff${k}"></b>`, [F1 + 0.3, FLOORS[k] + 0.35, 3.1], "tag tag-floor");
    // ---------- 房间里的东西 ----------
    if (k === 0) {
      // 三排横梁式货架（蓝立柱、橙横梁），三层放药品纸箱
      const UP = mat("#2f5fae", { rough: 0.5, metal: 0.3 }), BEAM = mat("#e07a2a", { rough: 0.5 });
      const BOX = [mat("#d8b98a", { rough: 0.9 }), mat("#cdae7d", { rough: 0.9 }), mat("#e2c79c", { rough: 0.9 })];
      const Z0 = -1.7, Z1 = 1.4, BAYS = 3, bw = (Z1 - Z0) / BAYS;
      [1.2, 3.2, 5.2].forEach((x, row) => {
        for (let b = 0; b <= BAYS; b++) for (const dx of [-0.45, 0.45]) block(FG, [x + dx - 0.04, yf, Z0 + b * bw - 0.04], [x + dx + 0.04, yf + 2.25, Z0 + b * bw + 0.04], UP);
        [0.15, 0.85, 1.55].forEach((ly, lv) => {
          for (const dx of [-0.45, 0.45]) block(FG, [x + dx - 0.03, yf + ly, Z0], [x + dx + 0.03, yf + ly + 0.08, Z1], BEAM);
          for (let b = 0; b < BAYS; b++) for (let s = 0; s < 2; s++) {
            if ((row + lv * 2 + b * 3 + s) % 7 === 5) continue;
            const za = Z0 + b * bw + 0.07 + (s * (bw - 0.14)) / 2, zb = za + (bw - 0.14) / 2 - 0.02;
            block(FG, [x - 0.44, yf + ly + 0.081, za], [x + 0.44, yf + ly + 0.081 + 0.46 + ((b + s + lv) % 3) * 0.04, zb], BOX[(row + b + s) % 3]);
          }
        });
        block(FG, [x - 0.45, yf + 2.2, Z0], [x + 0.45, yf + 2.28, Z1], BEAM);
      });
    } else if (k === 1) {
      // 档案密集架：灰色架体挨在一起，端头米色面板 + 手摇轮，地上导轨
      const BODY = mat("#c3c8cb", { rough: 0.55, metal: 0.2 }), END = mat("#e6dcc6", { rough: 0.6 });
      for (const z of [-1.4, 0, 1.2]) block(FG, [0.5, yf, z], [6.3, yf + 0.02, z + 0.05], MAT.steel);
      [0.6, 1.2, 1.8, 2.4, 3.8, 4.4, 5.0, 5.6].forEach((x) => {
        block(FG, [x, yf + 0.03, -1.7], [x + 0.55, yf + 2.2, 1.4], BODY);
        block(FG, [x - 0.01, yf + 0.03, 1.4], [x + 0.56, yf + 2.22, 1.43], END);
        cyl(FG, 0.11, 0.025, [x + 0.275, yf + 1.1, 1.445], MAT.dark, { axis: "z", segments: 20 });
      });
    } else {
      // 实验台两条（白色台身、黑色台面），台上几台仪器
      const BENCH = mat("#eef0ef", { rough: 0.5 }), TOP = mat("#2a2e31", { rough: 0.35 });
      const DEV = [mat("#f4f5f4", { rough: 0.4 }), mat("#9aa3a8", { rough: 0.4, metal: 0.3 }), mat("#34393d", { rough: 0.4 })];
      [[-1.2, -0.5], [0.7, 1.4]].forEach(([z0, z1], b) => {
        block(FG, [0.8, yf, z0], [6.0, yf + 0.85, z1], BENCH);
        block(FG, [0.75, yf + 0.85, z0 - 0.05], [6.05, yf + 0.89, z1 + 0.05], TOP);
        [[1.1, 0.5, 0.35], [2.4, 0.4, 0.55], [3.8, 0.7, 0.3], [5.0, 0.45, 0.42]].forEach(([x, w, h], j) => block(FG, [x, yf + 0.89, z0 + 0.12], [x + w, yf + 0.89 + h, z1 - 0.12], DEV[(j + b) % 3]));
      });
    }
    // ---------- 恒温恒湿直膨机：吊在楼板下，前面板剖开，四段从东到西：表冷 → 电加热 → 加湿 → 风机（风机在西头接送风管） ----------
    const U = new THREE.Group();
    FG.add(U);
    const UB = y + 2.62, UT = y + 2.97, CY = (UB + UT) / 2, CASE = mat("#e9ecec", { rough: 0.5 });
    block(U, [UX0 + 0.021, UB + 0.021, UZ0 + 0.001], [UX1 - 0.021, UT - 0.021, UZ0 + 0.02], mat("#cfd4d6", { rough: 0.6 })); // 背板（夹在四周板子里面，不和它们同面）
    block(U, [UX0, UT - 0.02, UZ0], [UX1, UT, UZ1], CASE); // 顶板
    block(U, [UX0, UB, UZ0], [UX1, UB + 0.02, UZ1], CASE); // 底板
    for (const x of [UX0, UX1 - 0.02]) block(U, [x, UB + 0.02, UZ0], [x + 0.02, UT - 0.02, UZ1], CASE); // 两头端板
    for (let j = 1; j < 4; j++) block(U, [UX1 - 0.02 - j * SW - 0.006, UB + 0.02, UZ0 + 0.02], [UX1 - 0.02 - j * SW + 0.006, UT - 0.02, UZ1 - 0.03], mat("#d7dbdd", { rough: 0.6 })); // 段间隔板
    const segX = (j) => UX1 - 0.02 - (j + 0.5) * SW; // 第 j 段中心（0 = 表冷，东头）
    // 表冷段：翅片盘管 + 底下接水盘
    const coilM = new THREE.MeshStandardMaterial({ map: FIN, color: "#ffffff", emissive: "#2f7fe0", emissiveIntensity: 0, roughness: 0.5, metalness: 0.4 });
    block(U, [segX(0) - SW * 0.32, UB + 0.095, UZ0 + 0.06], [segX(0) + SW * 0.32, UT - 0.05, UZ1 - 0.08], coilM);
    block(U, [segX(0) - SW * 0.42, UB + 0.021, UZ0 + 0.04], [segX(0) + SW * 0.42, UB + 0.05, UZ1 - 0.05], mat("#7d868c", { rough: 0.5, metal: 0.4 }));
    const drops = Array.from({ length: 5 }, (_, i) => {
      const d = new THREE.Mesh(DROP_GEO, new THREE.MeshStandardMaterial({ color: "#7fc4f0", emissive: "#3f9ae0", emissiveIntensity: 0.6, transparent: true }));
      d.position.set(segX(0) - 0.08 + i * 0.04, UB + 0.09, UZ0 + 0.15 + (i % 3) * 0.15);
      d.userData.ph = i / 5;
      U.add(d);
      return d;
    });
    // 电加热段：三根加热管（沿 z）
    const heatM = new THREE.MeshStandardMaterial({ color: "#8d969c", emissive: "#ff5a1f", emissiveIntensity: 0, roughness: 0.4, metalness: 0.5 });
    for (const dy of [-0.08, 0, 0.08]) cyl(U, 0.011, UZ1 - UZ0 - 0.14, [segX(1), CY + dy, (UZ0 + UZ1) / 2 - 0.02], heatM, { axis: "z", segments: 12 });
    // 加湿段：电极加湿罐（白色）+ 蒸汽喷管；蒸汽一团团往上冒、往西飘
    cyl(U, 0.06, 0.17, [segX(2), UB + 0.11, UZ0 + 0.18], mat("#f3f4f2", { rough: 0.4 }), { segments: 20 });
    cyl(U, 0.008, UZ1 - UZ0 - 0.2, [segX(2) + 0.06, UT - 0.07, (UZ0 + UZ1) / 2], MAT.steel, { axis: "z", segments: 8 });
    const steam = Array.from({ length: 8 }, (_, i) => {
      const s = new THREE.Mesh(STEAM_GEO, new THREE.MeshBasicMaterial({ color: "#e8f6ff", transparent: true, opacity: 0, depthWrite: false }));
      s.userData.ph = i / 8;
      s.userData.z = UZ0 + 0.12 + (i % 4) * 0.12;
      U.add(s);
      return s;
    });
    // 风机段：离心叶轮（沿 z 的轮子，8 片叶片）+ 电机
    const wheel = new THREE.Group();
    wheel.position.set(segX(3), CY, (UZ0 + UZ1) / 2 - 0.02);
    U.add(wheel);
    cyl(wheel, 0.03, 0.34, [0, 0, 0], MAT.dark, { axis: "z", segments: 12 });
    for (let j = 0; j < 8; j++) {
      const bl = box(wheel, [0.1, 0.012, 0.32], [0, 0, 0], mat("#9aa3a8", { rough: 0.4, metal: 0.4 }));
      bl.geometry = bl.geometry.clone().translate(0.07, 0, 0);
      bl.rotation.z = (j * Math.PI) / 4;
    }
    cyl(U, 0.05, 0.1, [segX(3), CY, UZ0 + 0.07], mat("#5d646a", { rough: 0.5 }), { axis: "z", segments: 16 });
    block(U, [UX1, UB + 0.04, -2.6], [UX1 + 0.12, UT - 0.05, -2.2], mat("#9ea4a8", { rough: 0.5, metal: 0.4 })); // 电控盒（东头）
    for (const x of [UX0 + 0.1, UX1 - 0.1]) for (const z of [UZ0 + 0.08, UZ1 - 0.08]) cyl(U, 0.01, y + 3.05 - UT, [x, (UT + y + 3.05) / 2, z], MAT.steel, { segments: 6 });
    ["表冷段", "电加热段", "加湿段", "风机段"].forEach((t, j) => label(U, t, [segX(j), UB - 0.08, UZ1 + 0.05], "tag tag-dim"));
    const uTag = tag(U, `恒温恒湿直膨机 · <b data-screen="fact${k}"></b>`, [(UX0 + UX1) / 2, UB - 0.42, UZ1 + 0.2]);
    focusable(U, { dir: [0.25, -0.2, 1], dist: 2.6, tag: uTag });
    // 送风管：风机段西头出风 → 往前 → 沿房间中间往西，三个散流器往下送风（颜色按动作变）
    const DH = y + 2.785; // 风管上下面都和机组端板错开几毫米，不同面
    duct(FG, [[UX0, DH, -2.4], [6.6, DH, -2.4], [6.6, DH, 0.1], [1.0, DH, 0.1]], [0.45, 0.3]);
    room.airs = [6.1, 4.2, 2.2].map((dx) => {
      block(FG, [dx - 0.12, y + 2.58, -0.02], [dx + 0.12, DH - 0.15, 0.22], MAT.white);
      block(FG, [dx - 0.28, y + 2.55, -0.18], [dx + 0.28, y + 2.59, 0.38], MAT.dark);
      return air(FG, [dx, y + 2.54, 0.1], { width: 0.45, dir: [0, 0, 1], drop: 1.6, count: 6 });
    });
    // 冷媒管 + 屋面外机
    const xr = XR_F[k], hy = RF + 0.4, ox = XO_F[k], jz = JZ_F[k];
    refrig(FG, [[UX0, y + 2.91, -2.73], [xr, y + 2.91, -2.73], [xr, y + 2.91, -2.92], [xr, hy, -2.92], [xr, hy, jz], [ox, hy, jz], [ox, hy, -1.69]]);
    block(FG, [ox - 0.55, RF, -1.75], [ox + 0.55, RF + 0.04, -1.25], MAT.conc);
    const odu = outdoorUnit(FG, [ox, RF + 0.1, -1.5], { w: 1.0, h: 0.75, d: 0.38 });
    X.running(odu.g, () => true);
    // 后墙：空调控制电箱（门开着）、4G 温湿度
    //   电箱里 W01P + 给它供电的 30W开关电源（11-16 用户：每个 W01P 配一个），再加一个 24V 导轨电源给 4G 温湿度供电（11-06 用户：4G 温湿度除了能效检测用电池款，其他都要 24V 供电）
    //   1F 电箱里再装 FQ12，不另挂箱子（11-06 用户：「不要两个箱子，一个小箱子就够了」）；1F 箱子宽 4 厘米
    //   W01P、30W开关电源都是产品库模型，放大 1.5 倍（W01P 深 86 mm，再大就伸出 0.18 米深的电箱了），机身正中卡在导轨上（导轨 y 0.17～0.2，中线 0.185）
    const first = k === 0, BW = first ? 0.46 : 0.42, PX = first ? [0.095, 0.16] : [0.085, 0.15];
    const box_ = cabinet({ parent: FG, fly: true, at: [9.4, y + 1.0, -2.9], w: BW, h: 0.5, d: 0.18, plate: ["空调控制", "电箱"], name: first ? "1F 电箱（W01P + FQ12）" : `${k + 1}F W01P 电箱`, near: true, rails: [0.17] });
    X.toggle(box_, true);
    const WS = 1.5, WK = 0.001 * WS, RC = 0.185, WX = first ? -0.13 : -0.1, PX30 = WX + 0.07; // W01P、30W开关电源中心 x（相对电箱）
    const WB = RC - 67.5 * WK, PB = RC - 45 * WK; // W01P、30W开关电源底边
    din(box_, "W01P", [WX, WB], { scale: WS, text: first ? "W01P 水机控制器" : "W01P", labelAt: [0.02, 0.29, 0.17] });
    const p30 = din(box_, "30W开关电源", [PX30, PB], { scale: WS, text: "30W开关电源 · 给 W01P 供 24V", labelAt: [0.02, -0.035, 0.12] });
    if (p30.userData.label) p30.userData.label.element.className = "tag tag-dim";
    if (first) din(box_, "FQ12", [0.04, 0.12], { scale: 1.4, text: "FQ12 · 本地闭环（485 → 三层 W01P）", labelAt: [0.06, -0.08, 0.12] });
    psu24(box_.inside, PX);
    // 箱里的线（电箱安装板坐标，产品背面贴导轨 z = 0.012；端子位置是 11-16 对产品库模型打射线量的，同 09 和 14 / 15 / 16）：
    //   24V：30W开关电源顶上 +V（红，x 4.9）、−V（黑，x −4.9），压线片 y 81、进线孔 z 23.5 → W01P 顶上电源插头（两孔前后排：x 3，z 18 / 23，孔底 y 133）：
    //     红线远、走高一层接后孔，黑线近、走低一层接前孔，不交叉（哪个孔是正极待核）；
    //   220V：30W开关电源底下 N（x −4.9）、L（4.9）往下一点，护套线从箱背后进墙（墙里暗敷，不画）；
    //   内机来的 485 通讯线从箱顶进来，沿左边往下、绕到 W01P 底下，从下往上插进底下绿色端子（进线孔 x 3、z 22，底面 y≈12）；W01P 和 FQ12 之间的 485 总线在下面 F_BUS
    {
      const I = box_.inside, top = PB + 81 * WK, wTop = WB + 133 * WK, zP = 0.012 + 23.5 * WK, wx = WX + 3 * WK;
      pipe(I, [[PX30 + 4.9 * WK, top, zP], [PX30 + 4.9 * WK, wTop + 0.026, zP], [wx, wTop + 0.026, zP], [wx, wTop + 0.026, 0.012 + 18 * WK], [wx, wTop, 0.012 + 18 * WK]], 0.0012, "#d8322b");
      pipe(I, [[PX30 - 4.9 * WK, top, zP], [PX30 - 4.9 * WK, wTop + 0.014, zP], [wx, wTop + 0.014, zP], [wx, wTop + 0.014, 0.012 + 23 * WK], [wx, wTop, 0.012 + 23 * WK]], 0.0012, "#1d1f22");
      for (const [dx, col] of [[4.9, "#2f6fd6"], [-4.9, "#2b2d30"]]) pipe(I, [[PX30 + dx * WK, PB + 3.5 * WK, zP], [PX30 + dx * WK, PB - 0.018, zP], [PX30, PB - 0.018, zP]], 0.0012, col);
      pipe(I, [[PX30, PB - 0.018, zP], [PX30, PB - 0.018, -0.02]], 0.0034, SHEATH);
      pipe(I, [[WX - 0.035, 0.5, 0.01], [WX - 0.035, 0.06, 0.01], [wx - 0.002, 0.06, 0.01], [wx - 0.002, 0.06, 0.012 + 22 * WK], [wx - 0.002, WB + 12 * WK, 0.012 + 22 * WK]], 0.004, CABLE);
    }
    wire(FG, [[UX1 + 0.06, UB + 0.04, -2.4], [UX1 + 0.06, y + 2.4, -2.4], [UX1 + 0.06, y + 2.4, -2.95], [9.4 + WX - 0.035, y + 2.4, -2.95], [9.4 + WX - 0.035, y + 1.5, -2.95]]); // 内机电控盒 → 电箱顶 → W01P 底下 485 端子（一根 2 芯通讯线，箱里那段在上面）
    const s = piece("4G温湿度", FG);
    s.position.set(8.3, y + 1.6, -2.92);
    s.add(X.product("4G温湿度", 2));
    s.userData.tag = tag(s, `4G 温湿度 <b data-screen="f4g${k}"></b>`, [0, 0.35, 0]);
    focusable(s, { dir: [0.3, 0.3, 1], dist: 1.1, tag: s.userData.tag });
    // 24V 供电线：电箱里 24V 电源顶上出线 → 箱内往西、出箱 → 贴墙走到 4G 温湿度底下 → 进机身底边正中的白色出线口
    //   画在 4G 温湿度件上，方案里没有它时一起不显示
    {
      const px = 9.4 + (PX[0] + PX[1]) / 2, bx = 9.4 - BW / 2 - 0.03, sx = 8.3, sb = y + 1.675;
      const rel = (pts) => pts.map(([a, b, c]) => [a - 8.3, b - (y + 1.6), c + 2.92]);
      cable(s, rel([[px, y + 1.282, -2.93], [px, y + 1.42, -2.93], [bx, y + 1.42, -2.93], [bx, y + 1.42, -2.975], [sx, y + 1.42, -2.975], [sx, sb - 0.03, -2.975], [sx, sb - 0.03, -2.9], [sx, sb, -2.9]]));
      if (first) label(s, "24V 供电", rel([[(bx + sx) / 2, y + 1.46, -2.97]])[0], "tag tag-dim");
    }
    // 后墙上原来画的线控器删掉（11-06 用户：「这个东西删掉，他就是 F16G」；直膨机这里没有 F16G）
    // 机组一直在运行，不挂「运行 / 停机」变色（那个会复制材质，盘管变蓝、加热管发红就改不到了）
    Object.assign(room, { U, coilM, heatM, drops, steam, wheel, segX, UB, UT, wv: waves(FG, [8.3, y + 1.78, -2.88], { size: 0.32 }), link: link(LINKS, s, F_CLOUD, { color: BLUE, lift: 0.8, dots: 3, speed: 0.5 }) });
  });
  // 485 总线：1F 电箱里 FQ12 底下出线，箱内绕到 1F W01P 底下、从下往上插进 485 端子；往东出箱，沿墙竖着串到 2F、3F 的 W01P 电箱（从电箱东侧进，
  //   箱里沿底下往西走到 W01P 底下，同样插进 485 端子；W01P 哪两位接 FQ12 待核）；FQ12 每次轮询，线上有绿色光点跑过去
  //   W01P 的位置、底边和上面电箱里一样：1F 中心 x 9.27、2F / 3F 9.3，底边比电箱底高 0.084 米；485 端子进线孔在 x +4.5 mm、底面往上 18 mm、离安装板 0.06 米（模型 z 32）
  const F_BUS = (() => {
    const y = FLOORS[0] + FLF, Z = -2.94, yb = y + 1.07, WIN = 0.084 + 12 * 0.0015, ZW = -2.96 + 0.012 + 32 * 0.0015;
    const fq = [[9.44, y + 1.12, Z], [9.44, yb, Z]]; // FQ12 底边 → 往下
    const up = (x, yy) => [[x, yy + 1.07, Z], [x, yy + 1.07, ZW], [x, yy + 1.0 + WIN, ZW]]; // 到 W01P 底下 → 往前 → 往上插进 485 端子
    const in1 = [...fq, ...up(9.27 + 0.006, y)]; // 箱内 → 1F W01P 底下
    wire(FG, in1, 0.004);
    wire(FG, [[9.44, yb, Z], [9.75, yb, Z], [9.75, FLOORS[2] + FLF + 1.25, Z]]);
    return FLOORS.slice(0, 3).map((yy, k) => {
      if (!k) return pulse(FG, curveOf(in1), { color: GREEN, r: 0.012 });
      const Y = yy + FLF, inK = [[9.61, Y + 1.25, Z], [9.58, Y + 1.25, Z], [9.58, Y + 1.07, Z], ...up(9.3 + 0.006, Y)]; // 箱东侧进来 → 往下 → 沿底下往西到 W01P 底下
      wire(FG, [[9.75, Y + 1.25, Z], [9.61, Y + 1.25, Z]]);
      wire(FG, inK, 0.004);
      const pts = [...fq, [9.75, yb, Z], [9.75, Y + 1.25, Z], ...inK];
      return pulse(FG, curveOf(pts), { color: GREEN, r: 0.025 });
    });
  })();
  // 天气：雨 / 雪只下在 F 楼周围（看 F 楼时才有），落到屋面或地面
  const WX = (() => {
    const AREA = [-3, 13, -6, 7], N = 700, top = RF + 6;
    const inFoot = (x, z) => x > -0.2 && x < F1 && z > -3.2 && z < 3;
    const P = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, f: 0 }));
    const spawn = (p, high) => {
      p.x = AREA[0] + Math.random() * (AREA[1] - AREA[0]);
      p.z = AREA[2] + Math.random() * (AREA[3] - AREA[2]);
      p.f = inFoot(p.x, p.z) ? RF + 0.05 : GRADE;
      p.y = high ? top - Math.random() * 1.5 : p.f + Math.random() * (top - p.f);
      p.ph = Math.random() * 6.28;
    };
    P.forEach((p) => spawn(p, false));
    const rPos = new Float32Array(N * 6), sPos = new Float32Array(N * 3);
    const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(rPos, 3)), new THREE.LineBasicMaterial({ color: "#6f8aa6", transparent: true, opacity: 0.7, depthWrite: false }));
    const dot = (() => {
      const T = canvasTex(32, 32);
      T.g.fillStyle = "#fff"; T.g.beginPath(); T.g.arc(16, 16, 13, 0, 7); T.g.fill();
      return T.t;
    })();
    const snow = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(sPos, 3)), new THREE.PointsMaterial({ size: 0.22, map: dot, color: "#ffffff", transparent: true, alphaTest: 0.05, depthWrite: false }));
    for (const o of [rain, snow]) ((o.frustumCulled = false), (o.raycast = () => {}), (o.visible = false), FG.add(o));
    let t = 0;
    return (dt, kind, show) => {
      t += dt;
      rain.visible = show && (kind === "rain" || kind === "drizzle");
      snow.visible = show && kind === "snow";
      if (rain.visible) {
        const heavy = kind === "rain", n = heavy ? N : Math.round(N * 0.4), sp = heavy ? 8 : 3, len = heavy ? 0.3 : 0.12;
        for (let i = 0; i < n; i++) {
          const p = P[i];
          p.y -= sp * dt;
          if (p.y < p.f) spawn(p, true);
          rPos.set([p.x, p.y, p.z, p.x + 0.03, p.y + len, p.z], i * 6);
        }
        rain.geometry.setDrawRange(0, n * 2);
        rain.geometry.attributes.position.needsUpdate = true;
        rain.material.opacity = heavy ? 0.75 : 0.5;
      }
      if (snow.visible) {
        for (let i = 0; i < N; i++) {
          const p = P[i];
          p.y -= 0.6 * dt;
          if (p.y < p.f) spawn(p, true);
          sPos.set([p.x + Math.sin(t * 0.8 + p.ph) * 0.2, p.y, p.z + Math.cos(t * 0.6 + p.ph) * 0.12], i * 3);
        }
        snow.geometry.attributes.position.needsUpdate = true;
      }
    };
  })();
  // 换季：四段跟着亮、送风换颜色，云 ↔ 4G 温湿度飞一次数据，FQ12 下发一轮
  let fFlash = 0, fPoll = 0;
  const applySeason = (announce) => {
    const S = SEASONS[FS.season];
    F_ROOMS.forEach((room) => (room.acts = room.act[FS.season]));
    if (announce) {
      fFlash = 3;
      fPoll = 0;
      const lines = F_ROOMS.map((r) => `${r.name.slice(5)}：${actText(r.acts)}`).join("　");
      say(`<b>${S.name} · 室外 ${S.out}</b>4G 温湿度把读数报上云，FQ12 在现场经 485 下发给三层 W01P：${lines}`, 6, 2);
    }
  };
  applySeason(false);

  // ---------- 演示状态 ----------
  // E 楼场景时钟：1 秒 = 10 分钟，从 08:00 开始；门店 09:00–21:00、办公室 08:30–18:00 按日程开关，机房每 4 小时轮换主用
  const CLK = { t: 8 * 60 };
  const ES = { fault: null };
  let roomLink = 0; // 控制箱 ↔ 飞奕云的光点还要亮几秒
  const lead = () => Math.floor(CLK.t / 240) % 2;
  const cmd = (u, on, why) => {
    if (u.want === on) return;
    u.want = on;
    u.wait = 1.4; // 指令飞到 B25LG 要一会儿，内机才动
    u.flash = 2.6;
    if (why) say(why);
  };
  const busFlash = [0, 0];
  // 3F 机房主备指令：先从飞奕云经 4G 到箱里的 B25LG（光点先飞 0.8 秒），再顺通讯线到内机
  const fqCmd = (k, on, why) => {
    const u = [ROOM.m1, ROOM.m2][k];
    if (u.want === on) return;
    u.want = on;
    u.wait = 1.8;
    busFlash[k] = 1.8;
    roomLink = Math.max(roomLink, 2.0);
    if (why) say(why);
  };
  const shown = (G) => !document.body.classList.contains("campus-overview") && !!G.parent?.visible;
  let prevT = CLK.t, tw = 0;
  onFrame((dt) => {
    tw += dt;
    if ((capT -= dt) <= 0) cap.classList.remove("on");
    // ---- E 楼 ----
    prevT = CLK.t;
    CLK.t = (CLK.t + dt * 10) % 1440;
    const crossed = (m) => (prevT < m && CLK.t >= m) || (prevT > CLK.t && (m >= prevT || m <= CLK.t)); // 这一帧跨过了 m 点
    const eShow = shown(EG);
    const shopOn = CLK.t >= 540 && CLK.t < 1260, offOn = CLK.t >= 510 && CLK.t < 1080;
    cmd(SHOP, shopOn, eShow && (crossed(540) || crossed(1260)) ? `<b>${shopOn ? "09:00 门店营业" : "21:00 门店打烊"}</b>飞奕云按预设日程下发「${shopOn ? "开机 · 26 ℃" : "关机"}」→ 4G → B25LG → 门店风管机` : null);
    cmd(OFFICE, offOn, eShow && (crossed(510) || crossed(1080)) ? `<b>${offOn ? "08:30 上班" : "18:00 下班"}</b>飞奕云按日程下发「${offOn ? "开机 · 26 ℃" : "关机"}」→ 办公室风管机${offOn ? "开" : "关"}` : null);
    if (ES.fault === null) {
      const L = lead();
      const turn = [0, 240, 480, 720, 960, 1200].some((m) => crossed(m));
      fqCmd(L, true, eShow && turn ? `<b>${hhmm(Math.round(CLK.t / 240) * 240)} 主备轮换</b>飞奕云按时下发 → 4G → B25LG：${L + 1}# 开、${2 - L}# 停，运行时间两台摊平` : null);
      fqCmd(1 - L, false);
    }
    for (const u of E_UNITS) {
      if (u.wait > 0 && (u.wait -= dt) <= 0) u.on = u.want;
      if (u.fault) u.on = false;
      u.flash = Math.max(0, u.flash - dt);
      u.tagObj.element.classList.toggle("tag-alarm", u.fault);
      if (u.on) u.odu.rotors.forEach((ro) => (ro.rotation.z += 10 * dt));
      u.air(dt, u.on);
      u.led.material.emissiveIntensity = u.on ? 2 : 0;
      u.led.material.emissive.set(u.fault ? "#e0372b" : "#2fbf71");
      if (u.fault) u.led.material.emissiveIntensity = (tw % 0.6) < 0.3 ? 2 : 0;
      u.wv(dt, eShow ? 1 : 0, camera);
      u.link(dt, eShow && u.flash > 0, camera);
      u.ctrl.set(u.fault ? ["E4", "故障"] : u.on ? ["26℃", "制冷 · 自动风"] : [], u.fault || u.on);
    }
    roomLink = Math.max(0, roomLink - dt);
    ROOM.wv(dt, eShow && ROOM.gwC.userData.s > 0.5 ? 1 : 0, camera);
    ROOM.lnk(dt, eShow && roomLink > 0, camera);
    ROOM.bus.forEach((p, k) => {
      busFlash[k] = Math.max(0, busFlash[k] - dt);
      p(busFlash[k] > 0 ? 1 - busFlash[k] : null);
    });
    // ---- F 楼 ----
    const fShow = shown(FG);
    WX(dt, SEASONS[FS.season].wx, fShow);
    fFlash = Math.max(0, fFlash - dt);
    fPoll = (fPoll + dt) % 4; // FQ12 每 4 秒（场景里）轮询一次三层 W01P
    F_BUS.forEach((p, k) => p(fShow ? (fPoll - k * 0.25 >= 0 && fPoll - k * 0.25 <= 1 ? fPoll - k * 0.25 : null) : null));
    F_ROOMS.forEach((room) => {
      const a = new Set(room.acts);
      const cool = a.has("cool") || a.has("dry"), heat = a.has("heat"), hum = a.has("hum");
      room.coilM.emissiveIntensity += ((cool ? 0.55 : 0) - room.coilM.emissiveIntensity) * (1 - Math.exp(-dt / 0.4));
      room.heatM.emissiveIntensity += ((heat ? 1.6 : 0) - room.heatM.emissiveIntensity) * (1 - Math.exp(-dt / 0.4));
      room.heatM.color.set(heat ? "#c4553a" : "#8d969c");
      room.drops.forEach((d) => {
        const f = (tw * 0.9 + d.userData.ph) % 1;
        d.visible = a.has("dry") || (cool && f < 0.5);
        d.position.y = room.UB + 0.09 - 0.04 * f * f; // 从盘管底边滴到接水盘
        d.scale.setScalar(0.7 + 0.5 * f);
      });
      room.steam.forEach((s) => {
        const f = (tw * 0.45 + s.userData.ph) % 1;
        s.material.opacity = hum ? Math.sin(Math.PI * f) * 0.75 : 0;
        s.visible = hum;
        s.position.set(room.segX(2) + 0.04 - f * 0.32, room.UB + 0.2 + f * 0.1, s.userData.z);
        s.scale.setScalar(0.025 + f * 0.04);
      });
      room.wheel.rotation.z += 14 * dt;
      const rgb = AIR_RGB[mainAct(room.acts)];
      room.airs.forEach((f) => f(dt, true, rgb));
      room.wv(dt, fShow ? 1 : 0, camera);
      room.link(dt, fShow && fFlash > 0, camera);
    });
    LINKS.visible = eShow || fShow;
  });

  // ---------- 演示面板（campus.js 点楼号进入后，右侧面板显示这些） ----------
  const fly = (G, pos, target) => () => X.flyTo(W(G, pos), W(G, target));
  const roomRead = (room, k) => [room.T + 0.15 * Math.sin(tw * 0.7 + k), room.RH + 1.2 * Math.sin(tw * 0.5 + 2 * k)];
  const SEASON_OPS = Object.entries(SEASONS).map(([key, S]) => [S.name, () => ((FS.season = key), applySeason(true)), () => FS.season === key]);
  const HUDS = [
    D.hud,
    {
      id: "E", label: LBL_E, title: "E 楼 · 风管机",
      sys: "照 10 风管机控制：1F 门店、2F 办公室每台风管机端板上挂一台 B25LG（2 芯通讯线并到主板线控通讯端子，和原线控器共存；从内机取电），4G 上飞奕云，按日程开关。3F 机房两台互为备用：机房控制箱里只装一台 B25LG，两根通讯线接两台内机，主备轮换、故障切换由飞奕云经 4G 下发。场景时钟 1 秒 = 10 分钟。",
      ops: [
        ["跳到 08:55 · 看门店到点开机", () => ((CLK.t = 535), fly(EG, [7.4, FLOORS[0] + 2.2, 3.6], [6.0, FLOORS[0] + 2.4, -2.0])())],
        ["跳到 17:55 · 看办公室下班关机", () => ((CLK.t = 1075), fly(EG, [4.6, FLOORS[1] + 2.2, 3.6], [3.4, FLOORS[1] + 2.4, -2.0])())],
        ["跳到 11:55 · 看机房主备轮换", () => ((CLK.t = 715), (ES.fault = null), fly(EG, [4.6, FLOORS[2] + 2.35, 5.2], [4.2, FLOORS[2] + 2.55, -2.2])())],
        ["模拟主用机故障 → 备用接管", () => {
          fly(EG, [4.6, FLOORS[2] + 2.35, 5.2], [4.2, FLOORS[2] + 2.55, -2.2])();
          if (ES.fault !== null) {
            [ROOM.m1, ROOM.m2][ES.fault].fault = false;
            ES.fault = null;
            return say("<b>故障排除</b>回到每 4 小时按时轮换", 4.5, 2);
          }
          const bad = [ROOM.m1, ROOM.m2].findIndex((u) => u.on);
          ES.fault = bad < 0 ? 0 : bad;
          [ROOM.m1, ROOM.m2][ES.fault].fault = true;
          [ROOM.m1, ROOM.m2][ES.fault].want = false;
          fqCmd(1 - ES.fault, true);
          roomLink = 2.6; // 告警经 4G 报上云
          say(`<b>⚠ ${ES.fault + 1}# 风管机故障（E4）</b>B25LG 读到故障码、经 4G 报到飞奕云 → 云端立刻下发开 ${2 - ES.fault}#；告警推到值班手机`, 7, 2);
        }, () => ES.fault !== null],
        ["看 B25LG 怎么挂在内机上", fly(EG, [6.75, FLOORS[0] + 2.75, -1.25], [6.2, FLOORS[0] + 2.85, -1.95])],
        ["看 3F 机房控制箱", () => (X.toggle(ROOM.cab, true), fly(EG, [ROOM.FX, FLOORS[2] + 1.6, -1.4], [ROOM.FX, FLOORS[2] + 1.45, -2.9])())],
      ],
      rows: () => [
        ["场景时钟", hhmm(CLK.t)],
        ["1F 门店（09:00–21:00）", SHOP.on ? "营业 · 开" : "打烊 · 关"],
        ["2F 办公室（08:30–18:00）", OFFICE.on ? "上班 · 开" : "下班 · 关"],
        ["3F 机房", ES.fault !== null ? `${ES.fault + 1}# 故障 · ${2 - ES.fault}# 接管` : `${ROOM.m1.on ? 1 : 2}# 主用 · ${ROOM.m1.on ? 2 : 1}# 备用`],
        ["3F 主备由", "飞奕云（B25LG 4G）"],
      ],
    },
    {
      id: "F", label: LBL_F, title: "F 楼 · 直膨机",
      sys: "照 09 直膨机控制：每层一台风管送风式恒温恒湿直膨机，前面板剖开看四段（表冷 · 电加热 · 加湿 · 风机）；每层电箱里 W01P 一根 485 通讯线接内机电控盒、配一个 30W开关电源供电，箱里另一个 24V 电源给 4G 温湿度供电，温湿度报上云；1F 电箱里 FQ12 本地闭环，485 串三层 W01P。点天气看三间房各自怎么调。",
      ops: [
        SEASON_OPS.slice(0, 2),
        SEASON_OPS.slice(2, 4),
        ...F_ROOMS.map((room, k) => [`看 ${room.name} 的机组四段`, fly(FG, [7.6, FLOORS[k] + 2.2, -0.9], [8.2, FLOORS[k] + 2.8, -2.4])]),
        ["看 1F 电箱（W01P + FQ12）和 4G 温湿度供电", fly(FG, [9.3, FLOORS[0] + 1.97, 1.4], [9.05, FLOORS[0] + 1.55, -2.9])],
      ],
      rows: () => [["室外", `${SEASONS[FS.season].name} · ${SEASONS[FS.season].out}`], ...F_ROOMS.map((room, k) => {
        const [T, RH] = roomRead(room, k);
        return [room.name.slice(5), `${actText(room.acts)} · ${T.toFixed(1)} ℃ / ${RH.toFixed(0)}%`];
      })],
    },
  ];

  // 读数（并进 main.js 的 screens）
  return {
    devices: [...D.devices, ["风管机", 4], ["恒温恒湿直膨机", 3]],
    huds: HUDS,
    screens: (r) => {
      const out = {
        ...D.screens(r),
        eclk: hhmm(CLK.t),
        e1: SHOP.on ? "营业 · 空调开" : "打烊 · 空调关",
        e2: OFFICE.on ? "上班 · 空调开" : "下班 · 空调关",
        e3: ES.fault !== null ? `${ES.fault + 1}# 故障 · ${2 - ES.fault}# 接管` : `${ROOM.m1.on ? 1 : 2}# 主用`,
        eu0: SHOP.on ? "运行 · 26 ℃" : "关机",
        eu1: OFFICE.on ? "运行 · 26 ℃" : "关机",
        em1: ROOM.m1.fault ? "故障 E4" : ROOM.m1.on ? "运行" : "备用",
        em2: ROOM.m2.fault ? "故障 E4" : ROOM.m2.on ? "运行" : "备用",
        eu0b: "4G 在线", eu1b: "4G 在线", em1b: "4G 在线", em2b: "4G 在线",
        efq12: ES.fault !== null ? `${ES.fault + 1}# 故障 · 已切到 ${2 - ES.fault}#` : `每 4 小时轮换 · 下次 ${hhmm((Math.floor(CLK.t / 240) + 1) * 240)}`,
        fout: `${SEASONS[FS.season].name} ${SEASONS[FS.season].out}`,
      };
      F_ROOMS.forEach((room, k) => {
        const [T, RH] = roomRead(room, k);
        out[`ff${k}`] = actText(room.acts);
        out[`fact${k}`] = `${actText(room.acts)} · ${T.toFixed(1)} ℃ / ${RH.toFixed(0)}%`;
        out[`f4g${k}`] = `${T.toFixed(1)} ℃ · ${RH.toFixed(0)}%`;
      });
      return out;
    },
    // 空调电功率估算（教学示意）：D 楼见 bld-d.js；风管机每台 3.5 kW（开着的）；直膨机每台 6 kW
    kw: (r) => D.kw(r) + E_UNITS.filter((u) => u.on).length * 3.5 + 3 * 6,
  };
}
