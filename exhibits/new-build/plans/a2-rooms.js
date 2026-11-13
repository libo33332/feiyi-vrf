// 方案库 · 序号 2「主机 + 室内温度计」和序号 4（= 1 + 2 + 3）共用的客房件（2026-11-09 01-1 窗口做）。
// 原文：4G温湿度「每个典型房间装一个」。A 楼的典型房间是 3F、4F 两间客房（lib-a.js 的 ROOMS：后墙 1.5 m 一台 4G 温湿度，下面家用 220V 插座插电源适配器，适配器转 24V）。
// 11-10 用户定的口径：插的是家用 220V 插座，插头是电源适配器（转 24V）。文字统一写「插 220V 插座（适配器转 24V）」，不再写「插 24V 电源」。
//   roomExtras(ctx, 方案号列表)：客房里原有的 220V 插座（插适配器之前就在墙上）、适配器的线接到温湿度出线口的那一小段、② 「已有插座」牌、③ 4G 温湿度说明牌和配套牌。
//     lib-a.js 画的适配器线只到离地 1.38 m，温湿度机身底边的出线口在 1.58 m，中间原来是断的（11-09 用户指出），这里补一段弯线接上，跟 r1p / r2p 一起出现。
//     步骤键：rsock「选作典型房间 · 已有插座」牌、rrec 4G 温湿度说明牌、rrule「4G 温湿度 × 1」配套牌（两间各一块）。插座本身不用键：没插适配器时一直在。
//   mountRooms(ctx, { modes, count })：⑥ 配套数量的「一排典型房间」。填几间就亮几间：第 1、2 间就是 3F、4F 原来那两间，再往西每层加一间（最多画 6 间，再多的只进清单）。
//     每间：地面、后墙、床和床头柜、220V 插座 + 适配器（转 24V）+ 弯线 + 4G 温湿度，头上一块「房间 n · 4G 温湿度 × 1」，蓝色飞线上云。新加的从上面落下来，减掉的升上去收起。
//     用法照 lib-row.js：const rooms = mountRooms(ctx, { modes: [5], count: () => LIB.qty?.rooms ?? 2 })；每帧 rooms.tick(dt, mode)；这一块写 roomRow: true；镜头框 rooms.box()。
// 第 4 条要用：roomExtras 已经按 [5, 7] 登记；mountRooms 由第 4 条自己调（modes: [7]）。
import { THREE } from '../kit/exhibit-kit.js';
import { block, pipe, mat } from '../kit/equipment.js';
import { hotelRoom } from './room-kit.js';
import { waves, link, BLUE } from '../signals.js';

export const ROOM_MAX = 6;
const SENSOR_DX = 3.4; // 4G 温湿度离床头一侧的距离（和 lib-a.js 原来两间一样：床从 x = -11.2 起，温湿度在 x = -7.8）
// 槽位 [床的 x, 楼层]：先 3F、4F 原来那两间，再往西每层加一间
const SLOTS = [[-11.2, 2], [-11.2, 3], [-15.3, 2], [-15.3, 3], [-19.4, 2], [-19.4, 3]];
const SOCKET = mat('#f4f4f1', { rough: 0.4 }), ADAPTER = mat('#2b2e31', { rough: 0.5 }), CORD = mat('#1e2124', { rough: 0.6 }), FRAME = mat('#7f8790', { rough: 0.6 }), HOLE = mat('#3a3f45', { rough: 0.6 });

// 墙上的 86 插座（床头柜旁、离地 1 m），sx 是温湿度的 x
function socket(parent, sx, y, z = -3.0) {
  block(parent, [sx - 0.043, y + 1.0, z], [sx + 0.043, y + 1.086, z + 0.01], SOCKET);
  // 插孔：两个扁孔 + 一个接地孔，近看认得出是插座
  for (const dx of [-0.016, 0.016]) block(parent, [sx + dx - 0.004, y + 1.05, z + 0.0095], [sx + dx + 0.004, y + 1.068, z + 0.0112], HOLE);
  block(parent, [sx - 0.005, y + 1.02, z + 0.0095], [sx + 0.005, y + 1.034, z + 0.0112], HOLE);
}
// 插座外框：深一点的边，远看也认得出这是个插座（装电源前后都在）
export function socketFrame(parent, sx, y, z = -3.0) {
  block(parent, [sx - 0.052, y + 0.991, z], [sx + 0.052, y + 1.095, z + 0.005], FRAME);
}
// 电源适配器（220V 转 24V）插在 220V 插座上，一根线顺墙往上：机身正面一圈浅色边 + 一颗绿色电源灯，近看认得出是个适配器（不是插座本身）
const ADAPTER_EDGE = mat('#4a4f55', { rough: 0.45 }), ADAPTER_LED = new THREE.MeshBasicMaterial({ color: '#52f07a', toneMapped: false });
function power(parent, sx, y, z = -3.0) {
  socketFrame(parent, sx, y, z);
  socket(parent, sx, y, z);
  block(parent, [sx - 0.027, y + 1.005, z + 0.01], [sx + 0.027, y + 1.08, z + 0.048], ADAPTER);
  block(parent, [sx - 0.024, y + 1.008, z + 0.048], [sx + 0.024, y + 1.077, z + 0.05], ADAPTER_EDGE);
  block(parent, [sx + 0.012, y + 1.06, z + 0.05], [sx + 0.018, y + 1.066, z + 0.052], ADAPTER_LED);
  pipe(parent, [[sx, y + 1.08, z + 0.025], [sx, y + 1.38, z + 0.025]], 0.005, '#1e2124');
}
// 适配器线的后半段：从上面那根线的顶端（离地 1.38 m）弯着接到温湿度机身底边正中的出线口（模型原点上方 0.0825 m、前面 0.02 m，量法照 main.js 屋面那台的 24V 线）
// y0 这间房的地面标高；zw 线所在的 z；zs 温湿度模型原点的 z
export function cord(parent, x, y0, zw, zs) {
  const pts = [[x, y0 + 1.375, zw], [x, y0 + 1.46, zw + 0.004], [x, y0 + 1.54, (zw + zs + 0.02) / 2], [x, y0 + 1.5825, zs + 0.0202]];
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, 0.0055, 6), CORD);
  parent.add(m);
  return m;
}

export function roomExtras(ctx, schemes = [5, 7]) {
  const { X, world, item, FLOORS, LIB } = ctx;
  return [2, 3].map((fi, j) => {
    const y = FLOORS[fi], sx = -11.2 + SENSOR_DX, n = fi + 1, key = `r${j + 1}p`;
    // 原有 220V 插座：适配器（r1p / r2p，lib-a.js 自带一个插座）插上之前单独画一个，装上之后让给 lib-a 那个，免得两个叠在一起闪
    const g = new THREE.Group();
    world.add(g);
    socket(g, sx, y);
    item(() => !LIB.installed.has(key), schemes, g);
    const fg = new THREE.Group(); // 插座外框：装电源前后都在
    world.add(fg);
    socketFrame(fg, sx, y);
    item(() => true, schemes, fg);
    // 适配器的线接到温湿度出线口：跟适配器一起出现；⑥ 画一排房间时原来这两间收起，线也收
    const cg = new THREE.Group();
    world.add(cg);
    cord(cg, sx, y, -2.975, -2.96);
    item(() => LIB.installed.has(key) && !ctx.roomRow(), schemes, cg);
    const sock = item('rsock', schemes, X.tag(world, `<b>${n}F 客房 · 选作典型房间</b><br>床头已有 220V 插座 · 插适配器（转 24V）就能用`, [sx - 0.62, y + 1.05, -2.85], 'tag tag-main tag-lib tag-note'));
    const rule = item('rrule', schemes, X.tag(world, '<b>4G 温湿度 × 1</b> · 每个典型房间一个', [sx, y + 2.1, -2.9], 'tag tag-main tag-lib tag-rule'));
    let rec = null;
    if (j === 0) rec = item('rrec', schemes, X.tag(world, '<b>4G 温湿度传感器</b><br>测房间实际温度、湿度<br>自带 4G 直接上云<br>插 220V 插座（适配器转 24V）', [sx + 0.8, y + 1.45, -2.85], 'tag tag-main tag-lib tag-note tag-rec'));
    return { sock, rule, rec, at: [sx, y + 1.5, -2.96] };
  });
}

// mountRooms 每间房里装什么：默认 4G 温湿度 + 220V 插座上的适配器（转 24V）+ 线（第 2、4 条）；别的条可以传 fit(g, sx, bx, k) 自己装（例如第 6 条装 F18G + 风盘），
//   返回 { label: 房间牌子上的字, tip: 上云飞线起点（房间局部坐标） }；more(n) 是填的数比画的多时那块牌子的字
const fit4G = (X) => (g, sx) => {
  power(g, sx, 0, -2.98);
  cord(g, sx, 0, -2.955, -2.965);
  X.tag(g, '220V 插座 · 适配器转 24V', [sx + 0.36, 1.04, -2.92], 'tag tag-dim'); // 次要牌：走近了才显示
  const d = X.product('4G温湿度', 2.2);
  d.position.set(sx, 1.5, -2.965);
  g.add(d);
  return { label: '4G × 1', tip: [sx, 1.62, -2.9] };
};
const more4G = (n) => `另有 <b>${n}</b> 间典型房间（画面只画 ${ROOM_MAX} 间，清单照填的数）`;

// tagY（可选，2026-11-12 第 2 条加）：第 k 间头上那块牌子的高度（房间里的 y），不传就是原来的 2.2（第 4、5、6 条照旧）
export function mountRooms(ctx, { modes, count, fit, more: moreText = more4G, tagY = () => 2.2 }) {
  const { X, world, LIB, FLOORS, SIG, CLOUDV } = ctx;
  const V3 = THREE.Vector3;
  const G = new THREE.Group();
  G.userData.campusSkip = true; // 不归到哪栋楼里，也不被虚化
  G.visible = false;
  world.add(G);
  const FLOOR = mat('#e6dccb', { rough: 0.85 }), WALL = mat('#f1efea', { rough: 0.9 });
  const n = () => Math.max(1, Math.min(ROOM_MAX, Math.round(count() || 1)));
  const put = fit ?? fit4G(X);
  const slots = SLOTS.map(([bx, fi], k) => {
    const y = FLOORS[fi], sx = bx + SENSOR_DX;
    const g = new THREE.Group();
    G.add(g);
    block(g, [bx - 0.15, 0, -2.99], [bx + 3.85, 0.03, 0.5], FLOOR); // 一间 4 m 宽，间与间留 0.1 m 缝
    block(g, [bx - 0.15, 0.03, -3.0], [bx + 3.85, 2.75, -2.98], WALL);
    hotelRoom(g, bx, 0.03, -2.98, { floor: [-0.15, 3.85, 3.49], partition: -0.15, desk: false, wardrobe: false, lounge: { dx: 2.95, dz: 2.6 } }); // 一间 4 m：西边隔墙，书桌、衣柜放不下
    const { label, tip: tp } = put(g, sx, bx, k);
    X.tag(g, `<b>房间 ${k + 1}</b> · ${label}`, [sx - 0.2, tagY(k), -2.9], 'tag tag-main tag-lib tag-rule');
    const tip = new THREE.Object3D();
    tip.position.set(...tp);
    g.add(tip);
    return { g, y, s: k < 2 ? 1 : 0, wv: waves(g, tp, { size: 0.35 }), ln: link(SIG, tip, CLOUDV, { color: BLUE, lift: 1.0, dots: 3, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }) };
  });
  // 填的比画的多：3F 那排房间下方一块牌子「另有 x 间」
  const more = X.tag(G, '', [SLOTS[2][0] + 1.6, FLOORS[2] - 0.4, -2.6], 'tag tag-main tag-lib tag-warn');
  const moreEl = more.element;
  let live = false;
  function tick(dt, mode) {
    live = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.roomRow;
    G.visible = live;
    const m = n(), total = Math.round(count() || 1);
    slots.forEach((sl, k) => {
      const on = live && k < m;
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(0, sl.y + (1 - sl.s) * 1.4, 0);
      sl.wv(dt, on ? 1 : 0, X.camera);
      sl.ln(dt, on && sl.s > 0.9 ? 1 : 0, X.camera);
    });
    const extra = live && total > ROOM_MAX;
    more.userData.hidden = !extra;
    more.visible = extra;
    const txt = extra ? moreText(total - ROOM_MAX) : '';
    if (moreEl.innerHTML !== txt) moreEl.innerHTML = txt;
  }
  // 镜头：6 间都框进来（加减房间时不用重新取景）
  const box = () => new THREE.Box3(new V3(SLOTS[4][0] - 0.4, FLOORS[2], -3.0), new V3(SLOTS[0][0] + 3.95, FLOORS[3] + 2.9, 0.5));
  return { tick, box, live: () => live };
}
