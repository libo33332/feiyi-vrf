// 2026-11-10 从 04 水泵控制复制到 01（方案库第 3、4、7 条：每台变频器柜门外一个转换开关；第 4 条主机柜门触摸屏），01 自己的副本，改了不影响 04。
// 水泵控制系统的现场控制件（2026-11-06 用户：「最大程度上去进行水泵控制系统的还原，缺什么就加什么」）：
// ① pumpStation：水泵柜门上每台泵一套操作单元（工程师：「泵的柜子外面是机械的，每个泵都有一个切换的」）——
//    铭牌、运行 / 故障指示灯、手动 / 停止 / 自动三位转换开关（凸轮开关）、启动 / 停止按钮；
// ② hmiDoor：冷水机组控制柜门上的触摸屏（工程师：「主机有触屏的操控切换本地 / 远程」；11-06 用户：主机参考 08 能效检测的建模，触控板装在电箱柜门上），屏上切本地 / 远程，显示由谁在控；
// 单位米；各件的正面朝局部 +z。
import { THREE } from "./kit/exhibit-kit.js";
import { block, cyl, mat } from "./kit/equipment.js";

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

// 画布贴图平面：draw(ctx, 宽像素, 高像素)；redraw 重画
function canvasPlane(w, h, px, draw, { basic = false } = {}) {
  const cv = document.createElement("canvas");
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const material = basic
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  const ctx = cv.getContext("2d");
  const redraw = (fn = draw) => (fn(ctx, cv.width, cv.height), (tex.needsUpdate = true));
  redraw();
  return { mesh, redraw };
}
const lit = (color) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.3), emissive: color, emissiveIntensity: 0, roughness: 0.35 });

// ---------- ① 水泵柜门操作单元（200 × 300 毫米面板，正面朝 +z） ----------
// 转换开关三个位置：hand 手动（指向左上）、stop 停止（朝上）、auto 自动（指向右上）
export const SA_ANGLE = { hand: Math.PI / 4, stop: 0, auto: -Math.PI / 4 };
export const SA_NAME = { hand: "手动", stop: "停止", auto: "自动" };
export function pumpStation(parent, [x, y, z], name) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const W = 0.2, H = 0.3;
  block(g, [-W / 2, -H / 2, 0], [W / 2, H / 2, 0.004], mat("#3a3f44", { rough: 0.5 }));
  // 面板上的字：顶部铭牌（泵名）、灯和开关、按钮的标注
  const P = (px, py) => [((px + W / 2) / W) * 256, ((H / 2 - py) / H) * 384];
  const face = canvasPlane(W, H, 256, (c, cw, ch) => {
    c.fillStyle = "#3a3f44";
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = "#1f4f8f";
    c.fillRect(10, 8, cw - 20, 44);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `bold 25px ${FONT}`;
    c.fillText(name, cw / 2, 31);
    c.font = `20px ${FONT}`;
    for (const [t, px, py] of [["运行", -0.045, 0.055], ["故障", 0.045, 0.055], ["启动", -0.045, -0.118], ["停止", 0.045, -0.118]]) c.fillText(t, ...P(px, py));
    // 转换开关三个挡位的字：小一号、黄色，和指示灯的字分开
    c.font = `17px ${FONT}`;
    c.fillStyle = "#f2d36b";
    for (const [t, px, py] of [["手动", -0.06, 0.022], ["停止", 0, 0.036], ["自动", 0.06, 0.022]]) c.fillText(t, ...P(px, py));
    c.fillStyle = "#fff";
    c.font = `16px ${FONT}`;
    c.fillStyle = "#b9c3cc";
    c.fillText("转换开关 SA", ...P(0, -0.042));
  });
  face.mesh.position.z = 0.0045;
  g.add(face.mesh);
  const RING = mat("#9ea4a8", { rough: 0.4, metal: 0.3 });
  // 指示灯：运行（绿）、故障（黄）
  const lamp = (px, color) => {
    cyl(g, 0.017, 0.008, [px, 0.083, 0.008], RING, { axis: "z", segments: 22 });
    return cyl(g, 0.013, 0.012, [px, 0.083, 0.014], lit(color), { axis: "z", segments: 22 });
  };
  const run = lamp(-0.045, "#37d26b"), fault = lamp(0.045, "#f2b632");
  // 三位转换开关：黑色底座 + 可转的手柄（白色指示线）
  cyl(g, 0.026, 0.008, [0, 0, 0.008], mat("#1d2023", { rough: 0.4 }), { axis: "z", segments: 28 });
  const lever = new THREE.Group();
  lever.position.set(0, 0, 0.012);
  g.add(lever);
  block(lever, [-0.008, -0.026, 0], [0.008, 0.026, 0.016], mat("#24282b", { rough: 0.4 }));
  block(lever, [-0.0025, 0.008, 0.016], [0.0025, 0.024, 0.0168], mat("#f4f4f0", { rough: 0.4 }));
  // 启动（绿）/ 停止（红）按钮
  const button = (px, color) => {
    cyl(g, 0.02, 0.008, [px, -0.085, 0.008], RING, { axis: "z", segments: 22 });
    return cyl(g, 0.016, 0.014, [px, -0.085, 0.015], new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), { axis: "z", segments: 22 });
  };
  const start = button(-0.045, "#2fb35a"), stop = button(0.045, "#d8322b");
  const rec = { g, lever, run, fault, start, stop, sa: "auto", angle: SA_ANGLE.auto, press: 0, pressed: null };
  lever.rotation.z = rec.angle;
  // 01 方案库加的（11-10）：set(u) 直接把手柄摆到「手动（本地）」u = 0 和「自动（远程 / 飞奕）」u = 1 之间，运行灯常亮
  rec.set = (u) => {
    rec.angle = SA_ANGLE.hand + (SA_ANGLE.auto - SA_ANGLE.hand) * Math.max(0, Math.min(1, u));
    lever.rotation.z = rec.angle;
    rec.sa = u >= 0.5 ? "auto" : "hand";
  };
  // 每帧：手柄转到目标挡位，指示灯按状态亮灭；按下的按钮往里缩一下
  rec.update = (dt, { running, alarm = false }) => {
    rec.angle += (SA_ANGLE[rec.sa] - rec.angle) * (1 - Math.exp(-dt / 0.08));
    lever.rotation.z = rec.angle;
    run.material.emissiveIntensity = running ? 1.8 : 0;
    fault.material.emissiveIntensity = alarm ? 1.8 : 0;
    if (rec.press > 0) rec.press -= dt;
    for (const b of [start, stop]) b.position.z = 0.015 - (b === rec.pressed && rec.press > 0 ? 0.006 : 0);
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
