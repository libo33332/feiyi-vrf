// 2026-11-10 从 04 水泵控制复制到 01（方案库第 3、4、7 条：每台变频器柜门外一个转换开关；第 4 条主机柜门触摸屏），01 自己的副本，改了不影响 04。
// 水泵控制系统的现场控制件（2026-11-06 用户：「最大程度上去进行水泵控制系统的还原，缺什么就加什么」）：
// ① pumpStation：水泵柜门上每台泵一套操作单元（工程师：「泵的柜子外面是机械的，每个泵都有一个切换的」）——
//    铭牌、本地 / 飞奕旋钮、工频 / 变频旋钮、启动 / 停止按钮、运行 / 故障指示灯（11-13 照现场照片和 FQ24 接线图改）；
// ② hmiDoor：冷水机组控制柜门上的触摸屏（工程师：「主机有触屏的操控切换本地 / 远程」；11-06 用户：主机参考 08 能效检测的建模，触控板装在电箱柜门上），屏上切本地 / 远程，显示由谁在控；
// 单位米；各件的正面朝局部 +z。
import { THREE } from "./kit/exhibit-kit.js";
import { block, cyl, mat } from "./kit/equipment.js";

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

// 画布贴图平面：draw(ctx, 宽像素, 高像素)；redraw 重画
//   clear：画布不涂底色，只显示画上去的东西（透明的地方 alphaTest 直接丢掉，不写深度、不挡后面，贴在门上也不会多出一块板子）
function canvasPlane(w, h, px, draw, { basic = false, clear = false } = {}) {
  const cv = document.createElement("canvas");
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const material = basic
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(clear ? { transparent: true, alphaTest: 0.04 } : {}) });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  const ctx = cv.getContext("2d");
  const redraw = (fn = draw) => (fn(ctx, cv.width, cv.height), (tex.needsUpdate = true));
  redraw();
  return { mesh, redraw };
}
const lit = (color) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.3), emissive: color, emissiveIntensity: 0, roughness: 0.35 });

// ---------- ① 水泵柜门操作单元（200 × 300 毫米，正面朝 +z） ----------
// 2026-11-13 用户给了现场柜门照片和 FQ24 接线图（「两台工 / 变频切换一拖一控制箱」）：「原有场景的电表箱按钮参考这个来」。每台泵一组，从上到下：
//   绿底铭牌 → 「本地 / 飞奕」旋钮（接 FQ24，本地 = 柜门按钮说了算、飞奕 = 交给 FQ24）、「工频 / 变频」旋钮（接 FQ24 的旋钮插板）
//   → 启动（绿）/ 停止（红）按钮（接 FQ24 的启停插板）→ 运行（绿）/ 故障（红）指示灯。白底黑字小标牌在每个件上方（照片的样子）。
// 调用方式和原来一样（main.js 4# 柜门、plans/a7.js 变频柜门在用）：set(u) 把「本地 / 飞奕」摆到 0 本地～1 飞奕；update(dt, { running, alarm })；
//   sa 还是 "hand" | "stop" | "auto"（hand = 本地、auto = 飞奕，stop 摆在正中）。新加：setVf(u) 摆「工频 / 变频」（0 工频、1 变频，默认变频）；
//   pins：柜里接线用的接点（这块面板的局部坐标，门板背面 z = -0.024；门外表面在 z = 0）：sa / vf / start / stop。
export const SA_ANGLE = { hand: Math.PI / 4, stop: 0, auto: -Math.PI / 4 };
export const SA_NAME = { hand: "本地", stop: "停止", auto: "飞奕" };
export function pumpStation(parent, [x, y, z], name) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const W = 0.2, H = 0.3;
  const R1 = 0.052, R2 = -0.03, R3 = -0.105, XL = -0.048, XR = 0.048; // 三排件的 y、左右两列的 x
  // 面板：不画底板（2026-11-16 用户：「这块把透明的边框去掉，只留标签，名称和按钮，不要边框的样式」），画布透明，只画铭牌、小标牌和挡位字，
  //   件直接装在门上（照片里就是这样）。原来整块涂门色，门上看得出一块有边的板子
  const P = (px, py) => [((px + W / 2) / W) * 256, ((H / 2 - py) / H) * 384];
  const face = canvasPlane(W, H, 256, (c, cw) => {
    c.fillStyle = "#1f9a50"; // 绿底白字铭牌（照片「烹饪间排风扇开关」那样）
    c.fillRect(14, 6, cw - 28, 52);
    c.fillStyle = "#fff";
    c.fillRect(14, 50, cw - 28, 3);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `bold 26px ${FONT}`;
    c.fillText(name, cw / 2, 29);
    // 每个件上方一块白底黑字小标牌
    c.font = `bold 15px ${FONT}`;
    for (const [t, px, py] of [["本地/飞奕", XL, R1 + 0.033], ["工频/变频", XR, R1 + 0.033], ["启动", XL, R2 + 0.03], ["停止", XR, R2 + 0.03], ["运行", XL, R3 + 0.028], ["故障", XR, R3 + 0.028]]) {
      const [cx, cy] = P(px, py);
      c.fillStyle = "#f7f7f4";
      c.fillRect(cx - 34, cy - 10, 68, 20);
      c.strokeStyle = "#9aa0a4";
      c.lineWidth = 1;
      c.strokeRect(cx - 34, cy - 10, 68, 20);
      c.fillStyle = "#1d2023";
      c.fillText(t, cx, cy + 1);
    }
    // 「工频 / 变频」旋钮底下的黄色弯箭头挡位牌（照片里第二个旋钮的样子）；两个旋钮的挡位字
    c.font = `13px ${FONT}`;
    c.fillStyle = "#3a3f44";
    for (const [t, px, py] of [["本地", XL - 0.03, R1 - 0.028], ["飞奕", XL + 0.03, R1 - 0.028], ["工频", XR - 0.03, R1 - 0.028], ["变频", XR + 0.03, R1 - 0.028]]) c.fillText(t, ...P(px, py));
  }, { clear: true });
  face.mesh.position.z = 0.0015;
  g.add(face.mesh);
  const RING = mat("#9ea4a8", { rough: 0.4, metal: 0.3 });
  // 旋钮（凸轮开关）：银圈 + 黑底座 + 可转的黑手柄（白色指示线）；yellow：底座外面加一圈黄色挡位牌
  const knob = (px, yellow) => {
    if (yellow) cyl(g, 0.026, 0.003, [px, R1, 0.003], mat("#f2c21b", { rough: 0.5 }), { axis: "z", segments: 28 });
    cyl(g, 0.02, 0.006, [px, R1, 0.006], RING, { axis: "z", segments: 24 });
    cyl(g, 0.016, 0.008, [px, R1, 0.01], mat("#1d2023", { rough: 0.4 }), { axis: "z", segments: 24 });
    const lever = new THREE.Group();
    lever.position.set(px, R1, 0.014);
    g.add(lever);
    block(lever, [-0.006, -0.017, 0], [0.006, 0.017, 0.014], mat("#24282b", { rough: 0.4 }));
    block(lever, [-0.0018, 0.004, 0.014], [0.0018, 0.016, 0.0148], mat("#f4f4f0", { rough: 0.4 }));
    return lever;
  };
  const lever = knob(XL, false), vfLever = knob(XR, true);
  // 启动（绿）/ 停止（红）平头按钮
  const button = (px, color) => {
    cyl(g, 0.018, 0.006, [px, R2, 0.006], RING, { axis: "z", segments: 22 });
    return cyl(g, 0.014, 0.012, [px, R2, 0.012], new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), { axis: "z", segments: 22 });
  };
  const start = button(XL, "#2fb35a"), stop = button(XR, "#d8322b");
  // 运行（绿）/ 故障（红）指示灯：圆头大灯（照片最下一排）
  const lamp = (px, color) => {
    cyl(g, 0.019, 0.006, [px, R3, 0.006], RING, { axis: "z", segments: 22 });
    return cyl(g, 0.016, 0.014, [px, R3, 0.013], lit(color), { axis: "z", segments: 22 });
  };
  const run = lamp(XL, "#37d26b"), fault = lamp(XR, "#e8392b");
  // 门背面：每个旋钮、按钮、指示灯后面一只触点块（真实按钮都是前面一个头、门后面卡一块触点），接线接在触点块后面的螺钉上（11-13 用户：门上的接线没体现出来）。
  //   门板 0.02 厚：这块面板 z = 0 是门外表面，门里面在 z = −0.02，触点块从 −0.02 伸到 −0.046，螺钉在 −0.047
  //   11-15（用户：门背面的接线「表现的形式比较差」）：触点块做成真的样子——贴着门板一圈深灰的卡座，后面卡一块带颜色的触点（常开绿、常闭红，指示灯是白色灯座），
  //   外形尺寸、螺钉位置、pins 都没变（a3.js / fq24-ctl.js 的线照旧接在螺钉上）
  const CH = mat("#3a3f44", { rough: 0.5 }), CS = mat("#b9a26a", { rough: 0.35, metal: 0.7 });
  const CM = { no: mat("#2f9e57", { rough: 0.5 }), nc: mat("#cf3a32", { rough: 0.5 }), lamp: mat("#e6e7e3", { rough: 0.5 }) };
  for (const [px, py, kind] of [[XL, R1, "no"], [XR, R1, "no"], [XL, R2, "no"], [XR, R2, "nc"], [XL, R3, "lamp"], [XR, R3, "lamp"]]) {
    block(g, [px - 0.012, py - 0.016, -0.03], [px + 0.012, py + 0.016, -0.02], CH); // 卡座
    block(g, [px - 0.0105, py - 0.0145, -0.046], [px + 0.0105, py + 0.0145, -0.03], CM[kind]); // 触点
    for (const dy of [-0.008, 0.008]) cyl(g, 0.0028, 0.002, [px, py + dy, -0.047], CS, { axis: "z", segments: 10 });
  }
  const BACK = -0.047;
  const pins = { sa: [XL, R1, BACK], vf: [XR, R1, BACK], start: [XL, R2, BACK], stop: [XR, R2, BACK] };
  const rec = { g, lever, vfLever, run, fault, start, stop, pins, sa: "auto", angle: SA_ANGLE.auto, vf: 1, press: 0, pressed: null };
  lever.rotation.z = rec.angle;
  vfLever.rotation.z = SA_ANGLE.auto;
  // 01 方案库加的（11-10）：set(u) 直接把「本地 / 飞奕」摆到 本地 u = 0 和 飞奕 u = 1 之间，运行灯常亮
  rec.set = (u) => {
    rec.angle = SA_ANGLE.hand + (SA_ANGLE.auto - SA_ANGLE.hand) * Math.max(0, Math.min(1, u));
    lever.rotation.z = rec.angle;
    rec.sa = u >= 0.5 ? "auto" : "hand";
  };
  rec.setVf = (u) => {
    rec.vf = Math.max(0, Math.min(1, u));
    vfLever.rotation.z = SA_ANGLE.hand + (SA_ANGLE.auto - SA_ANGLE.hand) * rec.vf;
  };
  // 每帧：手柄转到目标挡位，指示灯按状态亮灭；按下的按钮往里缩一下
  rec.update = (dt, { running, alarm = false }) => {
    rec.angle += (SA_ANGLE[rec.sa] - rec.angle) * (1 - Math.exp(-dt / 0.08));
    lever.rotation.z = rec.angle;
    run.material.emissiveIntensity = running ? 1.8 : 0;
    fault.material.emissiveIntensity = alarm ? 1.8 : 0;
    if (rec.press > 0) rec.press -= dt;
    for (const b of [start, stop]) b.position.z = 0.012 - (b === rec.pressed && rec.press > 0 ? 0.005 : 0);
  };
  return rec;
}

// ---------- ② 冷机控制柜门：合页、门锁、触摸屏（屏 300 × 191 毫米，黑色边框）、急停按钮 ----------
// 作为 cabinet() 的 decorate 用：hmiDoor(pivot, { w, h, ux, side })，坐标是门板坐标（门外表面 z = 0.02）。
// 返回 { screen（屏幕网格，点它切本地 / 远程）, set(state) }；state = { n, run, mode: "local" | "remote", who, whoColor, note }
export function hmiDoor(pivot, { h, ux, side = 1 }) {
  const HX = side > 0 ? ux(0) - 0.004 : ux(1) + 0.004, FREE = (f) => ux(side > 0 ? 1 - f : f);
  const STEEL = mat("#8d949a", { rough: 0.35, metal: 0.6 }), DARK = mat("#2b2f33", { rough: 0.45 });
  for (const y of [h * 0.18, h * 0.82]) cyl(pivot, 0.006, 0.05, [HX, y, 0.012], STEEL, { segments: 12 }); // 合页
  cyl(pivot, 0.012, 0.006, [FREE(0.08), h * 0.5, 0.023], DARK, { axis: "z", segments: 20 }); // 门锁 + 把手
  block(pivot, [FREE(0.08) - 0.004, h * 0.5 - 0.033, 0.026], [FREE(0.08) + 0.004, h * 0.5 + 0.009, 0.034], DARK);
  const cx = ux(0.46), cy = h * 0.6;
  block(pivot, [cx - 0.162, cy - 0.108, 0.02], [cx + 0.162, cy + 0.108, 0.026], mat("#16191c", { rough: 0.4 })); // 屏幕黑边
  // 急停按钮：黄色底座 + 红色蘑菇头
  cyl(pivot, 0.026, 0.006, [cx, h * 0.14, 0.023], mat("#e8c22a", { rough: 0.45 }), { axis: "z", segments: 24 });
  cyl(pivot, 0.011, 0.016, [cx, h * 0.14, 0.034], mat("#3a3f44", { rough: 0.4 }), { axis: "z", segments: 16 });
  cyl(pivot, 0.019, 0.012, [cx, h * 0.14, 0.048], mat("#d8322b", { rough: 0.4 }), { axis: "z", segments: 24 });
  let state = null;
  const scr = canvasPlane(0.3, 0.191, 660, () => {}, { basic: true });
  scr.mesh.position.set(cx, cy, 0.0266);
  pivot.add(scr.mesh);
  const draw = (c, cw, ch) => {
    const S = state;
    c.fillStyle = "#0f1d33";
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = "#1c3a66";
    c.fillRect(0, 0, cw, 46);
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.font = `bold 24px ${FONT}`;
    c.textAlign = "left";
    c.fillText(`${S.n}# 离心式冷水机组`, 16, 24);
    c.textAlign = "right";
    c.font = `20px ${FONT}`;
    c.fillStyle = S.run ? "#5df59a" : "#9aa6b5";
    c.fillText(S.run ? "● 运行" : "● 停机", cw - 16, 24);
    // 左：读数
    c.textAlign = "left";
    const rows = [["冷冻出水", S.run ? "7.0 ℃" : "11.6 ℃"], ["冷冻回水", S.run ? "12.0 ℃" : "11.8 ℃"], ["冷却进水", S.run ? "31.5 ℃" : "29.0 ℃"], ["负载电流", S.run ? "68 %" : "0 %"]];
    rows.forEach(([k, v], i) => {
      c.font = `19px ${FONT}`;
      c.fillStyle = "#8fb3e6";
      c.fillText(k, 18, 80 + i * 40);
      c.font = `bold 21px ${FONT}`;
      c.fillStyle = "#fff";
      c.fillText(v, 120, 80 + i * 40);
    });
    // 右：控制方式（本地 / 远程两个大按钮）+ 当前听谁的
    const bx = 330, bw = 150, by = 62, bh = 64;
    c.font = `18px ${FONT}`;
    c.fillStyle = "#8fb3e6";
    c.fillText("控制方式（点屏切换）", bx, by - 4);
    [["local", "本地"], ["remote", "远程"]].forEach(([k, t], i) => {
      const on = S.mode === k, X0 = bx + i * (bw + 12);
      c.fillStyle = on ? (k === "local" ? "#1f9a55" : "#2a62e6") : "#22324d";
      c.fillRect(X0, by + 8, bw, bh);
      c.strokeStyle = on ? "#ffffff" : "#3d5478";
      c.lineWidth = 2;
      c.strokeRect(X0 + 1, by + 9, bw - 2, bh - 2);
      c.fillStyle = on ? "#fff" : "#7f92b3";
      c.font = `bold 28px ${FONT}`;
      c.textAlign = "center";
      c.fillText(t, X0 + bw / 2, by + 8 + bh / 2);
      c.textAlign = "left";
    });
    c.font = `18px ${FONT}`;
    c.fillStyle = "#8fb3e6";
    c.fillText("现在听谁的", bx, 178);
    c.font = `bold 21px ${FONT}`;
    c.fillStyle = S.whoColor ?? "#fff";
    c.fillText(S.who, bx, 210);
    if (S.note) {
      c.font = `16px ${FONT}`;
      c.fillStyle = "#9fb3d6";
      c.fillText(S.note, bx, 240);
    }
    // 底部页签（装饰）
    c.fillStyle = "#162a4a";
    c.fillRect(0, ch - 44, cw, 44);
    c.font = `18px ${FONT}`;
    c.textAlign = "center";
    ["主页", "报警", "设定", "历史曲线", "维护"].forEach((t, i) => {
      c.fillStyle = i ? "#7f92b3" : "#ffffff";
      c.fillText(t, (cw / 5) * (i + 0.5), ch - 22);
    });
  };
  return {
    screen: scr.mesh,
    set(next) {
      const key = JSON.stringify(next);
      if (key === state?.key) return;
      state = { ...next, key };
      scr.redraw(draw);
    },
  };
}
