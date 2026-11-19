// 方案库 · 序号 13「本地系统」用的小零件（01-2 号窗口，2026-11-09）：服务器机柜里的设备（光猫、交换机、本地服务器、机架显示器）、
// 群控系统界面（机架显示器上的画面）、画布图标（客户要求卡、外网断开、楼外运维电脑）。都不是飞奕产品，是本地部署要用的第三方 / 运营商设备，画的是示意。
import { THREE } from '../kit/exhibit-kit.js';
import { Parts, led, decal, FONT } from '../parts.js';

const rr = (c, x, y, w, h, r) => (c.beginPath(), c.moveTo(x + r, y), c.arcTo(x + w, y, x + w, y + h, r), c.arcTo(x + w, y + h, x, y + h, r), c.arcTo(x, y + h, x, y, r), c.arcTo(x, y, x + w, y, r), c.closePath());

// 机柜里的立柱（19 英寸机架的四根方孔立柱）和顶上的走线口
export function rackFrame(g, { w, h, d }) {
  const P = new Parts(), C = '#2b2f34';
  for (const x of [-0.235, 0.235]) for (const z of [-d / 2 + 0.08, d / 2 - 0.1]) {
    P.block([x - 0.012, 0.06, z - 0.01], [x + 0.012, h - 0.04, z + 0.01], C, 'metal');
    for (let y = 0.1; y < h - 0.06; y += 0.0445) P.box([x, y, z + 0.0102], [0.008, 0.008, 0.0005], '#111315');
  }
  P.block([-0.18, h - 0.025, -d / 2 + 0.08], [0.18, h - 0.005, -d / 2 + 0.2], '#14171a'); // 顶上的走线口（毛刷条）
  P.build(g, { shadow: true });
}

// 1U / 2U 设备的面板：x 宽、y 从 y0 起、front 是面板 z；返回组
function box1u(P, y0, units, front, depth, color) {
  const hh = 0.0445 * units - 0.002;
  P.block([-0.222, y0, front - depth], [0.222, y0 + hh, front], color);
  P.block([-0.241, y0, front - 0.004], [-0.222, y0 + hh, front], color, 'metal'); // 挂耳
  P.block([0.222, y0, front - 0.004], [0.241, y0 + hh, front], color, 'metal');
  return hh;
}

// 光猫（运营商给的，接光纤、开通公网固定 IP）：放在托盘上的白色小盒子
export function ont(g, { y, front }) {
  const P = new Parts();
  P.block([-0.222, y - 0.006, front - 0.32], [0.222, y, front], '#3a3f45', 'metal'); // 托盘
  P.block([-0.11, y, front - 0.2], [0.07, y + 0.035, front - 0.04], '#eef0f2', 'gloss');
  P.build(g);
  const leds = ['#52f07a', '#52f07a', '#ff3b2f', '#52f07a'].map((c, i) => led(g, [-0.09 + i * 0.022, y + 0.02, front - 0.039], c, { size: [0.006, 0.006], round: true }));
  decal(g, 0.07, 0.012, [0.025, y + 0.024, front - 0.0395], (c, W, H) => {
    c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.7}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('光猫  PON  LOS  LAN', W / 2, H / 2 + 1);
  }, { px: 256 });
  return leds; // PON、LAN、LOS（红）、电源
}

// 交换机（1U，16 口）：返回每个口的灯 set(0～1) 和每个口在交换机正面的位置（柜子坐标）；label 是面板右边那行字（原有机柜里客户自己的那台写「原有交换机」）
export function switch16(g, { y, front, label = '交换机 16 口' }) {
  const P = new Parts();
  box1u(P, y, 1, front, 0.25, '#2d3238');
  const ports = [];
  for (let k = 0; k < 16; k++) {
    const row = k % 2, col = Math.floor(k / 2), x = -0.17 + col * 0.03, yy = y + 0.012 + row * 0.018;
    P.block([x - 0.0075, yy - 0.006, front], [x + 0.0075, yy + 0.006, front + 0.001], '#0d0f11');
    ports.push([x, yy, front + 0.002]);
  }
  P.build(g);
  const leds = ports.map(([x, yy]) => led(g, [x + 0.011, yy + 0.004, front + 0.0012], '#52f07a', { size: [0.0035, 0.0035] }));
  decal(g, 0.07, 0.012, [0.17, y + 0.03, front + 0.0012], (c, W, H) => {
    c.fillStyle = '#d6dade'; c.font = `bold ${H * 0.7}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, W / 2, H / 2 + 1);
  }, { px: 256 });
  return { leds, ports };
}

// ---------- 客户原有弱电机柜里已经有的设备（方式一「原有柜子里加装」，11-11）：配线架、录像机、UPS，都是示意，不是我们装的 ----------
// 配线架（1U，24 口）：深灰面板 + 一排网口 + 几根已经插着的跳线头
export function patchPanel(g, { y, front, label = '配线架 24 口' }) {
  const P = new Parts();
  box1u(P, y, 1, front, 0.1, '#3a3f45');
  for (let k = 0; k < 24; k++) {
    const x = -0.2 + k * 0.0145 + Math.floor(k / 6) * 0.012;
    P.block([x - 0.0055, y + 0.012, front], [x + 0.0055, y + 0.024, front + 0.001], '#0d0f11');
    if (k % 3 !== 2) P.block([x - 0.004, y + 0.013, front + 0.001], [x + 0.004, y + 0.023, front + 0.012], k % 2 ? '#3b82c4' : '#d9a23a'); // 已经插着的跳线头
  }
  P.build(g);
  decal(g, 0.09, 0.011, [0.16, y + 0.034, front + 0.0012], (c, W, H) => {
    c.fillStyle = '#d6dade'; c.font = `bold ${H * 0.75}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, W / 2, H / 2 + 1);
  }, { px: 256 });
}
// 录像机这类 2U 设备：黑色面板 + 一条状态屏 + 几个按键
export function box2u(g, { y, front, label = '硬盘录像机' }) {
  const P = new Parts();
  const hh = box1u(P, y, 2, front, 0.4, '#24282c');
  P.block([-0.19, y + 0.03, front], [-0.05, y + hh - 0.02, front + 0.002], '#0b1118', 'gloss');
  for (let k = 0; k < 5; k++) P.cyl([0.02 + k * 0.03, y + hh / 2, front + 0.002], 0.006, 0.004, '#5b6168', { axis: 'z', seg: 12 });
  P.build(g);
  led(g, [0.19, y + hh / 2, front + 0.002], '#52f07a', { size: [0.006, 0.006], round: true })(1);
  decal(g, 0.1, 0.014, [0.12, y + hh - 0.014, front + 0.0022], (c, W, H) => {
    c.fillStyle = '#c9ced2'; c.font = `bold ${H * 0.72}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, W / 2, H / 2 + 1);
  }, { px: 256 });
}
// UPS（放在机柜最底下）：深灰机身 + 小屏
export function ups(g, { y, front, h = 0.2 }) {
  const P = new Parts();
  P.block([-0.222, y, front - 0.42], [0.222, y + h, front], '#2d3238');
  P.block([-0.19, y + h * 0.3, front], [-0.07, y + h * 0.75, front + 0.002], '#16303a', 'gloss');
  for (let k = 0; k < 6; k++) P.block([0.0 + k * 0.03, y + h * 0.2, front], [0.02 + k * 0.03, y + h * 0.8, front + 0.0015], '#1d2125'); // 散热格栅
  P.build(g);
  decal(g, 0.07, 0.016, [-0.13, y + h * 0.88, front + 0.0012], (c, W, H) => {
    c.fillStyle = '#c9ced2'; c.font = `bold ${H * 0.72}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('UPS', W / 2, H / 2 + 1);
  }, { px: 160 });
}

// 本地服务器（2U）：银色面板、8 个硬盘位、电源键；返回电源灯和硬盘灯 set
export function server2u(g, { y, front }) {
  const P = new Parts();
  const hh = box1u(P, y, 2, front, 0.55, '#c7ccd1');
  for (let k = 0; k < 8; k++) {
    const x = -0.19 + (k % 4) * 0.062, yy = y + 0.012 + Math.floor(k / 4) * 0.035;
    P.block([x, yy, front], [x + 0.056, yy + 0.03, front + 0.003], '#3a3f45');
    P.block([x + 0.004, yy + 0.004, front + 0.003], [x + 0.03, yy + 0.026, front + 0.004], '#5b6168');
  }
  P.block([0.07, y + 0.01, front], [0.215, y + hh - 0.01, front + 0.002], '#9aa1a8', 'metal'); // 右边的面板（品牌、按键）
  P.cyl([0.19, y + hh / 2, front + 0.004], 0.007, 0.004, '#1d1f22', { axis: 'z', seg: 16 });
  P.build(g);
  const power = led(g, [0.19, y + hh / 2, front + 0.0065], '#3fb6ff', { size: [0.008, 0.008], round: true });
  const disk = [0, 1, 2, 3].map((k) => led(g, [-0.19 + k * 0.062 + 0.045, y + 0.03, front + 0.0042], '#52f07a', { size: [0.004, 0.004] }));
  decal(g, 0.12, 0.014, [0.142, y + hh - 0.018, front + 0.0022], (c, W, H) => {
    c.fillStyle = '#1d2228'; c.font = `bold ${H * 0.72}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('本地服务器', W / 2, H / 2 + 1);
  }, { px: 256 });
  return { power, disk };
}

// 机架显示器（KVM 抽屉，拉出来、屏幕翻起）：返回屏幕网格（贴群控界面）
export function kvm(g, { y, front }) {
  const P = new Parts();
  P.block([-0.222, y, front - 0.3], [0.222, y + 0.02, front + 0.16], '#2b2f34', 'metal'); // 抽屉
  P.block([-0.2, y + 0.02, front + 0.02], [0.2, y + 0.026, front + 0.14], '#1d2125'); // 键盘
  for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) P.block([-0.19 + k * 0.027, y + 0.026, front + 0.03 + r * 0.025], [-0.168 + k * 0.027, y + 0.03, front + 0.05 + r * 0.025], '#3a4047');
  P.block([-0.205, y + 0.02, front - 0.012], [0.205, y + 0.3, front], '#16191c'); // 屏幕外框
  P.build(g, { shadow: true });
  const W = 0.38, H = 0.25;
  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = Math.round((768 * H) / W);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.position.set(0, y + 0.02 + 0.14, front + 0.001);
  g.add(mesh);
  let last = '';
  const draw = (st) => {
    const key = JSON.stringify(st);
    if (key === last) return;
    last = key;
    drawUI(cv.getContext('2d'), cv.width, cv.height, st);
    map.needsUpdate = true;
  };
  draw({ on: false });
  return { mesh, draw, center: [0, y + 0.16, front] };
}

// 群控系统界面（示意）：on 关机黑屏；net 外网是否连着；remote 有人远程登录；hz 冷冻泵频率；cmd 本地刚下发了指令；sec 刷新的秒
function drawUI(c, W, H, st) {
  c.fillStyle = '#0b1118';
  c.fillRect(0, 0, W, H);
  if (!st.on) {
    c.fillStyle = '#26303a';
    c.font = `${H * 0.07}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('（待部署）', W / 2, H / 2);
    return;
  }
  const u = H / 20;
  c.fillStyle = '#0151A4';
  c.fillRect(0, 0, W, u * 3);
  c.fillStyle = '#fff';
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.font = `bold ${u * 1.6}px ${FONT}`;
  c.fillText('机房群控系统 · 本地部署', u, u * 1.5);
  c.textAlign = 'right';
  c.font = `bold ${u * 1.3}px ${FONT}`;
  c.fillStyle = st.net ? '#7dffa0' : '#ff8a80';
  c.fillText(st.net ? '● 外网已连接' : '● 外网已断开', W - u, u * 1.5);
  const rows = [
    ['1# 主机', `出水 7.0 ℃ · 运行`],
    ['2# 主机', '备用'],
    ['冷冻泵 1#、2#', `${st.hz ?? 50} Hz · 运行`],
    ['数据存放', '本地服务器（不出楼）'],
    ['控制指令', st.cmd ? '本地下发 ✓（不经云平台）' : '本地调度中'],
    ['远程访问', st.remote ? '运维人员已登录（公网固定 IP）' : st.net ? '经公网固定 IP，可登录' : '外网断开，现场照常运行'],
  ];
  rows.forEach(([k, v], i) => {
    const yy = u * (4.6 + i * 2.45);
    c.fillStyle = i % 2 ? '#111a24' : '#0e1620';
    c.fillRect(u * 0.6, yy - u * 1.1, W - u * 1.2, u * 2.2);
    c.textAlign = 'left';
    c.fillStyle = '#8fa3b8';
    c.font = `${u * 1.25}px ${FONT}`;
    c.fillText(k, u * 1.2, yy);
    c.fillStyle = (i === 4 && st.cmd) || (i === 5 && st.remote) ? '#ffcf70' : '#e6eef6';
    c.font = `bold ${u * 1.3}px ${FONT}`;
    c.fillText(v, W * 0.36, yy);
  });
  c.textAlign = 'right';
  c.fillStyle = '#5c7186';
  c.font = `${u * 1.0}px ${FONT}`;
  c.fillText(`刷新 ${String(st.sec ?? 0).padStart(2, '0')} 秒前 · 数据为示意`, W - u, H - u * 0.9);
}

// 画布图标（sprite 用）
export const drawReq = (c, W, H) => {
  c.clearRect(0, 0, W, H);
  c.save();
  c.shadowColor = 'rgba(20,40,80,.25)';
  c.shadowBlur = H * 0.05;
  c.fillStyle = 'rgba(255,255,255,.97)';
  rr(c, 6, 6, W - 12, H - 12, H * 0.06);
  c.fill();
  c.restore();
  c.strokeStyle = '#c2410c';
  c.lineWidth = 5;
  rr(c, 6, 6, W - 12, H - 12, H * 0.06);
  c.stroke();
  c.fillStyle = '#c2410c';
  c.font = `bold ${H * 0.12}px ${FONT}`;
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillText('这个客户的要求（原文）', W * 0.06, H * 0.17);
  c.fillStyle = '#1b2430';
  c.font = `${H * 0.095}px ${FONT}`;
  ['① 系统装在本地服务器上（本地部署）', '② 公网固定 IP，外面也能访问', '③ 所有接线走有线，不能用 4G 免接线'].forEach((t, i) => c.fillText(t, W * 0.06, H * (0.38 + i * 0.19)));
};
export const drawCut = (c, W, H) => {
  c.clearRect(0, 0, W, H);
  const r = H * 0.3, cx = W / 2, cy = H * 0.34;
  c.fillStyle = '#e5372b';
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = r * 0.28;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx - r * 0.45, cy - r * 0.45);
  c.lineTo(cx + r * 0.45, cy + r * 0.45);
  c.moveTo(cx + r * 0.45, cy - r * 0.45);
  c.lineTo(cx - r * 0.45, cy + r * 0.45);
  c.stroke();
  c.fillStyle = '#e5372b';
  c.font = `bold ${H * 0.2}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('外网断开', cx, H * 0.84);
};
export const drawLaptop = (c, W, H) => {
  c.clearRect(0, 0, W, H);
  c.save();
  c.shadowColor = 'rgba(20,40,80,.3)';
  c.shadowBlur = H * 0.05;
  c.fillStyle = '#2b3138';
  rr(c, W * 0.22, H * 0.06, W * 0.56, H * 0.46, H * 0.03);
  c.fill();
  c.restore();
  c.fillStyle = '#0151A4';
  c.fillRect(W * 0.25, H * 0.1, W * 0.5, H * 0.38);
  c.fillStyle = '#fff';
  c.font = `bold ${H * 0.08}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('机房群控系统', W / 2, H * 0.24);
  c.font = `${H * 0.065}px ${FONT}`;
  c.fillText('远程登录 ✓', W / 2, H * 0.36);
  c.fillStyle = '#9aa1a8';
  c.beginPath();
  c.moveTo(W * 0.16, H * 0.56);
  c.lineTo(W * 0.84, H * 0.56);
  c.lineTo(W * 0.9, H * 0.62);
  c.lineTo(W * 0.1, H * 0.62);
  c.closePath();
  c.fill();
  c.fillStyle = '#1b2430';
  c.font = `bold ${H * 0.1}px ${FONT}`;
  c.fillText('运维人员 · 在楼外', W / 2, H * 0.76);
  c.fillStyle = '#4a5561';
  c.font = `${H * 0.08}px ${FONT}`;
  c.fillText('经公网固定 IP 登录', W / 2, H * 0.9);
};
export const draw4G = (c, W, H) => {
  c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.95)';
  rr(c, 4, 4, W - 8, H - 8, H * 0.2);
  c.fill();
  c.strokeStyle = '#3fb6ff';
  c.lineWidth = 4;
  rr(c, 4, 4, W - 8, H - 8, H * 0.2);
  c.stroke();
  c.fillStyle = '#1b5f8f';
  c.font = `bold ${H * 0.36}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('常规做法：设备 4G 上飞奕云平台', W / 2, H / 2 + 1);
};
