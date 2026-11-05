// 贴片式温度安装特写（11-05 用户：贴片温度也像热量表那样单独拿一根管子演示）。画在左边的特写窗口里（和 hm-closeup.js 同一个窗口，切换内容）。
// 这根管子：一根冷冻水供水管 DN200，整根包着保温棉（30 mm 橡塑）+ 铝皮保护壳，右头剖开一截看三层；吊架管卡卡在保温外面。
// 和外夹式热量表的区别（11-05 用户）：
//   超声波探头检测期间开口敞着，测完拆了再恢复保温；
//   贴片温度不一样：测温片贴好以后要马上把保温包回去（不包，测温片会被机房的空气影响，读数偏高，冷冻水管还会结露），
//   线从保温接缝引出来接到捆在保温外面的无线节点；测完再把保温打开、取下测温片、擦掉导热膏，保温重新包好、贴铝箔胶带。
// 坐标：这个小场景自己的（米），管子沿 x，管中心 y = 0；测温片装在 +z 那一侧（朝镜头）。动画都用调用方给的 tw(几秒后, 用时, (u) => {})。
import * as THREE from "three";
import { insulation, cleanBand, pasteDab, INS_T, ORIG, OPEN, RESTORED } from "./insulation.js";
import { strapSensor, wirelessNode } from "./thermal-kit.js";
import { polyline, growWire } from "./parts.js";

const R = 0.11; // 管外半径（DN200，外径 219 mm）
const RO = R + INS_T, RJ = RO + 0.0012;
const XA = -2.4, XJ = 0.68, XF = 0.78, XP = 0.9; // 管子左头（伸出画面）、剖开那头：铝皮到这里、保温棉到这里、钢管到这里
const OPEN_X = [-0.11, 0.11], OPEN_L = OPEN_X[1] - OPEN_X[0]; // 要拆开的那一小段保温
const XN = -0.32; // 无线节点捆在开口西边那截保温上
const FLOOR = -0.95, YTOP = 2.2;
const e3 = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;

export const CT_INS = { dur: 15.6, sub: [[0, "管子三层"], [1.6, "贴管子侧面"], [3.4, "拆一小段铝皮"], [4.4, "剥开保温棉"], [5.4, "擦净 · 导热膏"], [7.0, "卡箍压紧测温片"], [8.0, "线从接缝引出"], [8.8, "包回保温棉"], [10.2, "装回铝皮 · 贴胶带"], [11.8, "节点捆在保温外"], [13.4, "自检 7.0 ℃"]] };
export const CT_WAIT = { dur: 5.5, sub: [[0, "检测 7 天"], [1.6, "保温包着、测温片在里面"]] };
export const CT_REM = { dur: 11.6, sub: [[0, "检测结束"], [1.0, "割开胶带、拆铝皮"], [2.2, "剥开保温棉"], [3.2, "取下测温片"], [4.2, "取下节点"], [5.0, "擦掉导热膏"], [6.2, "包回保温棉"], [7.4, "装回铝皮"], [8.6, "贴铝箔胶带"], [9.8, "恢复原样"]] };

export function tempCloseup({ host, tw, environment, envIntensity = 0.55, pipeColor = "#2f7fe0" }) {
  const later = (t, fn) => tw(t, 0.001, (u) => u >= 1 && fn());
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e8ecef");
  scene.environment = environment;
  scene.environmentIntensity = envIntensity;
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9d0d6", 1.05));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1.6, 0.02, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: "#d4d8db", roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, 0.5);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), new THREE.MeshStandardMaterial({ color: "#eef0f1", roughness: 0.95 }));
  wall.position.set(0, 1.2, -0.6);
  scene.add(floor, wall);

  // ---- 钢管 + 剖开那头的端面 ----
  const steel = new THREE.MeshStandardMaterial({ color: pipeColor, roughness: 0.4, metalness: 0.15 });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(polyline([[XA, 0, 0], [XP, 0, 0]]), 40, R, 32, false), steel));
  const face = (x, r0, r1, m, dir = 1) => {
    const g = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), m);
    g.rotation.y = (dir * Math.PI) / 2;
    g.position.x = x;
    scene.add(g);
    return g;
  };
  face(XP, R - 0.007, R, new THREE.MeshStandardMaterial({ color: "#8d959b", roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide }));
  face(XP - 0.001, 0, R - 0.007, new THREE.MeshStandardMaterial({ color: "#1d4f8a", roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide }));
  // ---- 不拆的保温：开口两边的铝皮 + 剖开那截只剩保温棉 ----
  const jackM = new THREE.MeshStandardMaterial({ color: "#c3c9ce", roughness: 0.32, metalness: 0.8 });
  const foamM = new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.95, side: THREE.DoubleSide });
  const shell = (a, b, r, m) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b - a, 48, 1, true).rotateZ(Math.PI / 2), m);
    mesh.position.x = (a + b) / 2;
    scene.add(mesh);
  };
  shell(XA, OPEN_X[0], RJ, jackM);
  shell(OPEN_X[1], XJ, RJ, jackM);
  shell(XJ - 0.01, XF, RO, foamM);
  for (const [x, dir] of [[OPEN_X[0], 1], [OPEN_X[1], -1], [XJ, 1], [XF, 1]]) face(x + dir * 0.0005, R, x === XF ? RO : RJ, foamM, dir);
  const seamM = new THREE.MeshStandardMaterial({ color: "#aeb5ba", roughness: 0.3, metalness: 0.85 });
  for (const x of [-1.6, -0.85, 0.42]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.001, 0.0035, 8, 48).rotateY(Math.PI / 2), seamM);
    ring.position.x = x;
    scene.add(ring);
  }
  const hangM = new THREE.MeshStandardMaterial({ color: "#7d868d", roughness: 0.45, metalness: 0.6 });
  for (const x of [-1.15, 0.55]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, YTOP - RJ), hangM);
    rod.position.set(x, (YTOP + RJ) / 2, 0);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.007, 0.006, 8, 48).rotateY(Math.PI / 2), hangM);
    clamp.position.x = x;
    scene.add(rod, clamp);
  }
  // ---- 能拆开的那一小段保温 ----
  const sleeve = insulation(R, OPEN_L);
  scene.add(sleeve.g);

  // ---- 方位：顶上、底下红，两侧绿 ----
  const basic = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, depthTest: false });
  const RED = basic("#e5484d"), GRN = basic("#22a15a");
  const orient = new THREE.Group();
  for (const [a0, a1, m] of [[60, 120, RED], [240, 300, RED], [150, 210, GRN], [-30, 30, GRN]]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.02, 0.011, 8, 24, THREE.MathUtils.degToRad(a1 - a0)).rotateZ(THREE.MathUtils.degToRad(a0)).rotateY(Math.PI / 2), m);
    arc.renderOrder = 15;
    orient.add(arc);
  }
  orient.visible = false;
  scene.add(orient);

  // ---- 测温片、导热膏、擦净的一圈 ----
  const band = cleanBand(R, 0.08), paste = pasteDab(R, [0.05, 0.026]), p0 = paste.scale.clone();
  scene.add(band, paste);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.012), new THREE.MeshStandardMaterial({ color: "#f1f2ee", roughness: 0.95 }));
  cloth.visible = false;
  scene.add(cloth);
  const sn = strapSensor(R);
  scene.add(sn.g);
  const setStrap = (u) => {
    const e = e3(u);
    sn.g.visible = u > 0.001;
    sn.g.scale.setScalar(1 + 0.7 * (1 - e));
    sn.g.position.z = 0.1 * (1 - e);
  };
  // ---- 无线节点：扎带捆在开口西边那截保温外面 ----
  const node = wirelessNode();
  const nz = RJ + 0.002;
  node.g.position.set(XN, 0.01, nz);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.003, 0.0026, 6, 40).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.6 }));
  tie.position.set(0, -0.01, -nz);
  node.g.add(tie);
  scene.add(node.g);
  const setNode = (u) => {
    const e = e3(u);
    node.g.visible = u > 0.001;
    node.g.position.set(XN, 0.01 + 0.18 * (1 - e), nz + 0.2 * (1 - e));
  };
  // 线：测温片 → 保温棉里 → 从前面的接缝出来（这段先装）；接缝 → 节点底下的接口（节点捆好以后接）
  const so = [sn.out[0], sn.out[1], sn.out[2]], seam = [-0.02, -0.004, RJ + 0.006];
  const po = [XN + node.port[0], 0.01 + node.port[1], nz + node.port[2]];
  const wIn = growWire(scene, [so, [so[0], -0.032, R + 0.012], [-0.012, -0.012, R + 0.016], seam], 0.0035, "#1b1d20", { bend: 0.012 });
  const wOut = growWire(scene, [seam, [-0.05, -0.065, RJ + 0.012], [po[0], -0.065, po[2]], po], 0.0035, "#1b1d20", { bend: 0.02 });
  // 拆下的保温：收在地上（只在开口打开的时候出现）
  const stashF = new THREE.Group(), stashJ = new THREE.Group();
  {
    const LS = OPEN_L - 0.03;
    const fm = new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.95, side: THREE.DoubleSide });
    const jm = new THREE.MeshStandardMaterial({ color: "#c3c9ce", roughness: 0.32, metalness: 0.8, side: THREE.DoubleSide });
    const halfPipe = (r, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, LS, 28, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), m);
    [-1, 1].forEach((k) => {
      const f = halfPipe(RO, fm);
      f.position.set(0.15, FLOOR + 0.002, 0.3 + k * 0.17);
      stashF.add(f);
      const j = halfPipe(RJ, jm);
      j.position.set(0.15, FLOOR + RO + 0.004, 0.3 + k * 0.17);
      j.scale.y = 0.2;
      stashJ.add(j);
    });
    scene.add(stashF, stashJ);
  }

  // ---- 标签 ----
  const LB = [];
  const lab = (text, at, cls = "") => {
    const el = document.createElement("i");
    el.className = `pl ${cls}`;
    el.textContent = text;
    host.appendChild(el);
    const L = { el, v: new THREE.Vector3(...at), on: false };
    LB.push(L);
    return L;
  };
  const T = {
    pipe: lab("冷冻水供水管 · 钢管 DN200", [XF + 0.08, R + 0.06, 0.02], "up"),
    foam: lab("保温棉 30 mm（橡塑）", [(XJ + XF) / 2, -RO - 0.03, 0], "lo"),
    jacket: lab("铝皮保护壳", [XJ - 0.2, RJ + 0.05, 0], "up"),
    top: lab("顶上 ✗ 可能积气", [0, RJ + 0.06, 0], "bad up"),
    bottom: lab("底下 ✗ 容易积水、结露", [0, -RJ - 0.06, 0], "bad lo"),
    side: lab("侧面 ✓ 测温片贴这里", [0, 0.02, RJ + 0.06], "ok"),
    strap: lab("测温片 + 不锈钢卡箍", [0.05, R + 0.05, 0.04], "hl up"),
    inside: lab("测温片包在保温里面", [0, RJ + 0.06, 0], "hl up"),
    seam: lab("线从保温接缝引出", [-0.03, -0.09, RJ + 0.02], "lo"),
    node: lab("无线温度节点（捆在保温外面）", [XN, 0.13, nz + 0.03], "up"),
    read: lab("读数 7.0 ℃ ✓ → LoRa 发给诊断箱", [XN, -0.12, nz + 0.04], "ok lo"),
    stash: lab("拆下的铝皮、保温棉先放一边", [0.15, FLOOR + 0.2, 0.3]),
  };
  const show = (keys, on = true) => keys.forEach((k) => (T[k].on = on));
  const only = (keys) => (LB.forEach((L) => (L.on = false)), show(keys));
  const capEl = document.createElement("div");
  capEl.className = "cu-cap";
  capEl.hidden = true;
  host.appendChild(capEl);
  const say = (t) => ((capEl.textContent = t ?? ""), (capEl.hidden = !t));

  // ---- 镜头 ----
  const VIEWS = {
    over: { pos: [0.15, 0.62, 2.75], target: [-0.2, -0.02, 0] },
    cut: { pos: [1.55, 0.3, 0.85], target: [0.8, 0.0, 0] },
    orient: { pos: [0.85, 0.18, 0.7], target: [0, 0, 0.03] },
    close: { pos: [-0.06, 0.2, 1.12], target: [-0.1, -0.035, 0] },
    test: { pos: [0.35, 0.42, 1.75], target: [-0.18, -0.03, 0.05] },
  };
  let cur = null;
  const aim = (v) => (cam.position.set(...v.pos), cam.lookAt(new THREE.Vector3(...v.target)), (cur = { p: new THREE.Vector3(...v.pos), t: new THREE.Vector3(...v.target) }));
  aim(VIEWS.over);
  function fly(name, t0 = 0, dur = 1.0) {
    const v = VIEWS[name];
    let from = null;
    const P = new THREE.Vector3(...v.pos), Tg = new THREE.Vector3(...v.target);
    return tw(t0, dur, (u) => {
      from ??= { p: cur.p.clone(), t: cur.t.clone() };
      const e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
      const p = from.p.clone().lerp(P, e), t = from.t.clone().lerp(Tg, e);
      cam.position.copy(p);
      cam.lookAt(t);
      cur = { p, t };
    });
  }

  // ---- 状态：orig 客户原来的样子；done 检测期间（测温片装着、保温包回去了，平时显示这个）；restored 测完拆走、保温恢复 ----
  function reset(which) {
    const done = which === "done";
    sleeve.pose(done || which === "restored" ? RESTORED : ORIG);
    band.visible = paste.visible = done;
    band.scale.x = 1;
    paste.scale.copy(p0);
    cloth.visible = orient.visible = false;
    setStrap(done ? 1 : 0);
    setNode(done ? 1 : 0);
    wIn.set(done ? 1 : 0);
    wOut.set(done ? 1 : 0);
    only(done ? ["inside", "seam", "node", "read"] : []);
    say("");
    aim(done ? VIEWS.test : VIEWS.over);
  }
  // 安装：看三层 → 贴哪一面 → 拆开一小段 → 擦净、导热膏 → 卡箍压紧 → 引线 → 包回保温 → 装回铝皮、贴胶带 → 节点捆在保温外 → 自检
  function seqInstall() {
    reset("orig");
    aim(VIEWS.over);
    fly("cut", 0, 1.0);
    later(0.2, () => (say("冷冻水管整根包着保温棉 + 铝皮保护壳（右头剖开看三层）"), show(["pipe", "foam", "jacket"])));
    fly("orient", 1.6, 1.0);
    later(1.9, () => (only(["top", "bottom", "side"]), (orient.visible = true), say("测温片贴管子侧面：顶上可能积气，底下容易积水、结露")));
    fly("close", 3.2, 1.0);
    later(3.4, () => ((orient.visible = false), only([]), say("① 割开一小段铝皮保护壳，拆下来")));
    tw(3.4, 0.9, (u) => sleeve.pose({ jacket: 1 - u }));
    later(4.4, () => (say("② 剥开保温棉，露出管子"), show(["stash"])));
    tw(4.4, 0.9, (u) => sleeve.pose({ foam: 1 - u }));
    later(5.4, () => say("③ 擦净管壁，涂一层导热膏"));
    tw(5.4, 0.8, (u) => {
      band.visible = u > 0.001;
      band.scale.x = Math.max(1e-3, e3(u));
      cloth.visible = u < 1;
      cloth.position.set(Math.sin(u * Math.PI * 6) * 0.03, 0, R + 0.012);
    });
    tw(6.3, 0.5, (u) => ((paste.visible = u > 0.001), paste.scale.copy(p0).multiplyScalar(Math.max(1e-3, e3(u)))));
    later(7.0, () => (say("④ 不锈钢卡箍把测温片压紧在管子侧面"), show(["strap"])));
    tw(7.0, 0.9, setStrap);
    later(8.0, () => (say("⑤ 测温片的线顺着管子，从保温棉的接缝引出来"), show(["strap"], false)));
    tw(8.0, 0.7, wIn.set);
    later(8.8, () => say("⑥ 把保温棉包回去：测温片要包在里面，不然会被室温影响、读数不准，冷冻水管还会结露"));
    tw(8.8, 1.0, (u) => sleeve.pose({ foam: u }));
    later(10.2, () => (say("⑦ 装回铝皮，两头接缝贴铝箔胶带"), show(["stash"], false), show(["inside", "seam"])));
    tw(10.2, 0.8, (u) => sleeve.pose({ jacket: u }));
    tw(11.0, 0.5, (u) => sleeve.pose({ tape: u }));
    fly("test", 11.6, 1.0);
    later(11.8, () => (say("⑧ 无线节点用扎带捆在旁边的保温外面，接上测温片的线"), show(["node"])));
    tw(11.8, 0.9, setNode);
    tw(12.6, 0.7, wOut.set);
    later(13.4, () => (say("自检：读数 7.0 ℃，LoRa 发给诊断箱"), show(["read"])));
    return CT_INS.dur;
  }
  // 检测期间（7 天）：保温包着，测温片在里面一直测；中间透视看一眼里面
  function seqWait() {
    reset("done");
    tw(0.2, 4.8, (u) => say(`检测中 · 第 ${1 + Math.min(6, Math.floor(u * 7))} / 7 天：保温包着，测温片在里面一直测`));
    tw(1.6, 0.6, (u) => sleeve.pose({ see: u }));
    later(1.7, () => T.inside.el.textContent = "测温片包在保温里面（透视示意）");
    tw(4.2, 0.6, (u) => sleeve.pose({ see: 1 - u }));
    later(4.8, () => (T.inside.el.textContent = "测温片包在保温里面"));
    return CT_WAIT.dur;
  }
  // 检测结束：再打开保温 → 取下测温片、节点 → 擦掉导热膏 → 保温包回去、贴胶带
  function seqRemove() {
    reset("done");
    only([]);
    fly("close", 0, 1.0);
    later(0.1, () => say("检测结束：把保温再打开，取下测温片"));
    later(1.0, () => say("① 割开铝箔胶带，拆下铝皮"));
    tw(1.0, 0.4, (u) => sleeve.pose({ tape: 1 - u }));
    tw(1.3, 0.8, (u) => sleeve.pose({ jacket: 1 - u }));
    later(2.2, () => (say("② 剥开保温棉"), show(["stash"])));
    tw(2.2, 0.8, (u) => sleeve.pose({ foam: 1 - u }));
    later(3.2, () => say("③ 松开卡箍，取下测温片"));
    tw(3.2, 0.5, (u) => wIn.set(1 - u));
    tw(3.4, 0.8, (u) => setStrap(1 - u));
    later(4.2, () => say("④ 剪断扎带，取下无线节点"));
    tw(4.2, 0.4, (u) => wOut.set(1 - u));
    tw(4.4, 0.7, (u) => setNode(1 - u));
    later(5.0, () => say("⑤ 擦掉管壁上的导热膏"));
    tw(5.0, 0.9, (u) => {
      paste.scale.copy(p0).multiplyScalar(Math.max(1e-3, 1 - e3(u)));
      paste.visible = u < 1;
      cloth.visible = u < 1;
      cloth.position.set(Math.sin(u * Math.PI * 5) * 0.03, 0, R + 0.012);
    });
    later(6.2, () => say("⑥ 保温棉包回去"));
    tw(6.2, 0.9, (u) => sleeve.pose({ foam: u }));
    later(7.0, () => (band.visible = false));
    later(7.4, () => (say("⑦ 装回铝皮保护壳"), show(["stash"], false)));
    tw(7.4, 0.9, (u) => sleeve.pose({ jacket: u }));
    later(8.6, () => say("⑧ 两头接缝重新贴铝箔胶带（不留缝，防结露）"));
    tw(8.6, 0.6, (u) => sleeve.pose({ tape: u }));
    fly("over", 9.6, 1.2);
    later(9.8, () => say("保温恢复原样，测温片、节点装箱带走"));
    return CT_REM.dur;
  }
  const tv = new THREE.Vector3();
  function placeLabels(rect, on = true) {
    stashF.visible = sleeve.state.foam < 0.5;
    stashJ.visible = sleeve.state.jacket < 0.5;
    T.stash.el.dataset.hide = stashF.visible || stashJ.visible ? "" : "1";
    T.inside.el.dataset.hide = sleeve.state.foam > 0.5 && sn.g.visible ? "" : "1";
    for (const L of LB) {
      const vis = on && L.on && !!L.el.textContent && !L.el.dataset.hide;
      if (!vis) {
        if (L.el.style.display !== "none") L.el.style.display = "none";
        continue;
      }
      tv.copy(L.v).project(cam);
      if (tv.z > 1) {
        L.el.style.display = "none";
        continue;
      }
      L.el.style.display = "";
      L.el.style.left = `${(((tv.x + 1) / 2) * rect.width).toFixed(0)}px`;
      L.el.style.top = `${(((1 - tv.y) / 2) * rect.height).toFixed(0)}px`;
    }
  }
  reset("done");
  // 窗口切到别的内容时，这边的标签、字幕都收起来
  const hideAll = () => (LB.forEach((L) => (L.el.style.display = "none")), (capEl.hidden = true));
  return { scene, cam, reset, seqInstall, seqWait, seqRemove, placeLabels, hideAll, say, fly };
}
