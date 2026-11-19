// 方案库第 1、2 条（单控主机 + 天气预报 / 主机 + 室内温度计）方式二「新加飞奕箱」的三维件（2026-11-18 晚照 01 第 1 条 plans/a1-box.js 写的，03 自己一份，不 import 01 的文件）。
// 03 的主机是屋面 8 台模块并成的一组（算 1 台主机，W01P 每台主机一个），主控模块（8#）东端有电控箱，主控板带 485 口：
//   方式一「原有柜子里加装」：W01P + 30W开关电源装进这个电控箱（lib-ac.js 的 W01）；
//   方式二「新加飞奕箱」（这里）：电控箱正下方、同一个模块端面上挨着挂一个飞奕标准箱（门上贴飞奕标，门也朝东，和电控箱南北对齐，中间空 2 cm）。
//     原来想挂在电控箱北边：电控箱的门合页在北边、开到 100° 正好挡在那里（11-18 自测截图），改挂到正下方，两个箱子都开着门也互不挡；
//     箱里 30W开关电源 × 1 + W01P × 1；220V、485 都从旁边电控箱引过来（电控箱里只走线，不装我们的东西），箱顶一根 4G 吸盘天线。
//   照 01：「新箱子挨着原有柜子成排，一台设备一个箱子」。箱子 0.30 × 0.40 × 0.16 m（照 01 的飞奕标准箱）。
// 坐标：都换到主控模块 M8.g 的局部坐标里画（M8 没有转，局部轴和世界轴一样：+x 往东、+z 往南）。
//   电控箱安装面 EB（lib-ac.js）：EB 局部 (x, y, z) → M8 (1.112 + z, EBOX.ey + y, EBOX.ez − x)；EB +x 往北
//   飞奕箱 FB（X.cabinet，rotY π/2，门朝东）：FB 局部 (x, y, z) → M8 (BX + z, BY + y, BZ − x)；FB +x 往北，安装板 z = FB.inside.position.z
// 箱里（照 01 a1-box.js）：一条导轨 y 0.13，W01P（1.2 倍）在南（x −0.03，挨着电控箱）、30W开关电源（1.2 倍）在北（x 0.045）；
//   220V：电控箱里原有端子排 → 护套线沿箱底往北 → 穿电控箱北壁、2 cm 空当、飞奕箱南壁 → 箱里分成棕（L）、蓝（N）接 30W 底下「N L」；
//   24V：30W 顶上「−V +V」→ 往上、往南 → 插进 W01P 顶上的电源插头（照 01 11-13 核过的模型端子）；
//   485：主控板 485 口 → 往下、往北 → 穿墙进飞奕箱 → W01P 底下 485 端子；4G：W01P 天线口 → 箱顶格兰头 → 吸盘天线。端子位置都是示意（照 01 的画法）。
// 步骤键（pre 前缀，第 1 条 c1b、第 2 条 c2b）：spot ② 预留位；b 挂空箱；i 30W + W01P；p 220V + 24V；w 485；a 天线
// 数字都是教学示意。
import { THREE } from "../kit/exhibit-kit.js";
import { pipe, block, cyl, M as MAT } from "../kit/equipment.js";
import { loc, RF } from "./loc-tag.js";

export function mountBox(ctx, { M, isNew, pre = "c1b" }) {
  const { X, LIB, item, anim, door, M8, EB, EBOX, SIG, CLOUDV, link, waves, pulse, BLUE, GREEN, VIEW, ptBox, union, cabBox, ebBox, TG } = ctx;
  const V3 = THREE.Vector3;
  const has = (k) => LIB.installed.has(k);
  const nm = (k) => `${pre}${k}`;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const fine = ctx.wire ?? ((parent, pts, r, col) => pipe(parent, pts, r, col));
  const thin = (parent, pts, col) => fine(parent, pts, 0.0011, col);
  const W485 = new THREE.MeshStandardMaterial({ color: "#1fa855", emissive: "#1fa855", emissiveIntensity: 0.35, roughness: 0.5 }); // 比 GREEN 深一点：浅绿发光在白色安装板上发白（照 01）
  const g485 = (parent, pts, r = 0.0018) => Object.assign(fine(parent, pts, r, GREEN), { material: W485 });
  const RED = "#d8322b", BLK = "#1d1f22", BRN = "#8a4b2a", BLU = "#2457c5", SHEATH = "#4a4f55", ANTW = "#16181a";
  const gland = (parent, p, axis) => cyl(parent, 0.008, 0.012, p, MAT.dark, { axis, segments: 12 });

  // ---------- 尺寸、位置 ----------
  const W = 0.3, H = 0.4, D = 0.16, R = 0.13, K = 1.2;
  const EY = EBOX.ey, EZ = EBOX.ez, EB_X = 1.112; // 电控箱安装面（EB）在 M8 里的位置
  const E2M = ([x, y, z]) => [EB_X + z, EY + y, EZ - x];
  const BX = 1.1 + D / 2, BY = EY - 0.3 - 0.02 - H, BZ = EZ; // 箱子底边中心（M8 局部）：贴模块东端面、在电控箱正下方（中间空 2 cm）、南北居中对齐电控箱
  const PS_X = 0.045, WP_X = -0.03, PS_TOP = R + 0.09 * K, W_TOP = R + 0.135 * K;
  const T485 = [WP_X, R + 0.0136, 0.012 + 0.0323 * K], SMA = [WP_X + 0.001, R, 0.012 + 0.073 * K];
  M8.g.updateMatrixWorld(true);
  const toW = (p) => M8.g.localToWorld(new V3(...p)).toArray();
  const FB = X.cabinet({ at: toW([BX, BY, BZ]), rotY: Math.PI / 2, w: W, h: H, d: D, plate: ["飞奕", "标准箱"], name: `${RF} · 主控模块电控箱下 · 飞奕标准箱`, near: true, fly: true });
  FB.g.userData.lib = [M];
  door(nm(""), FB);
  item(() => has(nm("b")) && LIB.stage !== 6, [M], FB.g);
  const FI = FB.inside, FZP = FI.position.z, HOME = FB.g.position.clone();
  const F2M = ([x, y, z]) => [BX + z, BY + y, BZ - x]; // FB 局部 → M8
  const I2M = ([x, y, z]) => F2M([x, y, FZP + z]); // 箱子安装板 → M8
  const st = { drop: 0 };
  anim(nm("b"), [M], (u) => (st.drop = 1 - ease(u)), 0.9); // 挂箱那一步：箱子从上面落到位
  ctx.newBox?.(nm("b"), FB.g, () => st.drop < 0.001); // 落到位那一刻起浅蓝闪两下（lib-ac.js 的 newBox）
  block(FI, [-0.118, R, 0], [0.118, R + 0.03, 0.012], MAT.steel); // 导轨（标准箱自带）
  for (const x of [-0.105, 0.105]) block(FB.g, [x - 0.012, -0.05, -D / 2], [x + 0.012, 0, -D / 2 + 0.03], MAT.steel); // 背面两个挂耳，固定在模块端面上

  // ---------- 产品：30W开关电源（名字写在配套牌里，自己不出牌：会压住上下的线）、W01P ----------
  const p30 = X.din(FB, "30W开关电源", [PS_X, R], { scale: K, text: " " });
  Object.assign(p30.userData, { lib: [M], libOnly: true, lift: 0.12, when: () => has(nm("i")), key: nm("i") });
  if (p30.userData.label) (p30.userData.label.userData.hidden = true), (p30.userData.label.element.style.display = "none");
  const w = X.din(FB, "W01P", [WP_X, R], { scale: K, text: loc(`${RF} · 电控箱下 · 飞奕标准箱`, "<b>W01P</b>：读整组模块运行数据、远程改出水温度"), labelAt: [0.03, H - R + 0.04, 0.1] });
  Object.assign(w.userData, { lib: [M], libOnly: true, lift: 0.12, when: () => has(nm("i")), key: nm("i") }); // key：④ 卡装「挂上沿 → 压卡扣」（lib-ac.js）
  // 指示灯（贴在 W01P 外面，不按模型里的零件找）：通电常亮、运行慢闪；上云 4G 灯快闪
  const leds = ["#52f07a", "#52f07a", "#3fb6ff"].map((c, k) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.0035, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0.2 }));
    m.position.set(-0.007 + k * 0.007, 0.135 * K * 0.82, 0.07);
    w.add(m);
    return (v) => (m.material.opacity = 0.15 + 0.85 * v);
  });

  // ---------- 线（父组：M8，局部坐标；④ 接线那一步一根根长出来：ctx.wire 标了 userData.wire） ----------
  const G = M8.g;
  // 220V（p）：电控箱里原有端子排（EB x −0.19、y −0.26）往下 → 沿箱底往北到 x −0.12 → 箱底格兰头出、2 cm 空当、飞奕箱顶格兰头进 → 贴南边往下 → 箱底往北 → 分成 L、N 接 30W 底下
  //   （EB x 和飞奕箱 x 同向：EB x −0.12 正好在飞奕箱 x −0.12 上方，两个箱子南北居中对齐）
  const YS = -0.285; // 电控箱里走线的高度（EB 局部，箱底上面一点）
  const ZE = 0.03, ZS = 0.03; // 电控箱里、飞奕箱里线离安装板多远
  const XP = -0.12; // 220V 从这里穿两个箱子（南边，躲开 W01P）
  const sheath = [E2M([-0.19, -0.245, ZE]), E2M([-0.19, YS, ZE]), E2M([XP, YS, ZE]), I2M([XP, H, ZS]), I2M([XP, 0.07, ZS]), I2M([0.11, 0.07, ZS]), I2M([0.11, 0.05, ZS])];
  const pIn = [
    pipe(G, sheath, 0.004, SHEATH),
    thin(G, [I2M([0.116, 0.05, ZS]), I2M([0.116, 0.1, ZS]), I2M([PS_X + 0.0105, 0.1, ZS]), I2M([PS_X + 0.0105, 0.1, 0.05]), I2M([PS_X + 0.0105, R, 0.05])], BRN), // L：外道（高一点），不和 N 交叉
    thin(G, [I2M([0.106, 0.05, ZS]), I2M([0.106, 0.094, ZS]), I2M([PS_X - 0.0063, 0.094, ZS]), I2M([PS_X - 0.0063, 0.094, 0.05]), I2M([PS_X - 0.0063, R, 0.05])], BLU),
    // 24V：30W 顶上 → 往上 → 往南到 W01P 上方 → 往下插进 W01P 顶上电源插头（红在外道）
    thin(G, [I2M([PS_X + 0.0105, PS_TOP, 0.05]), I2M([PS_X + 0.0105, 0.316, 0.05]), I2M([WP_X - 0.003, 0.316, 0.05]), I2M([WP_X - 0.003, 0.316, 0.06]), I2M([WP_X - 0.003, W_TOP, 0.06])], RED),
    thin(G, [I2M([PS_X - 0.0105, PS_TOP, 0.05]), I2M([PS_X - 0.0105, 0.31, 0.05]), I2M([WP_X + 0.003, 0.31, 0.05]), I2M([WP_X + 0.003, 0.31, 0.06]), I2M([WP_X + 0.003, W_TOP, 0.06])], BLK),
  ];
  Object.assign(pIn[0].userData, { wire: true, wireSeg: 96 }); // 护套线是 pipe（一圈 16 段）：④ 接电那一步也一根根长出来
  const glands = [gland(G, E2M([XP, -0.3, ZE]), "y"), gland(G, I2M([XP, H, ZS]), "y")]; // 电控箱底、飞奕箱顶的格兰头（线竖着穿）
  item(nm("p"), [M], ...pIn, ...glands);
  // 485（w）：主控板 485 口（EB [−0.04, 0.03, 0.022]）→ 往前 → 往下到 y −0.2 → 往南到 x −0.075 → 往下穿电控箱底、2 cm 空当、飞奕箱顶 → 贴 W01P 南边下来 →
  //   拐到 W01P 底下 → 往前到端子 → 往上接 485 端子（W01P 在 x −0.03、宽 32 mm，南边 −0.046）
  const X4 = -0.075;
  const a485 = [E2M([-0.04, 0.03, 0.022]), E2M([-0.04, 0.03, 0.04]), E2M([-0.04, -0.2, 0.04]), E2M([X4, -0.2, 0.04]), I2M([X4, H, 0.04]), I2M([X4, 0.115, 0.04]), I2M([WP_X, 0.115, 0.04]), I2M([WP_X, 0.115, T485[2]]), I2M([WP_X, T485[1], T485[2]])];
  const w485 = g485(G, a485);
  item(nm("w"), [M], w485, gland(G, E2M([X4, -0.3, 0.04]), "y"), gland(G, I2M([X4, H, 0.04]), "y"));
  const c485 = (() => { const c = new THREE.CurvePath(); const P = [...a485].reverse().map((p) => new V3(...p)); for (let i = 1; i < P.length; i++) c.add(new THREE.LineCurve3(P[i - 1], P[i])); return c; })(); // 0 在 W01P、1 在主控板（M8 局部）
  const hand = pulse(G, c485, { color: "#b8ffcf", r: 0.006 });
  // 4G（a）：W01P 天线口 → 往下 → 贴安装板往北 → 北壁格兰头出箱 → 吸盘天线吸在箱子北边的模块端面上（箱顶就是电控箱底，放不下天线）
  //   天线竖着、离电控箱北壁 5 cm（电控箱在 M8 z −0.07～0.43，天线在 z ≈ −0.12）
  const antG = new THREE.Group();
  FB.g.add(antG);
  const AXI = 0.125, ZA = 0.025, YA = 0.34, AXO = W / 2 + 0.15; // 箱里贴北边的那根竖线、出箱高度、天线在箱子北边多远（FB 局部 x）
  const antWire = thin(FI, [SMA, [SMA[0], 0.1, SMA[2]], [SMA[0], 0.1, ZA], [AXI, 0.1, ZA], [AXI, YA, ZA], [W / 2 - 0.004, YA, ZA]], ANTW);
  gland(antG, [W / 2 + 0.004, YA, FZP + ZA], "x");
  const ZB = -D / 2 + 0.012; // 吸盘贴在模块端面上（箱子背面那一层）
  cyl(antG, 0.014, 0.008, [AXO, YA, ZB], MAT.dark, { axis: "z", segments: 16 });
  cyl(antG, 0.005, 0.18, [AXO, YA + 0.1, ZB + 0.012], MAT.dark, { segments: 8 });
  pipe(antG, [[W / 2 + 0.01, YA, FZP + ZA], [AXO, YA, FZP + ZA], [AXO, YA, ZB + 0.01]], 0.0018, ANTW);
  const tip = new THREE.Object3D();
  tip.position.set(AXO, YA + 0.2, ZB + 0.012);
  antG.add(tip);
  item(nm("a"), [M], antG, antWire);
  // 上云（④ 最后一步、② 推荐产品里，照 lib-ac.js 的 W01 → 云）
  const wv = waves(FB.g, tip.position.toArray(), { size: 0.3 });
  const up = link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.9, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });

  // ---------- ② 预留位：箱子大小的半透明白块 + 12 条亮绿棱（④ 总览换成浅蓝一亮一暗） ----------
  const spot = new THREE.Group();
  spot.position.copy(HOME).add(new V3(0, H / 2, 0));
  spot.quaternion.copy(FB.g.quaternion);
  SIG.add(spot);
  spot.add(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })));
  { const EDGE = new THREE.MeshBasicMaterial({ color: "#35c46a", toneMapped: false }), t = 0.008, half = [W / 2, H / 2, D / 2];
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
    } }
  item(() => (has(nm("spot")) || (isNew() && !!ctx.ovNow?.())) && !has(nm("b")), [M], spot);
  ctx.ovSpot?.(spot, { xray: true });
  const SPOT_TAG = toW([BX + 0.35, BY - 0.12, BZ + 0.4]);
  item(() => has(nm("spot")) && !has(nm("b")) && LIB.stage === 2, [M], X.tag(SIG, loc(`${RF} · 主控模块电控箱下面`, "<b>预留</b>：飞奕标准箱挂这里（一台主机一个）"), SPOT_TAG, `${TG} tag-note`));
  // ② 推荐产品：配套牌、说明牌（方式一的在电控箱上：lib-ac.js 的 wrule / wrec）
  const RULE_AT = toW([BX + 0.3, BY - 0.2, BZ + 0.6]);
  item(nm("rule"), [M], X.tag(SIG, loc(`${RF} · 主控模块电控箱下`, "<b>飞奕标准箱 + W01P + 30W开关电源 × 1</b> · 每台主机一套"), RULE_AT, `${TG} tag-rule`));
  item(() => has(nm("rule")) && LIB.stage === 3, [M], X.tag(SIG, loc(`${RF} · 飞奕标准箱`, "新加的箱子：门上贴飞奕标，挨着原有电控箱<br>220V、485 线从电控箱引过来"), toW([BX + 0.45, BY - 0.62, BZ + 0.3]), `${TG} tag-note`)); // 放配套牌下面（原来挨着配套牌，叠了 44%）

  // ---------- 镜头（plan-library.js 的 fitView 按 box 取景） ----------
  const V3toA = (o) => (o.updateMatrixWorld(true), o.getWorldPosition(new V3()).toArray());
  const fbBox = (up = 0) => cabBox(FB, up);
  const ebAndBox = () => union(ebBox(0.05), new THREE.Box3().setFromPoints([toW([BX - 0.1, BY, BZ - W / 2 - 0.2]), toW([BX + 0.1, BY + H, BZ + W / 2])].map((p) => new V3(...p)))); // setFromPoints 要 Vector3（给数组会算出 NaN，镜头飞到 NaN）；北边多框 0.2 m 带上天线
  VIEW[nm("spot")] = () => ({ box: union(ebAndBox(), ptBox(SPOT_TAG, 0.15)), dir: [1, 0.3, 0.45] });
  VIEW[nm("hang")] = () => ({ box: ebAndBox(), dir: [1, 0.25, 0.35], pad: 1.2 }); // 挂箱：箱子从上面落下来（落下那段在电控箱前面，框住电控箱就够）
  VIEW[nm("in")] = () => ({ box: fbBox(0.02), dir: [1, 0.12, 0.08], pad: 1.02 }); // 箱里（正对着看，箱门开着、电控箱门关着）
  VIEW[nm("485")] = () => ({ box: ebAndBox(), dir: [1, 0.12, 0.3], pad: 1.04 }); // 电控箱、飞奕箱都开门：485 从主控板往下穿到箱里（电控箱的门开向东北，不挡下面的箱子）
  VIEW[nm("ant")] = () => ({ box: union(fbBox(0.05), ptBox(V3toA(tip), 0.15)), dir: [1, 0.2, -0.2], pad: 1.1 }); // 从东北看：箱子北壁出线、旁边吸在模块上的天线
  VIEW[nm("rec")] = () => ({ box: union(ebAndBox(), ptBox(RULE_AT, 0.3)), dir: [1, 0.3, 0.4] });

  // ---------- 每帧 ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M && isNew();
    // 挂箱：落下来那 0.9 秒箱子在上面 0.5 m
    { const y = HOME.y + st.drop * 0.5; if (FB.g.position.y !== y) FB.g.position.y = y; }
    const powered = on && has(nm("a"));
    leds[0](powered ? 1 : 0);
    leds[1](powered ? (Math.sin(T * 3) > 0 ? 1 : 0.2) : 0);
    leds[2](powered && has("cloud") ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0);
    const upOn = on && has("cloud") && powered && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0;
    wv(dt, upOn, X.camera);
    up(dt, upOn, X.camera);
    hand(null);
    // 箱门关着时，箱里的名字牌别透过门露出来
    if (FB.t < 0.85 && w.userData.label) w.userData.label.userData.hidden = true;
    // 箱子的「点击开门」牌只在 ② 推荐产品、④ 装这个箱子那几步出（11-18 晚首页嵌着自测：第 5 条 ④ 装 FQ24 那几步这块牌飘在画面边上、压在进度卡旁边）
    { const st = LIB.stage === 4 ? LIB.plan?.steps?.[window.__lib?.S?.step ?? -1] : null;
      const mine = !!st?.show?.some((k) => k.startsWith(pre));
      if (FB.tag) FB.tag.userData.pieceVis = on && (LIB.stage === 3 || (LIB.stage === 4 && mine)); }
  }
  return { FB, w, p30, tip, hand, c485, w485, W485, leds, spot, tick, fbBox, ebAndBox, blink: () => [p30, w] };
}

// 方式一（原有电控箱里加装）的安装位：电控箱下部导轨那一截（W01P + 30W开关电源装的地方）一块半透明绿框；② 现场预设一闪一闪，④ 总览换浅蓝、透过箱门看得见（lib-ac.js 的 ovSpot）
//   位置照 lib-ac.js 的 W01 段：导轨 y −0.13，30W 在 x −0.12、W01P 在 x 0.07（EB 局部）
export function ebSpot(ctx, { M, isOld, key = "ebspot" }) {
  const { THREE, LIB, item, EB, GREEN } = ctx;
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.17, 0.07), SPOT);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: "#1f9a50", toneMapped: false })));
  g.add(m);
  g.position.set(-0.03, -0.13, 0.04);
  EB.add(g);
  item(() => (LIB.installed.has(key) || (isOld() && !!ctx.ovNow?.())) && !LIB.installed.has("w1"), [M], g);
  ctx.ovSpot?.(g, { xray: true });
  let T = 0;
  return { g, tick: (dt) => { T += dt; if (!ctx.ovNow?.()) SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5)); } }; // 总览时由 ovSpot 管（浅蓝一亮一暗）
}
