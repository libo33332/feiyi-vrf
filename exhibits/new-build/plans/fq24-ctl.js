// FQ24 接柜门按钮的控制线（第 3、4 条两种装法共用的零件；2026-11-15 大脑窗口做）。
// 2026-11-15 用户看了第 3 条截图：「这个连接柜门的按钮的接线，我觉得还是有些粗糙，就是表现的形式比较差……为了体现原有柜子里面的安装接线，还有新加的柜子的连接安装」
//   「FQ24 的接线参照图片 1 比 1 还原」「看图片上，只有 485 连接的需要改，别的地方都要还原」。图片是 FQ24 接线图「两台工 / 变频切换一拖一控制箱【基础版】」：
//   - FQ24 下面 4 个插板，从左到右：旋钮插板、旋钮插板、启停插板、启停插板；每个插板出一红（左）一蓝（右）两根线；
//   - 蓝线直着往下，各接自己的件：旋钮插板 → 「工频 / 变频」旋钮，启停插板 → 启停按钮；
//   - 4 根红线都接「本地 / 飞奕」旋钮（图上注「可根据现场情况共用 / 各用一个本地 / 远程切换旋钮」；我们的柜门每台泵各有一个，所以这台泵的旋钮插板、启停插板各出一根红线接它）；
//   - 485：图上原来画在 FQ24 右下角，用户用红笔改成从顶上「下行」口出、绕下来接两台变频器（这一段在各条自己的文件里画，本文件不管）。
// 画法（原来 6 根细线从柜里悬空拉到门上、过门轴的地方断开、门背面的线离门板 3 cm 悬着）：
//   柜里：8 根线从插板直着往下进下线槽（线槽里那一段看不见），线槽盖上贴一条插板名的标签；
//   过门：线从左边竖线槽出来并成一束，穿一根黑色波纹软管，沿侧板用管卡固定，到门轴留一段下垂的余量（开关门不扯线），到门背面用压线板固定；
//   门背面：线贴着门板排成一排，用扎带座固定，到每台泵那组按钮上方分下去，接到触点块的螺钉上；每个件下面一张小标签（从门里面看是正的）。
//   线槽里：线进了线槽看不见，线槽盖板上贴一串虚线标出它在里面往哪走（ductTrace，485 也用它）。
//   飞奕箱里（方式二）：8 根线直着往下接到接线端子 X2（8 位，一个插板占 2 位，端子中间一条插板名），X2 下口 8 芯并成一根控制线，从箱底格兰头出箱。
// 本文件只画零件、返回网格，不登记步骤键：谁用谁自己 item() 登记（各条的步骤键、方案号不一样）。坐标单位米。
import { THREE } from '../kit/exhibit-kit.js';
import { block, cyl, mat } from '../kit/equipment.js';

const V3 = THREE.Vector3;
export const SOCK = [-0.027, -0.009, 0.009, 0.027]; // 4 个插板相对 FQ24 中心的 x（1 倍模型）
export const WDX = 0.0045; // 一个插板里红线（左）、蓝线（右）离插板中心多远
export const CT_B = '#2f6fd6', CT_R = '#d8322b', CT_W = 0.0013; // 控制线：蓝、红，半径
export const CABLE = '#7d858c'; // 8 芯控制线的护套：灰色（和黑色的 220V 电源线分开）
export const PLUGS = [{ name: '旋钮插板', pump: 0 }, { name: '旋钮插板', pump: 1 }, { name: '启停插板', pump: 0 }, { name: '启停插板', pump: 1 }];
// 8 根线：第 2s 根是第 s 个插板的红线（→ 这台泵的「本地 / 飞奕」），第 2s + 1 根是蓝线（→ 旋钮插板接「工频 / 变频」vf，启停插板接启动按钮 start）
export const CTL = PLUGS.flatMap((p, s) => [
  { s, pump: p.pump, pin: 'sa', col: CT_R, dx: -WDX },
  { s, pump: p.pump, pin: s < 2 ? 'vf' : 'start', col: CT_B, dx: WDX },
]);
const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

// ---------- FQ24 顶上的接线口（2026-11-17 照接线图；产品库 fqWide 同一天把端子改成和丝印对齐，见 src/product-models.js）----------
//   相对 FQ24 产品原点（底面中心、背面贴安装面），1 倍模型、单位米：
//     「+ −」DC24V、「P1 P2」上行 HBS：绿色 2 位螺钉端子，进线孔在顶面（y 0.099、z 0.013）；「Y X − +」下行：黑色 4 针插头（顶面 y 0.095、z 0.014）
//   接线图：24V 红 / 黑接 DC24V「+ −」；去两台变频器的 485 接下行「Y X」；上行 HBS「P1 P2」接 FQ31（第 3 条，示意）
export const FQ24_TOP = { '+': [-0.0285, 0.099, 0.013], '-': [-0.0235, 0.099, 0.013], P1: [-0.0155, 0.099, 0.013], P2: [-0.0105, 0.099, 0.013], Y: [-0.00475, 0.095, 0.014], X: [-0.00225, 0.095, 0.014] };
// 某个口在父组里的坐标：o = FQ24 原点在父组里的 [x, y, z]，k 放大倍数；线头往孔里伸 1.5 mm（看着是插进去的，不悬空）
export const fq24Port = (o, name, k = 1) => { const p = FQ24_TOP[name]; return [o[0] + p[0] * k, o[1] + (p[1] - 0.0015) * k, o[2] + p[2] * k]; };
// 一股双芯（485 的 Y X、上行 HBS 的 P1 P2）：缆从上面竖直下来，到两个孔正中上方 up 处分成两根芯，各自往旁边一点再竖直插进孔。
//   返回 { mid: 分叉点（缆接到这里）, cores: [芯, 芯] }；芯是细线（r 1.1 mm），颜色和缆一样
export function fq24Pair(ctx, parent, o, [a, b], { k = 1, up = 0.004, color = '#35c46a', r = 0.0011 } = {}) {
  const pa = fq24Port(o, a, k), pb = fq24Port(o, b, k);
  const y = Math.max(pa[1], pb[1]) + 0.0015 * k + up, xm = (pa[0] + pb[0]) / 2, z = pa[2];
  return { mid: [xm, y, z], cores: [pa, pb].map((p) => ctx.wire(parent, [[xm, y, z], [p[0], y, z], p], r, color)) };
}

const DARK = mat('#1b1d20', { rough: 0.6 }), CUFF = mat('#2b2f33', { rough: 0.5 });

// 画布贴纸：w × h 米，每米 k 像素；draw(c, 宽像素, 高像素)。flip：贴在背面（绕 y 转 180°，从背面看是正的）
function sticker(parent, w, h, k, draw, at, flip = false) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  draw(cv.getContext('2d'), cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.position.set(...at);
  if (flip) m.rotation.y = Math.PI;
  parent.add(m);
  return m;
}
const roundRect = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// ---------- ① 插板出线：8 根线从 FQ24 下面 4 个插板直着往下（柜里进下线槽，箱里接 X2） ----------
//   plugDrops(ctx, 父组, [FQ24 中心 x, 插板出线口 y, z], 线的下端 y) → 8 个网格（顺序同 CTL）
export function plugDrops(ctx, parent, [x, y0, z], y1) {
  return CTL.map((c) => ctx.wire(parent, [[x + SOCK[c.s] + c.dx, y0, z], [x + SOCK[c.s] + c.dx, y1, z]], CT_W, c.col));
}
// 插板名标签（一条 4 格，每格 18 mm 对着一个插板）：柜里贴在下线槽盖上，箱里贴在 X2 端子中间
//   plugCaption(父组, [中心 x, 中心 y, z], { h })，正面朝 +z
export function plugCaption(parent, [x, y, z], { h = 0.014 } = {}) {
  const w = 0.072, K = 9000;
  return sticker(parent, w, h, K, (c, cw, ch) => {
    const cell = cw / 4;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    PLUGS.forEach((p, s) => {
      c.fillStyle = '#f7f7f4';
      roundRect(c, s * cell + 4, 3, cell - 8, ch - 6, 8);
      c.fill();
      c.strokeStyle = '#8d949a';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#1d2023';
      c.font = `bold ${Math.round(ch * 0.27)}px ${FONT}`;
      c.fillText(p.name, (s + 0.5) * cell, ch * 0.32);
      c.fillStyle = '#0151A4';
      c.font = `bold ${Math.round(ch * 0.27)}px ${FONT}`;
      c.fillText(`${p.pump + 1}# 泵`, (s + 0.5) * cell, ch * 0.7);
    });
  }, [x, y, z]);
}

// ---------- ② 飞奕箱里的接线端子 X2（8 位，9 mm 一位，正对着 8 根线）+ 下口并成一根 8 芯控制线 ----------
//   x2Terminals(父组（安装板坐标）, [FQ24 中心 x, 导轨中心 y]) → 组（端子、端板、中间的插板名标签）；线从上面接进来的高度是 y + X2_TOP
export const X2_TOP = 0.025;
export function x2Terminals(parent, [x, y]) {
  const g = new THREE.Group();
  const TM = mat('#9aa3a8', { rough: 0.5 }), TF = mat('#8d949a', { rough: 0.5 }), TS = mat('#5f676d', { rough: 0.4, metal: 0.4 }), END = mat('#2b2f33', { rough: 0.5 });
  for (const c of CTL) {
    const tx = x + SOCK[c.s] + c.dx;
    block(g, [tx - 0.0042, y - 0.024, 0.012], [tx + 0.0042, y + 0.024, 0.046], TM);
    block(g, [tx - 0.0042, y - 0.0085, 0.046], [tx + 0.0042, y + 0.0085, 0.05], TF);
    for (const dy of [0.016, -0.016]) cyl(g, 0.0025, 0.002, [tx, y + dy, 0.047], TS, { axis: 'z', segments: 10 });
  }
  for (const side of [-1, 1]) block(g, [x + side * 0.0372 - 0.0012, y - 0.024, 0.012], [x + side * 0.0372 + 0.0012, y + 0.024, 0.044], END);
  plugCaption(g, [x, y, 0.0506], { h: 0.014 });
  parent.add(g);
  return g;
}
//   x2Tail(ctx, 父组, [FQ24 中心 x, 导轨中心 y], 箱底格兰头的 y, z) → 网格数组：8 根芯线从端子下口收拢（外面的后拐，互不交叉）+ 一根深灰护套线到箱底
export function x2Tail(ctx, parent, [x, y], yGland, z = 0.034) {
  const out = CTL.map((c, i) => {
    const tx = x + SOCK[c.s] + c.dx, side = Math.sign(tx - x) || 1, rank = side < 0 ? i : 7 - i; // rank 0 最外面
    const yt = y - 0.030 - 0.0025 * (3 - rank), ex = x + side * (0.0035 - 0.001 * rank);
    return ctx.wire(parent, [[tx, y - 0.024, z], [tx, yt, z], [ex, yt, z], [ex, y - 0.052, z]], CT_W * 0.85, c.col);
  });
  out.push(ctx.wire(parent, [[x, y - 0.047, z], [x, yGland, z]], 0.0048, CABLE));
  return out;
}

// ---------- ③ 门背面的小标签：每台泵那组按钮一张透明贴纸，上面一块块白底标签（从门里面看是正的） ----------
//   doorLabels(柜（X.cabinet 的记录）, 这扇门上的按钮组（ctrl-parts.js pumpStation 的记录数组）) → 网格数组
//   pumpStation 三排件：上排「本地 / 飞奕」「工频 / 变频」旋钮，中排启动、停止按钮，下排运行、故障灯（下排不在 pins 里，按中排往下 0.075 m 算）
export function doorLabels(cab, sws) {
  return sws.map((sw, i) => {
    const W = 0.2, H = 0.34, K = 2600;
    const P = sw.pins, lampY = P.start[1] - 0.075;
    const items = [['本地/飞奕', P.sa[0], P.sa[1]], ['工频/变频', P.vf[0], P.vf[1]], ['启动', P.start[0], P.start[1]], ['停止', P.stop[0], P.stop[1]], ['运行灯', P.start[0], lampY], ['故障灯', P.stop[0], lampY]];
    return sticker(cab.pivot, W, H, K, (c, cw, ch) => {
      const X = (dx) => (W / 2 - dx) * K, Y = (dy) => (H / 2 - dy) * K; // 相对这组按钮中心（门板坐标）→ 画布；左右镜像
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const plate = (t, dx, dy, w, h, size, fg = '#1d2023', bg = '#f7f7f4') => {
        c.fillStyle = bg;
        roundRect(c, X(dx) - (w * K) / 2, Y(dy) - (h * K) / 2, w * K, h * K, 5);
        c.fill();
        c.strokeStyle = '#8d949a';
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = fg;
        c.font = `bold ${size}px ${FONT}`;
        c.fillText(t, X(dx), Y(dy) + 1);
      };
      plate(`${i + 1}# 冷冻泵 · 按钮背面`, 0, P.sa[1] + 0.095, 0.13, 0.02, 30, '#ffffff', '#1f9a50');
      for (const [t, dx, dy] of items) plate(t, dx, dy - 0.028, 0.05, 0.013, 22);
    }, [sw.g.position.x, sw.g.position.y, -0.0007], true);
  });
}

// ---------- ④ 过门软管 + 门背面的线 ----------
// 波纹软管：沿曲线一圈粗一圈细
function corrugated(parent, pts, r) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'centripetal');
  const seg = Math.max(16, Math.round(curve.getLength() / 0.0022)), rad = 10;
  const geo = new THREE.TubeGeometry(curve, seg, r, rad, false);
  const pos = geo.attributes.position, c = new V3(), v = new V3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const k = i % 2 ? 1.13 : 0.88;
    for (let j = 0; j <= rad; j++) {
      const n = i * (rad + 1) + j;
      v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(k).add(c);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, DARK);
  parent.add(m);
  return m;
}
//   doorHarness(ctx, 柜, 按钮组数组, { y, yDoor, sideX, zDuct, open })：
//     y：线出竖线槽、沿侧板走的高度（柜子坐标，一般是下线槽中心）；yDoor：到门背面压线板的高度（默认比 y 低 0.115 m：软管从侧板的管卡往下垂着过门，
//       门背面那一排线就在按钮上方不远，不用从高处一路垂下来）；sideX：左右竖线槽中心 |x|；zDuct：竖线槽盖板前面的 z（默认按 cabinet-interior.js：安装板正面 + 60 mm）；
//     open：柜门开到位的角度（kit 是 −1.95 弧度）。门轴在柜子左边（x = −w / 2）。
//   返回 { inner, loop, door }：
//     inner：柜里沿侧板那一段软管 + 管卡（柜子坐标，装上就在）；
//     loop：过门轴那一段下垂的软管（柜子坐标，按门开到位的样子画的，所以只在门开到位时显示：调用方按 柜.t > 0.97 开关）；
//     door：门背面的压线板、扎带座、8 根线（门板坐标，跟着门转）。
export function doorHarness(ctx, cab, sws, { y = 0.85, yDoor = null, sideX = 0.35, zDuct = null, open = -1.95 } = {}) {
  const W = cab.w, D = cab.d, zd = zDuct ?? -D / 2 + 0.0785, yd = yDoor ?? y - 0.115;
  const co = Math.cos(open), si = Math.sin(open);
  const d2c = ([x, yy, z]) => [-W / 2 + x * co + z * si, yy, D / 2 - x * si + z * co]; // 门板坐标 → 柜子坐标（门开到位）
  const R = 0.008, xw = -W / 2 + 0.02 + R + 0.005; // 软管贴着左侧板里面
  // 柜里：竖线槽盖板 → 拐到侧板 → 沿侧板往前
  const zEnd = D / 2 - 0.1;
  const inner = [
    corrugated(cab.g, [[-sideX, y, zd - 0.006], [-sideX - 0.003, y, zd + 0.018], [xw, y, zd + 0.05], [xw, y, zd + 0.09], [xw, y, zEnd]], R),
    cyl(cab.g, 0.0115, 0.012, [-sideX, y, zd + 0.004], CUFF, { axis: 'z', segments: 16 }), // 竖线槽出线口的接头
  ];
  for (const z of [zd + 0.13, zEnd]) inner.push(block(cab.g, [-W / 2 + 0.02, y - 0.0125, z - 0.005], [xw + R + 0.003, y + 0.0125, z + 0.005], CUFF)); // 管卡（固定在侧板上）
  // 过门：从侧板最后一个管卡往下垂，绕过门轴，到门背面的压线板（下垂的最低点比压线板低 4～5 cm，开关门时这一段跟着摆）
  const E0 = [0.076, yd, -0.012];
  const loop = [corrugated(cab.g, [[xw, y, zEnd], [xw + 0.003, y - 0.018, D / 2 - 0.062], [xw + 0.003, (y + yd) / 2 - 0.02, D / 2 - 0.022], [xw - 0.007, yd - 0.047, D / 2 + 0.012],
    d2c([0.016, yd - 0.042, -0.026]), d2c([0.046, yd - 0.012, -0.014]), d2c(E0)], R)];
  // 门背面
  const door = [];
  const add = (m) => (door.push(m), m);
  add(block(cab.pivot, [0.068, yd - 0.019, -0.023], [0.092, yd + 0.019, -0.0005], CUFF)); // 压线板（软管到这里，线从里面排成一排出来）
  const lane = (k) => yd - 0.01225 + 0.0035 * k, DZ = -0.004, X0 = 0.088;
  const sorted = [...sws].map((sw, pump) => ({ sw, pump })).sort((a, b) => a.sw.g.position.x - b.sw.g.position.x);
  sorted.forEach(({ sw, pump }, n) => {
    const at = (pin) => [sw.g.position.x + sw.pins[pin][0], sw.g.position.y + sw.pins[pin][1], sw.g.position.z + sw.pins[pin][2]];
    const sa = at('sa'), vf = at('vf'), st = at('start');
    const knobS = PLUGS.findIndex((p, s) => p.pump === pump && s < 2), runS = PLUGS.findIndex((p, s) => p.pump === pump && s >= 2);
    // 这组按钮的 4 根线，按下去的位置从近到远排（近的走下面的道，互不交叉）：[线, 下去的 x, 落在哪个螺钉 [x, y, z], 从上面接 / 从旁边接]
    const runs = [
      [CTL[2 * runS + 1], st[0] - 0.03, [st[0], st[1] + 0.008, st[2]], 'side'], // 启停插板 蓝 → 启动按钮
      [CTL[2 * knobS], sa[0], [sa[0], sa[1] + 0.008, sa[2]], 'top'], // 旋钮插板 红 → 本地 / 飞奕（上螺钉）
      [CTL[2 * runS], sa[0] + 0.03, [sa[0], sa[1] - 0.008, sa[2]], 'side'], // 启停插板 红 → 本地 / 飞奕（下螺钉）
      [CTL[2 * knobS + 1], vf[0], [vf[0], vf[1] + 0.008, vf[2]], 'top'], // 旋钮插板 蓝 → 工频 / 变频
    ];
    runs.forEach(([c, xd, [px, py, pz], how], j) => {
      const yl = lane(n * 4 + j), zb = pz - 0.0045, ze = pz - 0.0004;
      const pts = how === 'top'
        ? [[X0, yl, DZ], [xd, yl, DZ], [xd, py + 0.02, DZ], [xd, py + 0.02, zb], [xd, py, zb], [xd, py, ze]]
        : [[X0, yl, DZ], [xd, yl, DZ], [xd, py, DZ], [xd, py, zb], [px, py, zb], [px, py, ze]];
      add(ctx.wire(cab.pivot, pts, CT_W, c.col));
    });
  });
  // 扎带座：压线板出来一个（8 根都过），两组按钮中间一个（只剩远的那组的线）
  const tie = (x, k0, k1) => add(block(cab.pivot, [x - 0.003, lane(k0) - 0.0045, DZ - 0.0032], [x + 0.003, lane(k1) + 0.0045, -0.0004], DARK));
  tie(0.112, 0, 4 * sorted.length - 1);
  for (let n = 1; n < sorted.length; n++) tie((sorted[n - 1].sw.g.position.x + sorted[n].sw.g.position.x) / 2, 4 * n, 4 * sorted.length - 1);
  return { inner, loop, door, y, yDoor: yd, d2c };
}

// ---------- ⑤ 箱外沿墙走的一根控制线：线 + 管卡 ----------
//   cableRun(ctx, 父组, 点列, { r, color, clamps })：clamps 每项 { at: [x, y, z], along: 'x' | 'y' | 'z'（线的方向）, wall: [nx, ny, nz]（墙在线的哪一边，单位向量） }
export function cableRun(ctx, parent, pts, { r = 0.0048, color = CABLE, clamps = [] } = {}) {
  const out = [ctx.wire(parent, pts, r, color, { bend: 0.012 })];
  for (const { at, along, wall } of clamps) {
    const a = ['x', 'y', 'z'].indexOf(along), n = wall.findIndex((v) => Math.abs(v) > 0.5), s = Math.sign(wall[n]), e = [0, 1, 2].find((k) => k !== a && k !== n);
    const lo = [...at], hi = [...at];
    (lo[a] -= 0.006), (hi[a] += 0.006);
    (lo[e] -= r + 0.009), (hi[e] += r + 0.009);
    if (s > 0) (lo[n] -= r + 0.0015), (hi[n] += r + 0.003); else (lo[n] -= r + 0.003), (hi[n] += r + 0.0015);
    out.push(block(parent, lo, hi, CUFF));
  }
  return out;
}

// ---------- ⑥ 线槽盖板上的虚线：标出线在线槽里走的那一段 ----------
//   线进了线槽就看不见了，在盖板表面贴一串短线，告诉观众线在里面往哪走（485 绿，控制线红蓝相间）。
//   ductTrace(父组, 折线（盖板表面上的点，只沿 x / y 走，z 是盖板前面）, 颜色数组（一段一段轮着用）) → 组（每种颜色合成一个网格）
export function ductTrace(parent, pts, colors, { dash = 0.014, gap = 0.008, w = 0.0045, t = 0.0008 } = {}) {
  const lists = colors.map(() => []);
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], ax = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 0 : 1, o = 1 - ax;
    const len = Math.abs(b[ax] - a[ax]), sg = Math.sign(b[ax] - a[ax]) || 1;
    for (let d = 0; d + dash <= len + 1e-6; d += dash + gap) {
      const lo = [a[0], a[1], a[2]], hi = [a[0], a[1], a[2] + t];
      lo[ax] = Math.min(a[ax] + sg * d, a[ax] + sg * (d + dash));
      hi[ax] = Math.max(a[ax] + sg * d, a[ax] + sg * (d + dash));
      (lo[o] -= w / 2), (hi[o] += w / 2);
      lists[n++ % lists.length].push([lo, hi]);
    }
  }
  const g = new THREE.Group();
  lists.forEach((list, k) => {
    if (!list.length) return;
    const pos = [], nor = [];
    for (const [lo, hi] of list) {
      const bg = new THREE.BoxGeometry(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]).toNonIndexed();
      bg.translate((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
      pos.push(...bg.attributes.position.array);
      nor.push(...bg.attributes.normal.array);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[k], roughness: 0.6, emissive: colors[k], emissiveIntensity: 0.25 })));
  });
  parent.add(g);
  return g;
}


// ---------- 飞奕箱里的线槽和 220V 走线（第 3、4 条方式二共用，2026-11-17 01-2 互查：箱里没线槽，220V 从箱底格兰头明走上来跨过下导轨；空开到电源底下两根线交叉）----------
//   箱子安装板坐标（pbox.inside：x 往北、y 从箱底算、z 从安装板往外）。左边一根竖线槽（BOX_DUCT.x，箱底格兰头正上方）、两根导轨中间一根横线槽（BOX_DUCT.y）。
//   2026-11-17 加一根顶上横线槽（BOX_TOP，上导轨产品顶上和箱顶之间）：FQ24 / FQ31 / 开关电源顶上的线都从它下沿竖直进出，在线槽里横走（看不见，盖板上画虚线），
//     箱顶进出的线（485 出箱、温度传感器进箱）也从它上沿进出——原来这些线明走在产品上方，横的竖的互相交叉（用户：FQ24 顶上那块要优化）
//   boxDucts(父组) 画三根线槽（槽体 + 盖板），返回组
//   box220(ctx, 父组, { brk, PN, PLx, BT, BB, PB0, gx }) 返回 220V 四根线 + 线槽盖上的虚线：
//     箱底格兰头 → 左边竖线槽里往上（看不见）→ 空开那么高出线槽 → 空开上口；空开下口 → 往下进横线槽 → 线槽里走到电源下面 → 出线槽 → 电源底下 N、L。
//     空开左边那极接 L（棕）、右边那极接 N（蓝）：电源底下 N 在左、L 在右，这样两根线一里一外套着走，不交叉（原来左极接 N，必然交叉）
export const BOX_DUCT = { x: [-0.155, -0.13], y: [0.165, 0.195], top: 0.435, d: 0.04 };
export const BOX_TOP = { y: [0.405, 0.435], x1: 0.15, z: 0.02, cover: 0.0435 }; // 顶上横线槽：上下沿、右头、线在里面走的 z、盖板前面（画虚线）
export function boxDucts(parent) {
  const g = new THREE.Group();
  const BODY = mat('#c5c9cc', { rough: 0.6 }), COVER = mat('#d6d9db', { rough: 0.55 });
  const D = BOX_DUCT;
  for (const [a, b] of [[[D.x[0], 0.03], [D.x[1], D.top]], [[D.x[1], D.y[0]], [0.15, D.y[1]]], [[D.x[1], BOX_TOP.y[0]], [BOX_TOP.x1, BOX_TOP.y[1]]]]) {
    block(g, [a[0], a[1], 0], [b[0], b[1], D.d], BODY);
    block(g, [a[0] - 0.001, a[1] - 0.001, D.d], [b[0] + 0.001, b[1] + 0.001, D.d + 0.003], COVER);
  }
  parent.add(g);
  return g;
}
export function box220(ctx, parent, { brk, PN, PLx, BT, BB, PB0, gx, lead = 0.035 }) {
  const L_C = '#8a4b2a', N_C = '#2457c5', DZ = 0.02, D = BOX_DUCT, Y1 = D.y[1] + 0.004, CZ = D.d + 0.0035;
  const w = (pts, col) => ctx.wire(parent, pts, 0.0011, col);
  const down = (bx, tx, yIn, z1, col) => w([[bx, BB, z1], [bx, Y1, z1], [bx, Y1, DZ], [bx, yIn, DZ], [tx, yIn, DZ], [tx, Y1, DZ], [tx, Y1, 0.07], [tx, PB0 - lead, 0.07]], col);
  return [
    w([[gx - 0.003, 0.012, DZ], [gx - 0.003, BT + 0.026, DZ], [gx - 0.003, BT + 0.026, 0.056], [brk + 0.009, BT + 0.026, 0.056], [brk + 0.009, BT, 0.056]], N_C), // N：外圈、高一点
    w([[gx + 0.003, 0.012, DZ], [gx + 0.003, BT + 0.02, DZ], [gx + 0.003, BT + 0.02, 0.05], [brk - 0.009, BT + 0.02, 0.05], [brk - 0.009, BT, 0.05]], L_C), // L
    down(brk - 0.009, PLx, D.y[0] + 0.007, 0.05, L_C), // 空开左极 → 电源底下 L（外圈、低一点）
    down(brk + 0.009, PN, D.y[0] + 0.017, 0.056, N_C), // 空开右极 → 电源底下 N
    ductTrace(parent, [[(D.x[0] + D.x[1]) / 2, 0.035, CZ], [(D.x[0] + D.x[1]) / 2, BT + 0.023, CZ]], [L_C, N_C], { w: 0.0035 }),
    ductTrace(parent, [[brk, (D.y[0] + D.y[1]) / 2, CZ], [PN + 0.006, (D.y[0] + D.y[1]) / 2, CZ]], [L_C, N_C], { w: 0.0035 }),
  ];
}

// 箱里顶上的线（第 3、4 条方式二共用）：从 a（产品顶上的孔 / 分叉点）竖直上去进顶上横线槽，在线槽里横走到 b 的正上方，竖直下来到 b。
//   b 也可以是箱顶的进出口（y 比线槽高）：那就从线槽上沿出去。返回点列（安装板坐标）；线槽里那段在盖板上的虚线用 boxTopTrace
export function viaTop(a, b, { dz = 0 } = {}) {
  const yi = (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2 + dz, zi = BOX_TOP.z;
  const out = [a, [a[0], BOX_TOP.y[0] - 0.006, a[2]], [a[0], BOX_TOP.y[0] - 0.006, zi], [a[0], yi, zi], [b[0], yi, zi]];
  if (b[1] > BOX_TOP.y[1]) out.push([b[0], BOX_TOP.y[1] + 0.003, zi], [b[0], BOX_TOP.y[1] + 0.003, b[2]], b);
  else out.push([b[0], BOX_TOP.y[0] - 0.006, zi], [b[0], BOX_TOP.y[0] - 0.006, b[2]], b);
  return out.filter((p, i, arr) => !i || Math.hypot(p[0] - arr[i - 1][0], p[1] - arr[i - 1][1], p[2] - arr[i - 1][2]) > 1e-5);
}
// 顶上横线槽盖板上的虚线：从 x0 到 x1（这根线在线槽里走的那段），dy 上下错开一点（几根并排）
export const boxTopTrace = (parent, x0, x1, colors, dy = 0) => ductTrace(parent, [[x0, (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2 + dy, BOX_TOP.cover], [x1, (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2 + dy, BOX_TOP.cover]], colors, { w: 0.0035 });

// ---------- ④「两个『本地 / 飞奕』旋钮打到飞奕」那一步的高亮（第 3、4 条两种装法；2026-11-17 用户：「这按钮变化，最好加一个高亮，人眼能够抓到」） ----------
//   镜头飞到柜门、停稳以后：两个「本地 / 飞奕」旋钮外沿一圈橙色，往外扩散脉动 3 下（hold 秒）→ turn 秒从本地转到飞奕（缓入缓出）→ 转完「飞奕」挡位字换成橙底白字；
//   这一步里柜门上别的按钮、灯、「工频 / 变频」旋钮蒙一层门色变淡（铭牌不盖）；「工频 / 变频」自带的那圈黄色挡位牌（场景原有）另盖一圈门色，别让人以为高亮的是它。
//   橙圈只贴着旋钮银圈外沿那么大（11-03 用户嫌产品上的大光环丑；这里是用户点名要的高亮，收在旋钮本身）。
//   位置都按 ctrl-parts.js pumpStation 返回的 lever / vfLever 算（面板 0.2 × 0.3、顶上 5 cm 是铭牌，照那边的尺寸）。
//   用法：const kf = knobFocus(ctx, duty4Sw)；每帧 u = kf.tick(dt, 这一步在不在, 重放标记)：返回旋钮该转到哪（0 本地 ～ 1 飞奕）；不在这一步返回 null、高亮全收。
//   重放标记换了（plan-library.js 每次进这一步 / 点「重放本步」都新建 LIB.anim）就从头再放一遍
export function knobFocus(ctx, sws, { hold = 1.2, turn = 0.7 } = {}) {
  const { X } = ctx;
  const OR = '#ff7a1a';
  const ringM = new THREE.MeshBasicMaterial({ color: OR, transparent: true, depthWrite: false, toneMapped: false });
  const waveM = new THREE.MeshBasicMaterial({ color: OR, transparent: true, depthWrite: false, toneMapped: false });
  const veilM = new THREE.MeshStandardMaterial({ color: '#d3d6d8', roughness: 0.5, metalness: 0.1, transparent: true, opacity: 0.74, depthWrite: false }); // 柜门的颜色（library-kit.js 柜门 #d3d6d8）
  const doorM = mat('#d3d6d8', { rough: 0.5, metal: 0.1 });
  const cv = document.createElement('canvas');
  cv.width = 96; cv.height = 52;
  { const c = cv.getContext('2d'); c.fillStyle = OR; roundRect(c, 2, 2, 92, 48, 10); c.fill(); c.fillStyle = '#fff'; c.font = `bold 30px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('飞奕', 48, 28); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const litM = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const parts = sws.map((sw) => {
    if (!sw?.g || !sw.lever) return null;
    const { x: px, y: py } = sw.lever.position;
    const grp = new THREE.Group();
    grp.visible = false;
    sw.g.add(grp);
    const add = (geo, m, [x, y, z], order = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.renderOrder = order; grp.add(o); return o; };
    // 蒙层（三块拼成，中间挖出这个旋钮连同上面「本地/飞奕」小牌、下面挡位字那一块）：放在按钮、旋钮手柄前面
    const L = px - 0.044, R = px + 0.044, Bt = py - 0.04, T = 0.1, X0 = -0.1, X1 = 0.1, Y0 = -0.15;
    for (const [a, b, c, d] of [[R, X1, Y0, T], [X0, R, Y0, Bt], [X0, L, Bt, T]]) if (b - a > 1e-3 && d - c > 1e-3) add(new THREE.PlaneGeometry(b - a, d - c), veilM, [(a + b) / 2, (c + d) / 2, 0.034], 2);
    // 「工频 / 变频」旋钮的黄圈：盖一圈门色（黄圈 r 0.026、前面在 z 0.0045；银圈 r 0.02 比它高，照样露着）
    if (sw.vfLever) add(new THREE.RingGeometry(0.0198, 0.027, 40), doorM, [sw.vfLever.position.x, sw.vfLever.position.y, 0.0049]);
    const ring = add(new THREE.RingGeometry(0.0205, 0.0275, 48), ringM, [px, py, 0.0022], 1);
    const wave = add(new THREE.RingGeometry(0.0262, 0.0292, 48), waveM, [px, py, 0.0024], 1);
    const lit = add(new THREE.PlaneGeometry(0.03, 0.0162), litM, [px + 0.03, py - 0.028, 0.0026], 1); // 「飞奕」挡位字（面板上的字在 x +0.03、y −0.028）
    return { grp, ring, wave, lit };
  }).filter(Boolean);
  if (parts.length < sws.length) console.warn('④ 旋钮高亮：有的柜门按钮组没找到手柄，少画一组');
  const ease = (x) => x * x * (3 - 2 * x);
  let t = -1, key0 = null;
  return {
    tick(dt, on, key) {
      if (!on) {
        t = -1; key0 = null;
        for (const p of parts) p.grp.visible = false;
        return null;
      }
      if (key !== key0) (key0 = key), (t = -1);
      if (t < 0 && !X.isFlying?.() && !ctx.LIB?.installWide) t = 0; // 镜头还在往柜门飞（或 ④ 换地方先看全局那段，install-wide.js）：先摆在本地、圈亮着，停稳了再开始脉动、转
      if (t >= 0) t += dt;
      const k = t < 0 ? 0 : t, done = k >= hold + turn;
      const u = k <= hold ? 0 : done ? 1 : ease((k - hold) / turn);
      const ph = t >= 0 && k < hold ? (k / hold) * 3 % 1 : -1; // 脉动 3 下
      for (const p of parts) {
        p.grp.visible = true;
        p.ring.material.opacity = ph >= 0 ? 0.65 + 0.35 * Math.sin(ph * Math.PI) : 1;
        p.wave.visible = ph >= 0;
        if (ph >= 0) p.wave.scale.setScalar(1 + 0.75 * ph), (p.wave.material.opacity = 0.85 * (1 - ph));
        p.lit.visible = done;
      }
      return u;
    },
  };
}
