// 风冷模块类小机房 · 方案 2～5 的演示（只用场景里现有的设备，场景本身不改）。方案 2「主机 + 末端温控器，精准风水联动」两段：
// ① 节能：上午人多、室温适宜（房间绿色）→ 人走得只剩 1 个、冷量过剩室温偏低（房间变蓝）
//    → F18G 把负荷下降报给群控，屋面风冷模块逐台减少、水泵降频 → 室温缓缓回升，房间回到绿色（体感舒适）
// ② 开关机联动：三层 F18G 全关、主机全停 → 有一台 F18G 开机，水泵、风冷模块跟着启动 → 其他房间也开
//    → F18G 逐个关掉，最后一台关掉时风冷模块、水泵全部停机
// 方案 3「主机 + 典型末端温度」：1F 典型房间的 4G 温湿度测到室温偏低 → 屋面风冷模块减台数 → 室温回到舒适
// 方案 4「主机 + 天气联动」：室外升温 → 供冷增加；室外降温 → 供冷减少
// 方案 5「主机 + 电动阀 + 水泵变频」：同方案 2 的两段，再加各层回水电动阀的开关、开度
// 数字都是教学示意：温度、台数、频率、节能比例都不是实测值。
import { THREE } from "./kit/exhibit-kit.js";
import { makeSpot } from "./spot.js";
import { uplinkSign } from "./kit/cabinet-interior.js";

// 关键帧插值
const lerpKeys = (f, t) => {
  if (t <= f[0][0]) return f[0][1];
  for (let i = 1; i < f.length; i++) if (t <= f[i][0]) return f[i - 1][1] + ((f[i][1] - f[i - 1][1]) * (t - f[i - 1][0])) / (f[i][0] - f[i - 1][0]);
  return f[f.length - 1][1];
};
// 每段演示：时间线（people 为每层人数，on 为每层 F18G 开机的时刻区间，valves 为每层回水电动阀开度）、每一步的字幕和镜头、
// cues 为某一时刻要用小箭头指的东西。键缺省时取 BASE 里的常值
const BASE = { people: 5, room: 25.5, mods: 4, hz: 42, valves: 1, outdoor: 30, lwt: 7 };
const SAVE = {
  end: 24,
  keys: {
    people: [[[0, 9], [3, 9], [7, 0]], [[0, 9], [3, 9], [7.5, 1]], [[0, 9], [3.5, 9], [7, 0]]],
    room: [[0, 26], [5, 26], [9, 23.5], [15, 23.5], [20, 25.5]],
    mods: [[0, 6], [10, 6], [14, 2]],
    hz: [[0, 48], [10, 48], [14, 35]],
  },
  on: [[0, 99], [0, 99], [0, 99]],
  acts: [
    [0, "① 上午人多，室温适宜", "每层 9 人，F18G 室温 26.0 ℃，屋面 6 台风冷模块运行", "room"],
    [3, "② 人陆续离开，室温偏低", "只剩 1 个人，冷量还是那么多，室温降到 23.5 ℃，房间偏冷", "room"],
    [9.5, "③ 主机跟着减载", "F18G 把负荷下降报给群控：风冷模块 6 台 → 2 台，水泵 48 Hz → 35 Hz", "mods"],
    [15, "④ 室温回到舒适", "冷量跟着需求减少，室温缓缓回升到 25.5 ℃，体感舒适", "room"],
    [20.5, "按需供冷", "人少就少开主机，不再过量供冷", "all"],
  ],
  banner: [20.5, "人少就少开主机：避免过量供冷，同时更舒适、更省电（约省 20%，教学示意值）"],
};
const POWER = {
  end: 23,
  speed: 0.6, // 每一步多停一会儿：整段放慢到约 38 秒
  keys: {
    people: [[[0, 0], [8.5, 0], [9.5, 2], [13, 2], [14, 0]], [[0, 0], [1.5, 0], [2.5, 2], [15.5, 2], [16.5, 0]], [[0, 0], [9, 0], [10, 2], [13.8, 2], [14.8, 0]]],
    room: [[0, 26], [99, 26]],
    mods: [[0, 0], [4.5, 0], [6.5, 2], [10.5, 2], [12, 4], [17.5, 4], [19.5, 0]],
    hz: [[0, 0], [4, 0], [4.01, 35], [5, 40], [10.5, 40], [12, 46], [17.5, 46], [19, 46], [19.01, 0]],
  },
  on: [[9.5, 14], [2.5, 16.5], [10, 14.8]],
  acts: [
    [0, "① 全部关机", "三层客房的 F18G 都关着，屋面风冷模块、水泵都停着", "all"],
    [2, "② 有一台温控器开机", "2F 客人进房，打开 F18G", "room"],
    [4, "③ 主机跟着启动", "群控收到开机信号：先开水泵，再启动风冷模块", "mods"],
    [8.5, "④ 其他房间也开了", "1F、3F 也开机，风冷模块按负荷加到 4 台", "front"],
    [13, "⑤ 温控器逐个关机", "客人离开，F18G 一台台关掉；只要还有一台开着，主机就继续运行", "front"],
    [17, "⑥ 全部关闭 → 主机关闭", "最后一台 F18G 关掉，风冷模块、水泵全部停机", "mods"],
    [20.5, "开关机联动完成", "末端开了主机才开，末端全关主机就停", "all"],
  ],
  banner: [20.5, "末端全关自动停主机：不会出现房间都关了、屋面主机还在空转"],
};
const PLAYS = {
  // 面板第 3 项：方案 2「主机 + 末端温控器」
  3: { title: "风水联动", rooms: true, list: [["save", "节能演示", SAVE], ["power", "开关机联动演示", POWER]] },
  // 面板第 4 项：方案 3「主机 + 典型末端温度」：1F 典型房间装一台 4G 温湿度，测到室温偏低，屋面主机减载
  4: { title: "典型末端温度", sensor: true, list: [["typical", "典型末端温度演示", {
    end: 22,
    speed: 0.8,
    keys: {
      room: [[0, 25.5], [3, 25.5], [8, 23.5], [14, 23.5], [19, 25.5]],
      mods: [[0, 6], [10, 6], [13.5, 3]],
      hz: [[0, 46], [10, 46], [13.5, 38]],
    },
    on: [[0, 99], [0, 99], [0, 99]],
    cues: [[4, "sensor"]],
    upl: [6.5, 10.5], // 室温偏低后 4G 温湿度上报（镜头还在房间里，能看到信号）
    acts: [
      [0, "① 1F 典型房间装一台 4G 温湿度", "选一间有代表性的房间，用它的温度代表整栋楼的冷热；室温 25.5 ℃，屋面 6 台风冷模块运行", "sensor"],
      [3, "② 典型房间室温下降", "负荷变小、冷量没变，4G 温湿度测到室温从 25.5 ℃ 降到 23.5 ℃，房间偏冷", "room1"],
      [6.5, "③ 4G 上报", "温湿度通过 4G 直接上云，不用布线", "sensor"],
      [9.5, "④ 主机减载", "群控收到典型房间偏冷：屋面风冷模块从 6 台减到 3 台，水泵降频", "mods"],
      [14, "⑤ 室温回到舒适", "冷量减少后，典型房间室温缓缓回升到 25.5 ℃", "room1"],
      [19, "按典型房间温度调冷量", "一台 4G 温湿度、免布线，就能让主机不再过量供冷", "all"],
    ],
    banner: [19, "一台 4G 温湿度、免布线：按典型房间温度调主机台数，避免过量供冷（教学示意值）"],
  }]] },
  // 面板第 5 项：方案 4「主机 + 天气联动」：室外升温供冷增加、降温供冷减少
  5: { title: "天气联动", weather: true, list: [["weather", "天气联动演示", {
    end: 29,
    speed: 0.8,
    keys: {
      outdoor: [[0, 28], [3, 28], [8.5, 36], [15, 36], [20.5, 26]],
      mods: [[0, 3], [9, 3], [13, 7], [21, 7], [25, 2]],
      hz: [[0, 40], [9, 40], [13, 48], [21, 48], [25, 35]],
      lwt: [[0, 10], [9, 10], [13, 7], [21, 7], [25, 12]],
    },
    on: [[0, 99], [0, 99], [0, 99]],
    acts: [
      [0, "① 上午 · 室外 28 ℃", "屋面 3 台风冷模块运行，出水 10 ℃", "all"],
      [3, "② 中午升温", "室外温度从 28 ℃ 升到 36 ℃，太阳越来越晒，楼里冷负荷跟着上升", "weather"],
      [9, "③ 供冷增加", "群控按室外温度提前加冷量：风冷模块 3 台 → 7 台，出水温度 10 ℃ → 7 ℃", "mods"],
      [15, "④ 傍晚降温", "室外温度从 36 ℃ 降到 26 ℃，冷负荷下降", "weather"],
      [21, "⑤ 供冷减少", "风冷模块 7 台 → 2 台，出水温度升到 12 ℃，水泵降频", "mods"],
      [25.5, "天气联动完成", "天热多供冷、天凉少供冷，房间一直保持舒适", "all"],
    ],
    banner: [25.5, "按天气提前调冷量：热的时候不欠冷，凉的时候不浪费（教学示意值）"],
  }]] },
  // 面板第 6 项：方案 5「主机 + 电动阀 + 水泵变频」：同方案 2，再加各层回水电动阀的控制
  6: { title: "电动阀 + 水泵变频", rooms: true, valves: true, list: [
    ["save", "节能演示", { ...SAVE,
      keys: { ...SAVE.keys, valves: [[[0, 0.85], [9.5, 0.85], [12, 0.3]], [[0, 0.85], [9.5, 0.85], [12, 0.45]], [[0, 0.85], [9.5, 0.85], [12, 0.3]]] },
      cues: [[9.6, "valves"]],
      acts: [SAVE.acts[0], SAVE.acts[1],
        [9.5, "③ 电动阀关小、水泵降频、主机减载", "F18G 报负荷下降：各层回水电动阀 85% → 30%～45%，水泵 48 Hz → 35 Hz，风冷模块 6 台 → 2 台", "valves"],
        SAVE.acts[3], SAVE.acts[4]] }],
    ["power", "开关机联动演示", { ...POWER,
      valveFromOn: true,
      acts: [POWER.acts[0],
        [2, "② 有一台温控器开机", "2F 客人进房，打开 F18G，2F 回水电动阀跟着打开", "room"],
        POWER.acts[2],
        [8.5, "④ 其他房间也开了", "1F、3F 也开机，两层电动阀打开，风冷模块按负荷加到 4 台", "front"],
        [13, "⑤ 温控器逐个关机", "F18G 一台台关掉，对应楼层电动阀随即关闭；只要还有一台开着，主机就继续运行", "front"],
        POWER.acts[5], POWER.acts[6]] }],
  ] },
};

export const D2 = { room: 26, mods: 6, hz: 48, fan: 0.6, valves: [1, 1, 1], outdoor: 30, lwt: 7, on: [true, true, true], people: [9, 9, 9], screens: {} };

export function mountDemo2(X, { FCUS, VALVES, MODS, PUMPS, FLOORS, ROOF, SENSOR }) {
  const { world, tag } = X;
  const st = X.state;
  const ON = () => !!PLAYS[st.mode]; // 面板第 3～6 项 = 方案 2～5
  const spot = makeSpot(X);
  let cfg = PLAYS[3], play = SAVE, T = 0, playing = false;
  const key = (k, t, f = 0) => {
    const v = play.keys[k];
    if (!v) return BASE[k];
    return Array.isArray(v[0][0]) ? lerpKeys(v[f], t) : lerpKeys(v, t);
  };
  const set = (t) => {
    T = t;
    D2.people = [0, 1, 2].map((f) => key("people", t, f));
    D2.room = key("room", t);
    D2.mods = Math.round(key("mods", t));
    D2.hz = key("hz", t);
    D2.outdoor = key("outdoor", t);
    D2.lwt = key("lwt", t);
    D2.on = play.on.map(([a, b]) => t >= a && t < b);
    D2.valves = play.valveFromOn ? D2.on.map((v) => (v ? 1 : 0)) : [0, 1, 2].map((f) => key("valves", t, f));
    D2.screens = Object.fromEntries([0, 1, 2].map((i) => [`room${i}`, D2.on[i] ? `${D2.room.toFixed(1)} ℃` : "关"]));
  };
  set(0);

  // 小人（照参考图的蓝色塑料小人）：大圆头带两只耳朵、圆润的躯干（车削成型，肩部圆、腰略收）、手臂自然下垂、手掌微握，
  // 两条直腿并得较拢、圆头鞋；全身一种亮面蓝色塑料（每个人深浅略有不同）。身高约 1.65 米，原点在两脚中间地面
  const CLAY = ["#2f4fd6", "#2a48c8", "#3557dc", "#2843bd", "#3a5ee0"].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  const TORSO = new THREE.LatheGeometry([[0, 0], [0.13, 0.01], [0.175, 0.06], [0.185, 0.16], [0.175, 0.3], [0.17, 0.42], [0.18, 0.5], [0.17, 0.56], [0.13, 0.6], [0.06, 0.62], [0, 0.625]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  TORSO.scale(1, 1, 0.72);
  const LIMB = (len, r) => new THREE.CapsuleGeometry(r, len, 6, 16);
  function person(i, f) {
    const g = new THREE.Group(), m = CLAY[(i * 2 + f) % CLAY.length], mesh = (geo) => new THREE.Mesh(geo, m);
    const hip = 0.72;
    for (const sx of [-1, 1]) {
      const leg = mesh(LIMB(0.6, 0.068));
      leg.position.set(sx * 0.072, hip - 0.34, 0);
      const foot = mesh(new THREE.SphereGeometry(0.08, 20, 14));
      foot.scale.set(1, 0.62, 1.5);
      foot.position.set(sx * 0.075, 0.05, 0.05);
      g.add(leg, foot);
    }
    const torso = mesh(TORSO);
    torso.position.y = hip - 0.04;
    g.add(torso);
    const sh = hip + 0.5;
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 0.17, sh, 0);
      arm.rotation.z = sx * 0.1;
      arm.rotation.x = ((i + f) % 3 - 1) * 0.12 * sx; // 手臂前后稍有摆动，站姿不完全一样
      const upper = mesh(LIMB(0.46, 0.05));
      upper.position.y = -0.25;
      const hand = mesh(new THREE.SphereGeometry(0.06, 18, 12));
      hand.scale.set(0.8, 1.3, 0.85);
      hand.position.y = -0.55;
      const thumb = mesh(new THREE.SphereGeometry(0.03, 12, 8));
      thumb.position.set(-sx * 0.035, -0.52, 0.035);
      arm.add(upper, hand, thumb);
      g.add(arm);
    }
    const neck = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 16));
    neck.position.y = sh + 0.1;
    const head = mesh(new THREE.SphereGeometry(0.19, 32, 24));
    head.scale.set(1, 1.04, 0.98);
    head.position.y = sh + 0.31;
    for (const sx of [-1, 1]) {
      const ear = mesh(new THREE.SphereGeometry(0.05, 16, 12));
      ear.scale.set(0.55, 0.95, 0.8);
      ear.position.set(sx * 0.19, sh + 0.3, 0);
      g.add(ear);
    }
    g.add(neck, head);
    g.scale.setScalar(0.95 + ((i * 7 + f * 3) % 5) * 0.03);
    g.userData.base = g.scale.x;
    g.traverse((o) => o.isMesh && (o.castShadow = true));
    return g;
  }
  const SPOTS = [[-5.9, -1.2], [-5.2, 1.6], [-4.3, 0.2], [-3.4, 2.6], [-2.6, -0.9], [-1.8, 1.2], [-1.0, 3.0], [-0.2, 0.0], [-4.9, 3.4]];
  const crowd = FLOORS.map((y, f) => SPOTS.map(([x, z], i) => {
    const g = person(i, f);
    const mats = [];
    g.traverse((o) => o.isMesh && ((o.material = o.material.clone()), mats.push(o.material)));
    g.position.set(x, y, z);
    g.rotation.y = (i * 1.7 + f) % (Math.PI * 2);
    g.visible = false;
    world.add(g);
    return { g, mats, s: 0 };
  }));
  // 室温：每层一团半透明的空气，绿色 = 适宜，蓝色 = 偏冷；偏冷时还有冷气粒子往下飘
  const ROOM_X = [-6.9, 1.1], ROOM_Z = [-4.7, 4.0];
  const air = FLOORS.map((y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ROOM_X[1] - ROOM_X[0], 2.5, ROOM_Z[1] - ROOM_Z[0]), new THREE.MeshBasicMaterial({ color: "#3fd07a", transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide }));
    m.position.set((ROOM_X[0] + ROOM_X[1]) / 2, y + 1.3, (ROOM_Z[0] + ROOM_Z[1]) / 2);
    m.renderOrder = 5;
    world.add(m);
    return m;
  });
  const N = 90;
  const chill = FLOORS.map((y) => {
    const pos = new Float32Array(N * 3), seed = [];
    for (let i = 0; i < N; i++) seed.push([ROOM_X[0] + Math.random() * (ROOM_X[1] - ROOM_X[0]), Math.random(), ROOM_Z[0] + Math.random() * (ROOM_Z[1] - ROOM_Z[0])]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: "#8fd0ff", size: 0.09, transparent: true, opacity: 0, depthWrite: false }));
    world.add(pts);
    return { pts, pos, seed, y };
  });
  const OK = new THREE.Color("#3fd07a"), COLD = new THREE.Color("#3a8bff"), OFF = new THREE.Color("#c9ced2");
  let clock = 0;
  const animateRoom = (dt, on) => {
    clock += dt;
    crowd.forEach((floor, f) => floor.forEach((c, i) => {
      const goal = on && i < Math.round(D2.people[f]) ? 1 : 0;
      c.s += Math.sign(goal - c.s) * Math.min(Math.abs(goal - c.s), dt / 0.5); // 人来人走：0.5 秒渐显 / 渐隐
      c.g.visible = c.s > 0.01;
      c.mats.forEach((m) => ((m.transparent = c.s < 0.999), (m.opacity = c.s), (m.depthWrite = c.s > 0.5)));
    }));
    const cold = Math.max(0, Math.min(1, (25.5 - D2.room) / 2)); // 25.5 ℃ 以上绿色，23.5 ℃ 全蓝
    air.forEach((m, f) => {
      m.visible = on;
      const lit = D2.on[f];
      m.material.color.copy(lit ? OK.clone().lerp(COLD, cold) : OFF);
      m.material.opacity = lit ? 0.26 + 0.08 * cold : 0.04;
    });
    chill.forEach(({ pts, pos, seed, y }, f) => {
      pts.visible = on && cold > 0.05 && D2.on[f];
      pts.material.opacity = 0.85 * cold;
      for (let i = 0; i < N; i++) {
        const [x, p, z] = seed[i], t = (p + clock * 0.3) % 1;
        pos.set([x + 0.06 * Math.sin(clock * 2 + i), y + 2.5 - t * 2.3, z], i * 3);
      }
      pts.geometry.attributes.position.needsUpdate = true;
    });
  };

  // ---------- F18G 屏幕：开机亮、关机黑 ----------
  const F18 = X.pieces["F18G"] ?? [];
  const screens = F18.map((g) => {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 180;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.visible = false;
    g.add(m);
    return { g, m, cv, tex, key: "", fit: false };
  });
  const drawScreen = (s, on, temp) => {
    const key = on ? temp.toFixed(1) : "off";
    if (s.key === key) return;
    s.key = key;
    const c = s.cv.getContext("2d");
    c.fillStyle = on ? "#d9f1ff" : "#2c3135"; c.fillRect(0, 0, 256, 180);
    if (on) {
      c.fillStyle = "#16242e"; c.font = "bold 92px sans-serif"; c.textAlign = "center"; c.fillText(temp.toFixed(1), 118, 120);
      c.font = "28px sans-serif"; c.fillText("℃ · 制冷", 128, 165);
    }
    s.tex.needsUpdate = true;
  };
  const fitScreen = (s) => {
    s.g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(s.g.children[0]);
    if (b.isEmpty()) return false;
    const inv = s.g.matrixWorld.clone().invert();
    b.applyMatrix4(inv);
    const W = b.max.x - b.min.x, H = b.max.y - b.min.y;
    s.m.scale.set(W * 0.86, H * 0.6, 1);
    s.m.position.set((b.min.x + b.max.x) / 2, b.max.y - H * 0.36, b.max.z + 0.001);
    return true;
  };

  // ---------- 方案 3：1F 典型房间的 4G 温湿度读数、4G 上云信号 ----------
  const pin = (parent, at, cls = "tag tag-main demo-pin") => {
    const t = tag(parent, "", at, cls);
    t.element.style.pointerEvents = "none";
    t.element.classList.add("demo-hidden");
    return t;
  };
  const showPin = (t, on, html) => {
    t.element.classList.toggle("demo-hidden", !on);
    if (on && t.element.dataset.k !== html) (t.element.dataset.k = html), (t.element.innerHTML = html);
  };
  const sensorPin = pin(SENSOR, [0, 0.42, 0.05]);
  const sensorSign = uplinkSign(0.5);
  sensorSign.position.set(0.55, 0.12, 0.05); // 放在温湿度右边（上方会被顶部字幕挡住）
  sensorSign.visible = false;
  SENSOR.add(sensorSign);
  // ---------- 方案 4：天上的太阳（越热越大、越红），室外温度牌；太阳光跟着变强变弱 ----------
  const sun = new THREE.Group();
  sun.position.set(-14, 21.5, -14);
  world.add(sun);
  const disc = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 20), new THREE.MeshBasicMaterial({ color: "#ffd24a", toneMapped: false }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 20), new THREE.MeshBasicMaterial({ color: "#ffdf7a", transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false }));
  sun.add(disc, halo);
  sun.visible = false;
  const outPin = pin(sun, [0, -3.4, 0], "tag tag-main demo-pin demo-out");
  const SUN0 = X.sun.intensity, COOLC = new THREE.Color("#ffe9a0"), HOTC = new THREE.Color("#ff7a2a");
  // ---------- 方案 5：各层回水电动阀开度牌 ----------
  const valvePins = VALVES.map((v) => pin(v.g, [0.25, 0.3, 0]));

  // ---------- 镜头、字幕、右侧面板 ----------
  const f18 = F18[1]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(-2.3, FLOORS[1] + 1.33, -5);
  const sen = SENSOR.getWorldPosition(new THREE.Vector3()), vlv = VALVES[1].g.getWorldPosition(new THREE.Vector3());
  const m0 = MODS[0].g.position;
  const VIEW = {
    all: [[30, 26, 40], [0.2, 8.2, 0]],
    front: [[6, 11, 26], [-2.5, 8.5, -1]],
    room: [[f18.x + 2.6, f18.y + 1.25, f18.z + 13.5], [f18.x - 1.6, f18.y - 0.35, f18.z + 3.0]],
    room1: [[sen.x + 3.4, sen.y + 0.6, sen.z + 12.5], [sen.x + 1.2, sen.y - 0.6, sen.z + 3.0]],
    sensor: [[sen.x + 0.9, sen.y + 0.25, sen.z + 2.6], [sen.x, sen.y, sen.z]],
    valves: [[16, 14.5, 32], [-1.5, 9.2, -1]], // 三层回水电动阀都在画面里
    weather: [[34, 20, 46], [-6, 14, -4]],
    mods: [[m0.x + 9, ROOF + 9, m0.z + 9], [m0.x + 2.5, ROOF + 0.8, m0.z + 1]],
  };
  const cap = document.createElement("div");
  cap.className = "demo-caption";
  document.body.appendChild(cap);
  const banner = document.createElement("div");
  banner.className = "demo-banner";
  document.body.appendChild(banner);
  const hud = document.createElement("div");
  hud.className = "demo-hud";
  document.body.appendChild(hud);
  const $ = (k) => hud.querySelector(`[${k}]`);
  const put = (k, v) => { const el = $(k); if (el && el.textContent !== v) el.textContent = v; };
  // 每个方案自己的面板：播放按钮 + 这个方案关心的读数
  const buildHud = () => {
    hud.innerHTML = `
      <div class="demo-hud-head"><span>${cfg.title}</span><i data-clock></i></div>
      ${cfg.list.map(([k, name]) => `<button type="button" class="demo-play" data-play="${k}">▶ ${name}</button>`).join("")}
      ${cfg.weather ? `<div class="demo-hud-sec">室外</div><div class="demo-hud-card"><div class="demo-hud-row"><span>室外温度</span><span data-out></span></div></div>` : ""}
      ${cfg.sensor ? `<div class="demo-hud-sec">1F 典型房间 · 4G 温湿度</div><div class="demo-hud-card"><div class="demo-hud-row"><span>室温 / 湿度</span><span data-sensor></span></div></div>` : ""}
      ${cfg.rooms ? `<div class="demo-hud-sec">末端 · F18G</div><div class="demo-hud-card">${[0, 1, 2].map((i) => `<div class="demo-hud-row"><span>${i + 1}F 客房</span><span data-r${i}></span></div>`).join("")}</div>` : ""}
      ${cfg.valves ? `<div class="demo-hud-sec">回水电动阀 · FQ71A</div><div class="demo-hud-card">${[0, 1, 2].map((i) => `<div class="demo-hud-row"><span>${i + 1}F 电动阀</span><span data-v${i}></span></div>`).join("")}</div>` : ""}
      <div class="demo-hud-sec" style="margin-top:8px">冷源</div>
      <div class="demo-hud-card">
        <div class="demo-hud-row"><span>运行风冷模块</span><span data-mods></span></div>
        ${cfg.weather ? `<div class="demo-hud-row"><span>出水温度设定</span><span data-lwt></span></div>` : ""}
        <div class="demo-hud-row"><span>1# 冷冻水泵</span><span data-hz></span></div>
      </div>
      <div class="demo-hud-note">数字均为教学示意</div>`;
    hud.querySelectorAll("[data-play]").forEach((b) => b.addEventListener("click", () => {
      const p = cfg.list.find(([k]) => k === b.dataset.play)[2];
      const again = playing && play === p;
      reset(p);
      if (again) return;
      playing = true;
      b.textContent = "■ 停止演示";
    }));
  };
  const labelAll = () => hud.querySelectorAll("[data-play]").forEach((b) => {
    const [, name, p] = cfg.list.find(([k]) => k === b.dataset.play);
    b.textContent = T >= play.end && play === p ? "↻ 重新播放" : `▶ ${name}`;
  });
  let act = -1, last = null, prev = null, cue = 0;
  const reset = (p = cfg.list[0][2]) => {
    playing = false; act = -1; play = p; cue = 0; set(0); prev = null;
    labelAll();
  };
  const CUE = { sensor: () => spot(SENSOR), valves: () => VALVES.forEach((v) => spot(v.g)) };

  X.onFrame((dt) => {
    const on = ON();
    if (st.mode !== last) {
      last = st.mode;
      hud.classList.toggle("on", on);
      if (on) (cfg = PLAYS[st.mode]), buildHud();
      reset(cfg.list[0][2]);
      if (on && !location.search.includes("thumb")) X.flyTo(...VIEW.all);
      if (!on) X.sun.intensity = SUN0;
    }
    animateRoom(dt, on);
    screens.forEach((s, i) => {
      if (!s.fit) s.fit = fitScreen(s);
      s.m.visible = on && s.fit;
      drawScreen(s, D2.on[i], D2.room);
    });
    if (on && playing) {
      set(Math.min(play.end, T + dt * (play.speed ?? 1)));
      const a = play.acts.findLastIndex(([t0]) => T >= t0);
      if (a !== act) (act = a), X.flyTo(...VIEW[play.acts[a][3]]);
      while (play.cues && cue < play.cues.length && T >= play.cues[cue][0]) CUE[play.cues[cue++][1]]();
      if (T >= play.end) (playing = false), labelAll();
    }
    // 启停时小箭头：F18G 开 / 关（方案 5 同时指电动阀）、每台风冷模块启 / 停、水泵启 / 停
    if (on && prev) {
      D2.on.forEach((v, i) => {
        if (v === prev.on[i]) return;
        if (cfg.rooms && F18[i]) spot(F18[i]);
        if (cfg.valves && play.valveFromOn) spot(VALVES[i].g);
      });
      if (D2.mods !== prev.mods) for (let k = Math.min(D2.mods, prev.mods); k < Math.max(D2.mods, prev.mods); k++) spot(MODS[k].g);
      if ((D2.hz > 0) !== (prev.hz > 0)) spot(PUMPS[0].g);
    }
    prev = { on: [...D2.on], mods: D2.mods, hz: D2.hz };
    const show = on && (playing || T > 0);
    cap.classList.toggle("on", show && act >= 0);
    if (act >= 0) {
      const [, title, text] = play.acts[act];
      const html = `<b>${title}</b>${text}`;
      if (cap.dataset.k !== html) (cap.dataset.k = html), (cap.innerHTML = html);
    }
    banner.classList.toggle("on", on && T >= play.banner[0]);
    if (banner.textContent !== play.banner[1]) banner.textContent = play.banner[1];
    // 方案 3：温湿度读数（偏冷变蓝）、上报时 4G 信号
    const cold = D2.room < 25;
    showPin(sensorPin, on && cfg.sensor, `4G 温湿度 ${D2.room.toFixed(1)} ℃ · 55%RH`);
    sensorPin.element.classList.toggle("demo-cold-pin", cold);
    sensorSign.visible = on && !!cfg.sensor && !!play.upl && T >= play.upl[0] && T < play.upl[1];
    // 方案 4：太阳、室外温度
    sun.visible = on && !!cfg.weather;
    if (sun.visible) {
      const h = Math.max(0, Math.min(1, (D2.outdoor - 26) / 10));
      sun.scale.setScalar(0.75 + 0.55 * h);
      disc.material.color.copy(COOLC).lerp(HOTC, h);
      halo.material.color.copy(COOLC).lerp(HOTC, h);
      halo.material.opacity = 0.15 + 0.25 * h;
      X.sun.intensity = SUN0 * (0.75 + 0.5 * h);
    }
    showPin(outPin, on && cfg.weather, `☀ 室外 ${D2.outdoor.toFixed(1)} ℃`);
    outPin.element.classList.toggle("demo-hot-pin", D2.outdoor > 32);
    // 方案 5：电动阀开度
    valvePins.forEach((t, i) => showPin(t, on && cfg.valves, `电动阀 ${(D2.valves[i] * 100).toFixed(0)}%`));
    if (!on) return;
    [0, 1, 2].forEach((i) => {
      put(`data-r${i}`, D2.on[i] ? `开 · ${D2.room.toFixed(1)} ℃ · ${Math.round(D2.people[i])} 人` : "关");
      $(`data-r${i}`)?.classList.toggle("demo-cold", D2.on[i] && D2.room < 25);
      put(`data-v${i}`, D2.valves[i] < 0.02 ? "关闭" : `${(D2.valves[i] * 100).toFixed(0)} %`);
    });
    put("data-sensor", `${D2.room.toFixed(1)} ℃ / 55%RH`);
    $("data-sensor")?.classList.toggle("demo-cold", cold);
    put("data-out", `${D2.outdoor.toFixed(1)} ℃`);
    $("data-out")?.classList.toggle("demo-red", D2.outdoor > 32);
    put("data-lwt", `${D2.lwt.toFixed(1)} ℃`);
    put("data-mods", `${D2.mods} / 8 台`);
    put("data-hz", D2.hz > 0 ? `${D2.hz.toFixed(1)} Hz` : "停");
    put("data-clock", new Date().toTimeString().slice(0, 8));
  });
}
