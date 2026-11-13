// 方案库共用的小零件（2026-11-12 从 01 的 plans/a7-parts.js 复制过来，04 自己的一份；原来是 01 序号 3、7 用的，01-2 号窗口 2026-11-09 写）：变频器液晶小屏、柜门控制源旋钮、电缆桥架、原有启动柜门面板、柜内电源和端子排。
// 都是场景里的配套件（不是飞奕产品），飞奕产品一律用产品库模型（X.product / din）。画法照 08 的 chiller-panels.js（Parts 合并网格）。
import { THREE } from '../kit/exhibit-kit.js';
import { Parts, led, decal, FONT } from '../parts.js';

// 液晶小屏：画布贴图，set(大字, 单位) 重画（数字不变不重画）
export function lcd(parent, w, h, at, { bg = '#0b2417', fg = '#86ffa8' } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = Math.round((256 * h) / w);
  const c = cv.getContext('2d');
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.position.set(...at);
  parent.add(mesh);
  let last = null;
  const set = (big, unit = 'Hz') => {
    const key = `${big}|${unit}`;
    if (key === last) return;
    last = key;
    c.fillStyle = bg;
    c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = fg;
    c.textBaseline = 'middle';
    c.textAlign = 'right';
    c.font = `bold ${cv.height * 0.62}px Menlo, Consolas, monospace`;
    c.fillText(big, cv.width * 0.78, cv.height * 0.54);
    c.textAlign = 'left';
    c.font = `bold ${cv.height * 0.34}px ${FONT}`;
    c.fillText(unit, cv.width * 0.8, cv.height * 0.62);
    map.needsUpdate = true;
  };
  set('0.00');
  return Object.assign(set, { mesh });
}

// 柜门上的旋钮（正面朝 +z，贴在门外面 z = 0.02）：白色底座 + 黑色旋钮 + 上方一块小铭牌「标题 / 左档 · 右档」。返回 set(u)：0 在左档、1 在右档
export function selector(parent, [x, y], { title, left = '本地', right = '远程', z = 0.02 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const P = new Parts();
  P.cyl([0, 0, 0.004], 0.03, 0.008, '#e9ebec', { axis: 'z', seg: 28 });
  P.cyl([0, 0, 0.0085], 0.024, 0.001, '#c9cdd0', { axis: 'z', seg: 28, kind: 'metal' });
  P.build(g);
  const knob = new THREE.Group();
  knob.position.z = 0.009;
  g.add(knob);
  const K = new Parts();
  K.cyl([0, 0, 0.008], 0.018, 0.016, '#1d1f22', { axis: 'z', seg: 24 });
  K.box([0, 0.004, 0.019], [0.009, 0.034, 0.008], '#1d1f22');
  K.box([0, 0.014, 0.0232], [0.003, 0.012, 0.0008], '#f4f4f4');
  K.build(knob);
  decal(g, 0.12, 0.05, [0, 0.062, 0.0012], (c, W, H) => {
    c.fillStyle = '#f2f4f5';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#8a9095';
    c.lineWidth = 3;
    c.strokeRect(2, 2, W - 4, H - 4);
    c.fillStyle = '#2a3036';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `bold ${H * 0.36}px ${FONT}`;
    c.fillText(title, W / 2, H * 0.32);
    c.font = `${H * 0.3}px ${FONT}`;
    c.fillText(`${left}  ·  ${right}`, W / 2, H * 0.74);
  }, { px: 256 });
  const set = (u) => (knob.rotation.z = THREE.MathUtils.lerp(Math.PI / 4, -Math.PI / 4, Math.max(0, Math.min(1, u))));
  set(0);
  return Object.assign(set, { g });
}

// 指示灯（圆，贴门外面）：返回 set(亮度 0～1)
export const lamp = (parent, [x, y], color, z = 0.021) => led(parent, [x, y, z], color, { size: [0.026, 0.026], round: true });

// 电缆桥架（槽式，钢板）：沿 x 或 z 走，底板 + 两侧挡板 + 往上到顶板的吊杆
export function tray(parent, { axis = 'x', from, to, y, at, width = 0.2, ceil = 3.98, step = 1.5 }) {
  const P = new Parts(), C = '#a3aaaf', a0 = Math.min(from, to), a1 = Math.max(from, to), w0 = at - width / 2, w1 = at + width / 2;
  const B = (u0, u1, y0, y1, v0, v1) => (axis === 'x' ? P.block([u0, y0, v0], [u1, y1, v1], C, 'metal') : P.block([v0, y0, u0], [v1, y1, u1], C, 'metal'));
  B(a0, a1, y - 0.006, y, w0, w1);
  B(a0, a1, y, y + 0.06, w0 - 0.003, w0 + 0.003);
  B(a0, a1, y, y + 0.06, w1 - 0.003, w1 + 0.003);
  for (let u = a0 + 0.15; u < a1; u += step) {
    for (const v of [w0 - 0.025, w1 + 0.025]) P.cyl(axis === 'x' ? [u, (y + ceil) / 2, v] : [v, (y + ceil) / 2, u], 0.005, ceil - y, '#8a9095', { kind: 'metal', seg: 8 });
    B(u - 0.02, u + 0.02, y - 0.02, y - 0.006, w0 - 0.04, w1 + 0.04); // 托臂
  }
  const g = new THREE.Group();
  parent.add(g);
  P.build(g, { shadow: true });
  return g;
}

// 原有水泵启动柜（工频直接启动）的门面板：三台泵各一组「运行灯（绿）· 停止灯（红）· 启动 / 停止按钮」，标题写工频直接启动。
// after = true：1#、2# 已经不走工频启动了，这两组灯灭、下面标一行字 moved（方式二「已改接变频柜」，方式一「已改成变频」）；title 是面板顶上那行字
export function startPanelDraw(after, moved = '已改接变频柜', title = '冷却泵启动柜 · 工频直接启动') {
  return (c, W, H) => {
    c.fillStyle = '#e3e6e8';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#7d848a';
    c.lineWidth = 4;
    c.strokeRect(3, 3, W - 6, H - 6);
    c.fillStyle = '#2a3036';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `bold ${H * 0.11}px ${FONT}`;
    c.fillText(title, W / 2, H * 0.12);
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.2 + i * 0.3), gone = after && i < 2, run = !gone && i < 2;
      const dot = (x, y, r, col) => (c.beginPath(), c.arc(x, y, r, 0, Math.PI * 2), (c.fillStyle = col), c.fill());
      dot(cx - W * 0.06, H * 0.36, H * 0.07, run ? '#3dff6e' : '#2c5a3a');
      dot(cx + W * 0.06, H * 0.36, H * 0.07, !run && !gone ? '#ff4a3d' : '#5a2c2c');
      dot(cx - W * 0.06, H * 0.58, H * 0.06, '#2f9e4f');
      dot(cx + W * 0.06, H * 0.58, H * 0.06, '#c8302b');
      c.fillStyle = '#2a3036';
      c.font = `${H * 0.075}px ${FONT}`;
      c.fillText('运行   停止', cx, H * 0.47);
      c.font = `bold ${H * 0.09}px ${FONT}`;
      c.fillText(`${i + 1}# 泵${i === 2 ? '（备用）' : ''}`, cx, H * 0.75);
      if (gone) (c.fillStyle = '#c2410c'), (c.font = `bold ${H * 0.075}px ${FONT}`), c.fillText(moved, cx, H * 0.88);
    }
  };
}

// 导轨式 24V 电源（安装板前，正面朝 +z）：浅灰外壳 + 顶上一排螺钉端子 + 「DC 24V」铭牌，返回电源灯 set(0～1)
export function psu(parent, [x, y], { w = 0.07, h = 0.1, d = 0.06 } = {}) {
  const P = new Parts();
  P.block([x - w / 2, y, 0.008], [x + w / 2, y + h, 0.008 + d], '#d6d9dc');
  P.block([x - w / 2 + 0.004, y + h * 0.2, 0.008 + d], [x + w / 2 - 0.004, y + h * 0.7, 0.008 + d + 0.002], '#c4c8cc');
  for (let k = 0; k < 4; k++) P.cyl([x - w / 2 + 0.012 + k * ((w - 0.024) / 3), y + h - 0.01, 0.008 + d + 0.001], 0.0035, 0.002, '#c9a13b', { axis: 'z', seg: 8, kind: 'metal' });
  P.build(parent);
  decal(parent, w * 0.8, h * 0.18, [x, y + h * 0.45, 0.008 + d + 0.0025], (c, W, H) => {
    c.fillStyle = '#2a3036';
    c.font = `bold ${H * 0.7}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('DC 24V', W / 2, H / 2 + 1);
  }, { px: 160 });
  return led(parent, [x + w / 2 - 0.012, y + h * 0.82, 0.008 + d + 0.0025], '#52f07a', { size: [0.006, 0.006], round: true });
}

// 端子排（导轨上一排灰色端子，每个顶上一颗螺钉）
export function terminals(parent, [x0, x1], y, { pitch = 0.012, h = 0.05 } = {}) {
  const P = new Parts();
  P.block([x0 - 0.004, y - 0.0175, 0], [x1 + 0.004, y + 0.0175, 0.008], '#c9ced2', 'metal');
  let k = 0;
  for (let x = x0; x <= x1; x += pitch, k++) {
    P.block([x - pitch / 2 + 0.0008, y - h / 2, 0.008], [x + pitch / 2 - 0.0008, y + h / 2, 0.05], k % 6 === 5 ? '#e8c22a' : '#9aa1a7');
    for (const dy of [-h * 0.3, h * 0.3]) P.cyl([x, y + dy, 0.0505], 0.0028, 0.001, '#c9a13b', { axis: 'z', seg: 8, kind: 'metal' });
  }
  P.build(parent);
}

// 预留位：一圈绿色虚线框（长方体的 12 条边，每条边切成几段小方条；不透明、不受灯光影响）。给落地柜、挂墙箱的「先留好位置」用，返回组
export function dashedBox(parent, [x0, y0, z0], [x1, y1, z1], { color = '#35c46a', t = 0.014, pitch = 0.16 } = {}) {
  const P = new Parts();
  const seg = (a, b) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / pitch));
    for (let i = 0; i < n; i++) {
      const p0 = a.map((v, k) => v + ((b[k] - v) * (i + 0.2)) / n), p1 = a.map((v, k) => v + ((b[k] - v) * (i + 0.8)) / n);
      P.block(p0.map((v, k) => Math.min(v, p1[k]) - t / 2), p0.map((v, k) => Math.max(v, p1[k]) + t / 2), color, 'glow');
    }
  };
  for (const u of [0, 1]) for (const v of [0, 1]) {
    seg([x0, u ? y1 : y0, v ? z1 : z0], [x1, u ? y1 : y0, v ? z1 : z0]);
    seg([u ? x1 : x0, y0, v ? z1 : z0], [u ? x1 : x0, y1, v ? z1 : z0]);
    seg([u ? x1 : x0, v ? y1 : y0, z0], [u ? x1 : x0, v ? y1 : y0, z1]);
  }
  const g = new THREE.Group();
  parent.add(g);
  P.build(g);
  return g;
}

// 收起场景里原有的几块文字牌（例如镜头贴近总管时飘在管子上的「冷冻水泵 1#」灰字）：只还原自己收起的，不碰别人设的
export function labelHider(world, test) {
  let list = null, hid = false;
  return (want) => {
    if (want === hid) return;
    if (!list) {
      list = [];
      world.traverse((o) => o.isCSS2DObject && test(o.element.textContent ?? '') && list.push(o));
    }
    for (const o of list) {
      if (want && !o.userData.hidden) (o.userData.hidden = true), (o.userData.libHid = true);
      else if (!want && o.userData.libHid) (o.userData.hidden = false), delete o.userData.libHid;
    }
    hid = want;
  };
}

// 产品库的温度传感器（data/products.json「温度传感器」，11-06 用户给的插入式模型：红色接线盒 + 侧面出线口 + 插入杆，原尺寸约 151 × 260 × 128 mm），插在沿 x 走的水管顶上。
// at：管顶那一点（父物体坐标）；插入杆往管里插 sink（按原尺寸算，跟着 scale 放大），接线盒露在上面。出线口朝 -x（模型自己的朝向，不转）。
// 返回 { g 放模型的组, exit 出线口外端（父物体坐标）, top 接线盒顶 }。位置按模型外形尺寸算，不按模型里的零件找（模型随时会换）。
export function tempSensor(X, parent, [x, y, z], { scale = 1.3, sink = 0.1 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y - sink * scale, z);
  g.add(X.product('温度传感器', scale));
  parent.add(g);
  const base = y - sink * scale;
  return { g, exit: [x - 0.0755 * scale - 0.01, base + 0.2 * scale, z], top: [x, base + 0.26 * scale, z] };
}
