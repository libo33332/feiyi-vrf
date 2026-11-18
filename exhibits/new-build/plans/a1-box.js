// 方案库第 1 条「单控主机 + 天气预报」方式二「新加飞奕箱」的三维件（a1.js 的 ways[1] 用）。
// 2026-11-13 用户清单：箱子（标准箱）、30W开关电源、W01P；南向 4G；「安装流程多了一个外加一个飞奕柜子，就放在主机旁边就行」。
// 11-13 下午用户返工：「上面都已经标注了一台主机对应一台。但是你增加的箱子中有两台，注意细节！」「而且没有体现连接线路」——
//   改成每台主机一个飞奕箱（30W开关电源 × 1 + W01P × 1），箱里每根线从哪个端子到哪个端子都画出来。
// 摆法：每台主机控制柜（cc，装在主机筒体上方）南边挨着挂一个飞奕标准箱（门上贴飞奕标），门都朝东、底边对齐、前脸齐平，中间空 2 cm。
//   两台主机一样大、控制柜在同一个位置，所以 2# 的箱子在 2# 主机控制柜旁边同样的位置。南边是主机端盖法兰，只有三十来厘米，箱子做成 0.30 × 0.40 × 0.16 m。
// 箱子安装板坐标（FI）：x -0.15～0.15（+x 往北，挨着主机控制柜那头）、y 离箱底、z 离安装板。一条导轨 y 0.13：
//   W01P（1.2 倍，x -0.03）在南、30W开关电源（1.2 倍，x 0.045）在北，中间空 38 mm 走 24V 线。
// 箱里的线（照第 3 条 a3.js：贴着安装板、横平竖直、拐直角，不从产品正面穿过，细线用颜色分，两两不交叉）：
//   220V：深灰护套线从主机控制柜端子排下来、出柜底格兰头、从两个柜子底下过来，进箱底格兰头（x 0.11），往上 5 cm 分成棕（L）、蓝（N），接 30W 底下（11-13 改）
//     沿北边往上、拐过来从顶上接 30W开关电源的进线端子；
//   24V：30W开关电源顶上出线端子出红（+）、黑（−），往上、往南到 W01P 上方，接 W01P 顶上的电源插头（DC24V）（11-13 改：原来从底下出，和模型的端子反了）；
//   485：W01P 底下的 RTU 口（绿色端子）出绿线，往下拐、贴着 W01P 南边上去、沿箱顶下面往北，从北侧板格兰头出箱，在 2 cm 空当里往下、进主机控制柜南侧板，
//     沿柜里中间的线槽、竖线槽到主控板的 485 口（原有主机控制柜里只走线，不装我们的东西）；
//   4G：W01P 前面底下的天线口出细黑线，往下、贴着安装板往南、沿南边上去，从箱顶格兰头出去接吸盘天线。
//   接线端子的位置照产品库模型：W01P 顶上电源插头、底下 485 端子和天线口（chiller-panels.js 的 W01G_PORT 实测），30W开关电源顶上进线、底下出线（lib-a.js 的画法）。
// 空气开关：用户清单里没写，先不画（大脑去问用户）。
// 步骤键（n = 1、2）：fyspot（② 预留位）fyb n（挂空箱）fyi n（30W + W01P）fyp n（220V、24V）fyw n（485：柜里 + 空当）fyv n（485：箱里）fya n（天线）。
// ⑥ 配套数量：主机换成一排复制的（lib-row.js），这里照它的排法每台主机旁边各复制一个装好的箱子（真的两个箱子这一块藏起来），天线各连云平台。
// 柜门：主机控制柜的门合页在南边，开到 112° 时正好挡在飞奕箱前面——看箱子里面时主机控制柜关着门，看柜里时箱子在门后面。
// 2026-11-15 第 2 条「主机 + 室内温度计」方式二也用这个箱子（第 4 条随后也用），加三个可选参数，不传就是第 1 条原来的样子：
//   pre：步骤键、柜门名、镜头名的前缀（默认 fy）。上面写的 fyspot / fyb n……、门 fy1 / fy2、镜头 fyspot / fybox / fyin / fy485a / fyant / fy2 / fyall / fyrec / fyc1 都是「pre + 后半截」；
//     VIEW、柜门是各条方案共用的一张表，?lib=1&libAll 几条都建时不换前缀会互相盖掉（第 2 条传 b2fy）。
//   fxDown、fxHand：⑤ 橙色下发飞线（云平台 → 1# 箱顶天线）、485 光点（1# 的 W01P → 主控板）各自的起止秒（默认 1.6～2.9、2.6～3.4，第 1 条的时间线）。
//   rowTag：⑥「飞奕箱 × n · 每台主机一个」那块牌放哪。默认 'side' = 1# 箱子东南、往下（第 1 条原来的位置，近景）；
//     'under' = 1# 主机（最东边、画面最右最低那台）机座东南角脚下，牌子右上角对着这个点、往左下挂。第 2 条 ⑥ 先看全景（机房一排 + 楼上客房一排），
//     主机只有几十像素，牌子放原来的位置会把 1# 主机整个盖住；挂在脚下远近都不盖主机，也不会伸到 1# 右边被画面边切掉（台数多时 1# 贴着右边）。
// 数字都是教学示意。
import { pipe, block, cyl, M as MAT } from '../kit/equipment.js';
import { W01G_LEDS } from '../chiller-panels.js';
import { led } from '../parts.js';
import { cloneVisual } from '../lib-icons.js';
import { ROW_MAX } from '../lib-row.js';
import { loc, loc1, B1 as MR } from './loc-tag.js'; // 牌子先写在哪（11-17 用户：标签描述增加位置指引）；本文件 B1 是 1# 主机那套，位置名改叫 MR

export function mountBoxes(ctx, { M, isNew, pre = 'fy', fxDown = [1.6, 2.9], fxHand = [2.6, 3.4], fxDownSpeed = 0.6, rowTag = 'side' }) {
  const { X, THREE, LIB, world, item, anim, door, W01, V, SIG, CLOUDV, link, waves, pulse, BLUE, ORANGE, GREEN, psu30, CHLS, cabBox, ptBox, union, VIEW } = ctx;
  const V3 = THREE.Vector3;
  const has = (k) => LIB.installed.has(k);
  const SPOTS = []; // 每个箱子的预留位（② 现场预设、④ 总览的浅蓝占位框），交给方案当总览气泡的目标（11-18）
  const TG = 'tag tag-main tag-lib';
  const DOT = '#b8ffcf';
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const html = (t, h) => t.element.innerHTML !== h && (t.element.innerHTML = h);
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const tourI = () => LIB.tourI ?? 0;
  const not6 = (k) => () => has(k) && LIB.stage !== 6;
  const stepIs = (k) => () => LIB.stage === 4 && LIB.anim.has(k);
  const nm = (k) => `${pre}${k}`; // 步骤键、柜门名、镜头名 = 前缀 + 后半截

  // ---------- 尺寸 ----------
  const W = 0.3, H = 0.4, D = 0.16, GAP = 0.02, R = 0.13, K = 1.2;
  const c0 = W01[0].cc;
  const BX = -(c0.w / 2 + GAP + W / 2), BZ = c0.d / 2 - D / 2; // 箱子中心在主机控制柜坐标里的位置（柜子局部 x 往北，负的往南；z 往东，前脸对齐）
  const SW = -c0.w / 2, BWALL = W / 2 + BX; // 主机控制柜南侧板外面、飞奕箱北侧板外面（主机控制柜坐标 x）
  const PS_X = 0.045, WP_X = -0.03; // 30W开关电源、W01P 的中心 x（箱子安装板坐标）
  const PS_TOP = R + 0.09 * K, W_TOP = R + 0.135 * K; // 30W开关电源顶 0.238、W01P 顶 0.292
  const T485 = [WP_X, R + 0.0136, 0.012 + 0.0323 * K], SMA = [WP_X + 0.001, R, 0.012 + 0.073 * K]; // W01P 底下 485 端子、前面天线口（chiller-panels.js 的 W01G_PORT）
  const Y485 = 0.33; // 485 线在箱里、柜里出侧板的高度（30W、W01P 顶上那几根线的上面）
  // 材质：柜里、箱里的 485 线是发光的绿（照 lib-a.js 方式一的 W485），细线不发光看不出来
  const W485 = new THREE.MeshStandardMaterial({ color: '#1fa855', emissive: '#1fa855', emissiveIntensity: 0.35, roughness: 0.5 }); // 比 GREEN 深一点：浅绿发光在白色安装板上发白，看不清（11-13 截图查到）
  // 柜里、箱里的线用 lib-a.js 的细导线（ctx.wire：横平竖直、圆弧拐角，11-13 用户「连接线不要这么粗糙」）；没有就退回 pipe
  const fine = ctx.wire ?? ((parent, pts, r, col) => pipe(parent, pts, r, col));
  const g485 = (parent, pts, r = 0.0018) => Object.assign(fine(parent, pts, r, GREEN), { material: W485 });
  const RED = '#d8322b', BLK = '#1d1f22', BRN = '#8a4b2a', BLU = '#2457c5', SHEATH = '#4a4f55', ANTW = '#16181a';
  const thin = (parent, pts, col) => fine(parent, pts, 0.0011, col);

  // 箱外、跨柜子的线放进一个不归楼的组（世界坐标）
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = [M];
  world.add(G);
  const gland = (parent, p, axis) => cyl(parent, 0.008, 0.012, p, MAT.dark, { axis, segments: 12 }); // 穿线的格兰头

  // ---------- 一台主机一个箱子 ----------
  function makeBox(i) {
    const n = i + 1, C = W01[i], cc = C.cc, ctl = C.ctl;
    const FB = X.cabinet({ at: V(cc, [BX, 0, BZ]), rotY: Math.PI / 2, w: W, h: H, d: D, plate: ['飞奕', '标准箱'], name: `${MR} · ${n}# 主机控制柜旁 · 飞奕标准箱`, near: true, fly: true });
    FB.g.userData.lib = [M];
    door(nm(n), FB);
    item(() => has(nm(`b${n}`)) && LIB.stage !== 6, [M], FB.g); // ⑥ 换成一排复制的
    const FI = FB.inside, FZP = FI.position.z, HOME = FB.g.position.clone();
    const st = { drop: 0 };
    anim(nm(`b${n}`), [M], (u) => (st.drop = 1 - ease(u)), 0.9); // 挂箱那一步：箱子从上面落到位
    ctx.newBox?.(nm(`b${n}`), FB.g, () => st.drop < 0.001); // 落到位那一刻起浅蓝闪两下，表示是新加的（11-18 用户，lib-a.js 的 newBox）
    block(FI, [-0.118, R, 0], [0.118, R + 0.03, 0.012], MAT.steel); // 导轨（标准箱自带）
    for (const x of [-0.105, 0.105]) block(FB.g, [x - 0.012, -0.07, -D / 2], [x + 0.012, 0, -D / 2 + 0.03], MAT.steel); // 底下两个支架，落在主机筒体上（和旁边控制柜一样）
    // 坐标换算：箱子安装板 → 主机控制柜 → 世界（箱子在原位时）；主机控制柜 z → 箱子安装板 z
    const B2C = ([x, y, z]) => [x + BX, y, FZP + z + BZ];
    const CW = (p) => V(cc, p), BW = (p) => V(cc, B2C(p)), toB = (zc) => zc - FZP - BZ;

    // 产品：30W开关电源（不出名字牌：牌子会压住它上下的线；③ 配套牌、讲解条里有名字）、W01P（名字牌在箱顶上面）
    psu30(FB, [PS_X, R], { scale: K, key: nm(`i${n}`), schemes: [M], label: false });
    const w = X.din(FB, 'W01P', [WP_X, R], { scale: K, text: loc(`${MR} · ${n}# 主机控制柜旁 · 飞奕标准箱`, '<b>W01P</b>：读主机运行数据、远程改出水温度'), labelAt: [0.03, H - R + 0.03, 0.1] });
    Object.assign(w.userData, { lib: [M], libOnly: true, lift: 0.12, when: () => has(nm(`i${n}`)), key: nm(`i${n}`) }); // key：④ 箱里卡装那步「挂上沿 → 压下卡扣」（lib-a.js sharedTick，11-18 照第 1 条柜里的 W01P）
    const leds = W01G_LEDS.map((p, k) => led(w, p, ['#52f07a', '#52f07a', '#3fb6ff', '#ff3b2f'][k], { size: [0.0034, 0.0016] }));

    // 220V（fyp）：箱里——护套线进箱底格兰头往上 5 cm，分成棕（L）、蓝（N），接 30W开关电源**底下**的进线端子「N L」
    //   （11-13 大脑改：核了产品库 30W开关电源模型，220V 的「N L」在底下、24V 的「−V +V」在顶上；原来画反了）。N 在南 x PS_X − w·0.15、L 在北 x PS_X + w·0.25（和 lib-a.js 的 psu 一样）
    const ZS = toB(cc.inside.position.z + 0.03); // 护套线在柜里、柜底下走的 z（主机控制柜安装板前 3 cm）换到箱子里
    const pIn = [
      pipe(FI, [[0.11, 0, ZS], [0.11, 0.05, ZS]], 0.004, SHEATH),
      thin(FI, [[0.116, 0.05, ZS], [0.116, 0.09, ZS], [PS_X + 0.0105, 0.09, ZS], [PS_X + 0.0105, 0.09, 0.05], [PS_X + 0.0105, R, 0.05]], BRN), // L：外道（高一点），不和 N 交叉
      thin(FI, [[0.106, 0.05, ZS], [0.106, 0.084, ZS], [PS_X - 0.0063, 0.084, ZS], [PS_X - 0.0063, 0.084, 0.05], [PS_X - 0.0063, R, 0.05]], BLU),
      gland(FI, [0.11, 0.006, ZS], 'y'),
    ];
    // 24V（fyp）：30W开关电源**顶上**的出线端子（−V 在南 x PS_X − w·0.25、+V 在北 x PS_X + w·0.25）→ 往上 → 往南到 W01P 上方 → 往下插进 W01P 顶上电源插头
    //   红在外道（高一点、落在南边那个脚）、黑在里道，两根不交叉
    pIn.push(
      thin(FI, [[PS_X + 0.0105, PS_TOP, 0.05], [PS_X + 0.0105, 0.316, 0.05], [WP_X - 0.003, 0.316, 0.05], [WP_X - 0.003, 0.316, 0.06], [WP_X - 0.003, W_TOP, 0.06]], RED),
      thin(FI, [[PS_X - 0.0105, PS_TOP, 0.05], [PS_X - 0.0105, 0.31, 0.05], [WP_X + 0.003, 0.31, 0.05], [WP_X + 0.003, 0.31, 0.06], [WP_X + 0.003, W_TOP, 0.06]], BLK),
    );
    item(nm(`p${n}`), [M], ...pIn);
    // 220V（fyp）：柜里、柜外——主机控制柜端子排最北那一位往下 → 柜底格兰头 → 两个柜子底下往南 → 箱底格兰头
    const zs = cc.inside.position.z + 0.03, YU = -0.03;
    const pOut = [[0.142, 0.087, zs], [0.142, 0, zs], [0.142, YU, zs], [0.11 + BX, YU, zs], [0.11 + BX, 0, zs]].map(CW);
    item(not6(nm(`p${n}`)), [M], pipe(G, pOut, 0.004, SHEATH), gland(G, CW([0.142, 0.006, zs]), 'y'));

    // 485（fyw）：柜里——主控板 485 口 → 沿竖线槽下来 → 沿中间线槽往南 → 南侧板格兰头出柜 → 在两个柜子中间的 2 cm 空当里往上 → 飞奕箱北侧板格兰头
    //   （11-13 先走顶上线槽：镜头从上往下看，被柜顶的檐挡住只剩一小段；中间线槽这一路从正面看得全）。线槽盖在安装板前 0.028，线走在它前面一点
    const zb = ctl.labelAt.port[2] - 0.03, zw = cc.inside.position.z + 0.034, YM = 0.19;
    const aCab = [[-0.065, 0.322, zb + 0.006], [-0.05, 0.322, zb + 0.006], [-0.05, 0.322, zw], [-0.043, 0.322, zw], [-0.043, YM, zw], [SW - GAP / 2, YM, zw], [SW - GAP / 2, Y485, zw], [BWALL, Y485, zw]].map(CW);
    item(not6(nm(`w${n}`)), [M], g485(G, aCab), gland(G, CW([SW, YM, zw]), 'x'), gland(G, CW([BWALL, Y485, zw]), 'x'));
    // 485（fyv）：箱里——北侧板进来 → 沿箱顶下面往南 → 贴 W01P 南边下来 → 拐到 W01P 底下 → 往前到端子 → 往上接 485 端子
    const ZW = toB(zw);
    const aBox = [[0.15, Y485, ZW], [WP_X - 0.028, Y485, ZW], [WP_X - 0.028, 0.115, ZW], [WP_X, 0.115, ZW], [WP_X, 0.115, T485[2]], [WP_X, T485[1], T485[2]]];
    item(nm(`v${n}`), [M], g485(FI, aBox));
    const c485 = path([...aBox.map(BW)].reverse().concat([...aCab].reverse().slice(1))); // 0 在 W01P、1 在主控板（G 的坐标）
    const hand = pulse(G, c485, { color: DOT, r: 0.007 }); // 光点

    // 4G（fya）：W01P 天线口 → 往下 → 贴安装板往南 → 沿南边上去 → 箱顶格兰头 → 吸盘天线
    const antG = new THREE.Group();
    FB.g.add(antG);
    const AX = -0.125, ZA = 0.025;
    const antWire = thin(FI, [SMA, [SMA[0], 0.1, SMA[2]], [SMA[0], 0.1, ZA], [AX, 0.1, ZA], [AX, H - 0.005, ZA]], ANTW);
    gland(antG, [AX, H + 0.004, FZP + ZA], 'y');
    cyl(antG, 0.014, 0.008, [AX + 0.03, H + 0.024, FZP + ZA], MAT.dark, { segments: 16 }); // 吸盘（天线线从格兰头出来往北一点接上）
    cyl(antG, 0.005, 0.18, [AX + 0.03, H + 0.118, FZP + ZA], MAT.dark, { segments: 8 });
    pipe(antG, [[AX, H + 0.01, FZP + ZA], [AX, H + 0.02, FZP + ZA], [AX + 0.03, H + 0.02, FZP + ZA]], 0.0018, ANTW);
    const tip = new THREE.Object3D();
    tip.position.set(AX + 0.03, H + 0.21, FZP + ZA);
    antG.add(tip);
    item(nm(`a${n}`), [M], antG, antWire);
    const up = link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });
    const wv = waves(FB.g, tip.position.toArray(), { size: 0.3 });

    // ② 预留位：箱子大小的半透明白块 + 12 条亮绿棱（只画绿色半透明块，落在绿色主机上看不出来）
    const spot = new THREE.Group();
    spot.position.copy(HOME).add(new V3(0, H / 2, 0));
    spot.quaternion.copy(FB.g.quaternion);
    G.add(spot);
    spot.add(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })));
    const EDGE = new THREE.MeshBasicMaterial({ color: '#35c46a', toneMapped: false }), t = 0.008, half = [W / 2, H / 2, D / 2];
    for (const [ax, size] of [[0, [W, t, t]], [1, [t, H, t]], [2, [t, t, D]]]) {
      const o = [0, 1, 2].filter((k) => k !== ax);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const p = [0, 0, 0];
        p[o[0]] = a * half[o[0]];
        p[o[1]] = b * half[o[1]];
        const m = new THREE.Mesh(new THREE.BoxGeometry(...size), EDGE);
        m.position.set(...p);
        spot.add(m);
      }
    }
    item(() => ((has(nm('spot')) && !(LIB.stage === 2 && tourI() === 0)) || (isNew() && !!ctx.ovNow?.())) && !has(nm(`b${n}`)), [M], spot);
    SPOTS.push(spot);
    ctx.ovSpot?.(spot); // ④ 总览那一步（方式二）：同一个预留位换成浅蓝占位框、一亮一暗，标出箱子要挂在哪（11-18 用户，lib-a.js 的 ovSpot）
    return { n, cc, FB, HOME, st, leds, hand, tip, up, wv, spot, BW, CW, zw, G, c485 };
  }
  const B = [makeBox(0), makeBox(1)];
  // 借用自查（lib-a.js 的 deps）只认 item() / anim() 按名字登记过的步骤键：下面几个键上面是用函数判断的（预留位、箱里产品、485 柜里那段），这里按名字补登记一下，不带物体，画面不变
  for (const k of ['spot', 'i1', 'w1', 'i2', 'w2']) item(nm(k), [M]);
  const [B1, B2] = B, c1 = B1.cc, c2 = B2.cc, FB1 = B1.FB, FB2 = B2.FB;

  // ---------- 牌子 ----------
  // ② 预留位（1# 旁边；牌子放在预留位南边：上面是 1# 主机控制柜的「已有：主控板 485 通讯口」牌）
  const SPOT_TAG = B1.BW([-W / 2 - 0.3, H * 0.7, 0.1]);
  item(() => has(nm('spot')) && !has(nm('b1')) && LIB.stage === 2 && tourI() === 1, [M], X.tag(G, loc(`${MR} · 1# 主机控制柜旁`, '<b>预留</b>：飞奕标准箱挂这里（每台主机控制柜旁各一个）'), SPOT_TAG, `${TG} tag-note`));
  // ③ 巡看：第 1 站两台主机各一个箱子（每个箱子头上一块配套牌）；第 2 站 1# 的箱子拉近看（配套牌 + 说明牌）；第 3 站 1# 主机控制柜只走线
  const seg3 = (...i) => () => LIB.stage === 3 && i.includes(tourI());
  const RULE = (n) => loc(`${MR} · ${n}# 主机控制柜旁`, '<b>每台主机一套</b>：飞奕标准箱 × 1 + 30W开关电源 × 1 + W01P × 1'); // 11-17：和清单「飞奕标准箱（外箱）」一个叫法
  item(seg3(0, 1), [M], X.tag(FB1.g, RULE(1), [0, H + 0.36, 0], `${TG} tag-rule`));
  item(seg3(0), [M], X.tag(FB2.g, RULE(2), [0, H + 0.36, 0], `${TG} tag-rule`));
  const REC_AT = [-W / 2 - 0.42, H * 0.5, D / 2 + 0.24];
  item(seg3(1), [M], X.tag(FB1.g, loc(`${MR} · 1# 主机控制柜旁 · 新加飞奕标准箱`, '<b>W01P</b>：读主机数据、远程改出水温度，4G 上云 · 30W开关电源供 24V'), REC_AT, `${TG} tag-note tag-rec`));
  const NOTE_C1 = [0.04, c1.h + 0.2, c1.d / 2 + 0.05]; // 1# 主机控制柜头上（这一块 quiet，柜子自己的「点击开门」牌收着）
  item(seg3(2), [M], X.tag(c1.g, loc(`${MR} · 1# 主机控制柜（原有）`, '<b>柜里不装东西</b>：主控板 485 线拉到旁边飞奕标准箱'), NOTE_C1, `${TG} tag-note tag-rec`));
  // ④ 这一步装的线
  // 11-15：下面两块「柜底 / 箱底下面」的牌原来放在底边往下 9 cm，镜头把箱子贴着讲解条上沿取景，牌子正好落到讲解条后面、被自动收起，一直没出来过
  //   （第 1、2 条走查都查到）；往上挪到紧贴护套线 / 箱底，落在取景范围里（VIEW 的 in 往下框到 -0.06）
  const UNDER = B1.CW([(SW + BWALL) / 2, -0.055, c0.d / 2 + 0.1]); // 两个柜子中间、柜底下那根护套线的下面
  item(stepIs(nm('p1')), [M], ((t) => (t.center.set(0.5, 1), t))(X.tag(G, loc1(`${MR} · 主机控制柜 → 飞奕标准箱`, '220V 护套线，进箱底'), UNDER, TG))); // 底边对着锚点往上排：整页时原来压到讲解条上沿（11-17）
  // 11-15：这块原来在柜顶上 14 cm，镜头（485a）只框到柜顶上 2 cm；首页嵌着时左上角没有方案小卡、柜顶贴着画面上沿，牌子被切掉、自动收起。压到柜顶上 5 cm，镜头框到 8 cm
  item(stepIs(nm('w1')), [M], X.tag(c1.g, loc(`${MR} · 1# 主机控制柜里`, '485 线：主控板 485 口 → 中间线槽 → 穿侧板 → 飞奕标准箱'), [-0.06, c1.h + 0.05, c1.d / 2 + 0.05], TG));
  item(stepIs(nm('v1')), [M], X.tag(FB1.g, loc(`${MR} · 1# 主机旁飞奕标准箱里`, '485 线 → W01P 底下的 485 端子'), [0, -0.035, D / 2 + 0.06], TG));
  item(stepIs(nm('a1')), [M], X.tag(FB1.g, loc(`${MR} · 1# 主机旁飞奕标准箱顶`, '天线线 → 4G 吸盘天线'), [0.06, H + 0.27, 0], TG));

  // ---------- ⑥ 一排主机旁边各一个箱子（照 lib-row.js 的排法和动画：1 台在 1# 的位置，2 台在原来两台的位置，3 台以上在 x -5.2～-16.4 均匀排开） ----------
  //   第 1 条没给 lib-row.js 传 span，用的是它的默认值；它改了排法，这里跟着改
  const CHL_X = CHLS.map((c) => c.gx), DXB = B1.HOME.x - CHL_X[0];
  const rowX = (n) => (n === 1 ? [CHL_X[0]] : n === 2 ? [...CHL_X] : Array.from({ length: n }, (_, k) => -5.2 + ((-16.4 + 5.2) * k) / (n - 1)));
  const count = () => Math.max(1, Math.min(ROW_MAX, LIB.rowN ?? 2));
  const ROWG = new THREE.Group();
  ROWG.userData.campusSkip = true;
  ROWG.visible = false;
  world.add(ROWG);
  const RS = { slots: null, frames: 0, sig: '' };
  const meshCount = (o) => { let k = 0; o.traverse((x) => x.isMesh && k++); return k; };
  function buildRow() {
    const src = FB1.g, sig = String(meshCount(src));
    if (RS.slots && RS.sig === sig) return;
    if (RS.slots) for (const sl of RS.slots) (sl.up(10, 0, X.camera), sl.wv(10, 0, X.camera), ROWG.remove(sl.g)); // 先把旧一排的上云飞线、电波收掉再丢（飞线在 SIG 组里，不收就停在半空，见 lib-row.js 的 build）
    RS.sig = sig;
    RS.slots = Array.from({ length: ROW_MAX }, (_, k) => {
      const map = new Map(), cl = cloneVisual(src, map);
      cl.position.copy(B1.HOME); // 复制件在 1# 箱子的原位（世界坐标），组只管往东西挪、往下落
      cl.visible = true;
      for (const pg of [...(X.pieces['W01P'] ?? []), ...(X.pieces['30W开关电源'] ?? [])]) { // 产品件正在长出来时也按装好的样子复制
        const m = map.get(pg);
        if (m) (m.visible = true), m.scale.setScalar(1), (m.position.y = pg.userData.home ?? pg.position.y);
      }
      const pv = map.get(FB1.pivot);
      if (pv) pv.rotation.y = -1.95; // 门开着，看得到里面
      const g = new THREE.Group();
      g.add(cl);
      ROWG.add(g);
      const tip = map.get(B1.tip) ?? new THREE.Object3D();
      return { g, x: rowX(2)[k] ?? CHL_X[1], s: k < 2 ? 1 : 0, up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.7, dots: 3, speed: 0.45, opacity: 0.8, near: 0.03, far: 0.12 }), wv: waves(cl, B1.tip.position.toArray(), { size: 0.3 }) }; // 天线尖在 antG 里，antG 在箱子原点，坐标和箱子一样
    });
  }
  const t6 = X.tag(G, '', [0, 0, 0], `${TG} tag-rule`);
  if (rowTag === 'under') t6.center.set(1, 0); // 牌子右上角对着锚点，往左下挂
  const ROW_SOUTH = (ctx.CHL_Z ?? B1.HOME.z) + 1.5; // 一排主机机座的南沿（lib-row.js 机座 z 到 +1.45）

  // ---------- 镜头（柜门朝东，箱子在主机控制柜南边；两个柜门的合页都在南边，往东南开） ----------
  const CW1 = B1.CW;
  VIEW[nm('spot')] = () => ({ box: union(cabBox(c1, 0.05), new THREE.Box3().setFromObject(B1.spot), ptBox(SPOT_TAG, 0.15)), dir: [1, 0.3, 0.42] }); // 预留位（箱子还没挂，FB 在上面等着落下来，不能用 cabBox(FB)）
  VIEW[nm('box')] = () => ({ box: union(cabBox(c1, 0.15), cabBox(FB1, 0.3)), dir: [1, 0.3, 0.38] });
  VIEW[nm('in')] = () => ({ box: union(cabBox(FB1, 0.05), ptBox(B1.BW([0.11, -0.03, 0.03]), 0.03)), dir: [1, 0.14, -0.22], pad: 1.02 }); // 正对箱里看（照 a3.js 的 p3box），连箱底的 220V 格兰头
  VIEW[nm('485a')] = () => ({ box: union(cabBox(c1, 0.08), ptBox(CW1([SW - GAP / 2, Y485, B1.zw]), 0.05)), dir: [1, 0.28, -0.3], pad: 1.0 }); // 柜顶上留 8 cm 给这一步的说明牌
  VIEW[nm('ant')] = () => ({ box: cabBox(FB1, 0.32), dir: [1, 0.32, -0.22], pad: 1.02 });
  VIEW[nm('2')] = () => ({ box: union(cabBox(c2, 0.15), cabBox(FB2, 0.35)), dir: [1, 0.3, 0.38] });
  VIEW[nm('all')] = () => ({ box: union(cabBox(c1, 0.1), cabBox(c2, 0.1), cabBox(FB1, 0.55), cabBox(FB2, 0.55)), dir: [1, 0.55, 0.45] });
  VIEW[nm('rec')] = () => ({ box: union(cabBox(FB1, 0.4), ptBox(V(FB1, REC_AT), 0.22)), dir: [1, 0.2, -0.2] });
  VIEW[nm('c1')] = () => ({ box: union(cabBox(c1, 0.1), cabBox(FB1, 0), ptBox(V(c1, NOTE_C1), 0.12)), dir: [1, 0.26, -0.42] }); // ③ 第 3 站：1# 主机控制柜开着门、头上的说明牌

  // ⑤ 下发（橙）：云平台 → 1# 箱顶天线（fxDown 那一段）
  const down = link(SIG, CLOUDV, B1.tip, { color: ORANGE, lift: 0.6, dots: 3, speed: fxDownSpeed, opacity: 0.95, near: 0.035, far: 0.13 }); // fxDownSpeed：点飞多快（第 1、2 条 11-16 放慢传 0.3，第 4 条照旧 0.6）

  // ---------- 每帧 ----------
  let T = 0, lastSeg = null;
  function tick(dt, mode, { fxT, fx }) {
    T += dt;
    const on = LIB.open && mode === M && isNew(), st = LIB.stage;
    // 1# 主机控制柜的门跟着巡看走（只在换站那一下摆，中途自己点柜门开关不会被拉回来）：② 第 1 站看 485 口开门、第 2 站看预留位关门；③ 只有第 3 站（看柜里）开门
    const seg = on && (st === 2 || st === 3) ? `${st}:${tourI()}` : null;
    if (seg && seg !== lastSeg) X.toggle(c1, st === 2 ? tourI() === 0 : tourI() === 2);
    lastSeg = seg;
    const hideUp = !!LIB.plan?.stages?.[st]?.hideUplink;
    for (const b of B) {
      b.FB.g.position.set(b.HOME.x, b.HOME.y + b.st.drop * 0.3, b.HOME.z);
      // ② 推荐产品（setStage(3)）、③ 节能效益（setStage(5)，全显示）：箱子自己的「点击开门 / 关门」小牌收起——② 巡看时柜门由镜头那一站摆好，这块小牌挂在箱顶上，
      //   和配套原则牌、说明牌挨着叠在一起（11-17 01-2 走查）；③ 全显示远景里它压在天气卡片上（11-17 第二轮互查，第 1 条方式二首页宽度）。
      //   用 pieceVis（不动 hidden，③ 演示中 body.lib-fxdemo 那套收法照旧）；只管本条自己的两个箱子，不在本条时还原
      // ④ 第 1 步挂 1# 主机的飞奕箱（镜头 nm('box')，框 1# 主机柜 + 箱子）：整页时 2# 主机控制柜的「点击开门」牌落在左上角方案小卡底下，只露半块（11-17 01-1 互查），这一步收起它
      if (b.n === 2 && b.cc.tag) { const want = !(on && st === 4 && LIB.plan?.steps?.[window.__lib?.S?.step ?? -1]?.cam === nm('box')); if (b.cc.tag.userData.pieceVis !== want && (on || b.cc.tag.userData.pieceVis === false)) b.cc.tag.userData.pieceVis = want; }
      if (b.FB.tag) { const want = !(on && (st === 3 || st === 5)); if (b.FB.tag.userData.pieceVis !== want && (on || b.FB.tag.userData.pieceVis === false)) b.FB.tag.userData.pieceVis = want; }
      // 指示灯：接上 24V 后电源常亮、运行慢闪；装了天线上云后 4G 灯快闪
      const powered = on && has(nm(`p${b.n}`)), upOk = powered && has(nm(`a${b.n}`)) && has('cloud');
      b.leds[0](powered ? 1 : 0);
      b.leds[1](powered ? (Math.sin(T * 3) > 0 ? 1 : 0.2) : 0);
      b.leds[2](upOk ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0);
      b.leds[3](0);
      const upOn = on && st !== 6 && has(nm(`a${b.n}`)) && has('cloud') && !hideUp ? 1 : 0;
      b.up(dt, upOn, X.camera);
      b.wv(dt, upOn, X.camera);
      // 485 光点：④ 柜里那段、箱里那段都接上以后来回跑；⑤ fxHand 那一段（第 1 条 2.6～3.4 秒）1# 的 W01P → 主控板
      let u = null;
      if (on && LIB.handOn && has(nm(`w${b.n}`)) && has(nm(`v${b.n}`))) { const k = ((T + b.n * 0.4) % 1.6) / 0.8; u = k <= 1 ? k : 2 - k; }
      if (on && fx && b.n === 1 && fxT > fxHand[0] && fxT < fxHand[1]) u = (fxT - fxHand[0]) / (fxHand[1] - fxHand[0]);
      b.hand(u);
    }
    down(dt, on && fx && fxT > fxDown[0] && fxT < fxDown[1] ? 1 : 0, X.camera);
    // ⑥ 一排
    const want = on && st === 6 && !!LIB.plan?.stages?.[st]?.row;
    RS.frames = want ? RS.frames + 1 : 0;
    if (want && RS.frames === 4) buildRow(); // 等几帧：箱门、产品先摆到位再复制
    const live = !!(want && RS.slots && RS.frames >= 4);
    ROWG.visible = live;
    const n = count(), xs = rowX(n);
    if (RS.slots) RS.slots.forEach((sl, k) => {
      const shown = live && k < n;
      if (shown && sl.s < 0.02) sl.x = xs[k];
      if (shown) sl.x += (xs[k] - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.s += ((shown ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x + DXB - B1.HOME.x, (1 - sl.s) * 1.4, 0);
      sl.up(dt, shown && sl.s > 0.9 && has('cloud') ? 1 : 0, X.camera);
      sl.wv(dt, shown ? 1 : 0, X.camera);
    });
    t6.userData.hidden = !live;
    if (live) {
      const s0 = RS.slots[0];
      if (rowTag === 'under') t6.position.set(s0.x, -0.06, ROW_SOUTH); // 1# 主机机座正中脚下，往左下挂（11-17 01-2 互查：原来对着东南角、字又长，压着 1# 主机机座和南边一台泵，现在往西挪半台、字缩短）
      else t6.position.set(s0.x + DXB + 1.18, B1.HOME.y - 0.5, B1.HOME.z + 0.6); // 1# 那个箱子东南、往下：一排主机的牌子都在主机头上
      html(t6, loc1(`${MR} · 主机控制柜旁`, rowTag === 'under' ? `<b>飞奕标准箱 × ${n}</b> · 每台主机一个` : `<b>飞奕标准箱 × ${n}</b> · 每台主机一个（30W开关电源 + W01P）`));
    }
  }
  // path485：1# 箱子 485 线的路径（G 的坐标，0 在 W01P、1 在主控板），第 1 条 ③ 分步演示在上面另画一颗大光点（plans/a1-fx.js，2026-11-16）
  // tip1：1# 箱子顶上 4G 天线尖（第 1 条 ③ 第 3 步「W01P 把出水报上云」的蓝点从这里出发，2026-11-18）
  return { FB1, FB2, tick, path485: { parent: B[0].G, curve: B[0].c485 }, tip1: B[0].tip, spots: SPOTS };
}
