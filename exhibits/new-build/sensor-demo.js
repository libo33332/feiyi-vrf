// B 楼（多联机）的两段传感器演示，右侧一块小面板控制：
// ① 门窗磁：2F 办公室东墙（靠 C 楼分体机这一侧）开一扇平开窗，窗框上装大片、窗扇上装小片（白色），
//    关窗时两片吸合；窗一打开两片分开，传感器亮红灯报警，面板弹出「2F 有人打开窗户」。
// ② 人在传感器：3F 会议室里几个人，陆续走出会议室；人都走了以后吊顶上的人在传感器闪一下（判定无人），天花机自动关闭。
// 每一步镜头先拉到对应的东西上，再动作；动作的设备上方有黄色小箭头指示。
import { THREE, ease } from "./kit/exhibit-kit.js";
import { M as MAT, block, mat } from "./kit/equipment.js";
import { person } from "./people.js";
import { makeSpot } from "./spot.js";

export function mountSensorDemo(X, { FLOORS, MEET3, PIR3, DOOR3 }) {
  const { world, tag } = X;
  const spot = makeSpot(X);
  const WHITE = mat("#f4f5f3", { rough: 0.45 });

  // ---------- 2F 东墙 + 平开窗 + 门窗磁 ----------
  const Y = FLOORS[1], XW = 13.6, T = 0.12; // B 楼东沿 x = 13.6，墙厚 0.12（往楼里长）
  const W0 = 0.7, W1 = 2.1, H0 = Y + 0.9, H1 = Y + 2.2; // 窗洞：z 0.7～2.1，离地 0.9～2.2 米
  const xi = XW - T; // 墙内皮
  for (const [a, b] of [[[xi, Y, -0.16], [XW, Y + 3.05, W0]], [[xi, Y, W1], [XW, Y + 3.05, 3.0]], [[xi, Y, W0], [XW, H0, W1]], [[xi, H1, W0], [XW, Y + 3.05, W1]]]) block(world, a, b, MAT.wall);
  // 窗框（白色铝框，固定）
  const FW = 0.045;
  for (const [a, b] of [[[xi - 0.01, H0, W0], [XW, H0 + FW, W1]], [[xi - 0.01, H1 - FW, W0], [XW, H1, W1]], [[xi - 0.01, H0, W0], [XW, H1, W0 + FW]], [[xi - 0.01, H0, W1 - FW], [XW, H1, W1]]]) block(world, a, b, WHITE);
  // 窗扇：铰链在 z = 0.7 一侧，往室内开
  const sash = new THREE.Group();
  sash.position.set(xi - 0.012, 0, W0 + FW);
  world.add(sash);
  const SW = W1 - W0 - 2 * FW, SH = H1 - H0 - 2 * FW;
  for (const [a, b] of [[[-0.035, H0 + FW, 0], [0, H0 + FW + 0.04, SW]], [[-0.035, H1 - FW - 0.04, 0], [0, H1 - FW, SW]], [[-0.035, H0 + FW, 0], [0, H1 - FW, 0.04]], [[-0.035, H0 + FW, SW - 0.04], [0, H1 - FW, SW]]]) block(sash, a, b, WHITE);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.008, SH - 0.08, SW - 0.08), new THREE.MeshStandardMaterial({ color: "#cfe6ef", transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }));
  glass.position.set(-0.018, (H0 + H1) / 2, SW / 2);
  sash.add(glass);
  block(sash, [-0.06, Y + 1.5, SW - 0.12], [-0.035, Y + 1.62, SW - 0.09], mat("#b9bdc0", { metal: 0.5, rough: 0.35 })); // 执手
  // 门窗磁：大片（主体，带指示灯）贴在窗框内侧、窗扇开启边旁边；小片（磁铁）贴在窗扇开启边上，两片并排
  const MY = Y + 1.55;
  const big = new THREE.Group();
  big.position.set(xi - 0.012, MY, W1 - FW - 0.002);
  world.add(big);
  block(big, [-0.022, -0.045, -0.002], [0, 0.045, 0.028], WHITE);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshStandardMaterial({ color: "#3a0b0b", emissive: "#ff3020", emissiveIntensity: 0 }));
  led.position.set(-0.023, 0.03, 0.013);
  big.add(led);
  const small = new THREE.Group();
  small.position.set(-0.035, MY, SW - 0.035);
  sash.add(small);
  block(small, [-0.016, -0.025, -0.02], [0, 0.025, 0], WHITE);
  const winTag = tag(big, "门窗磁传感器", [-0.05, 0.12, 0], "tag tag-dim");
  winTag.element.style.pointerEvents = "none";

  // ---------- 3F 会议室：几个人 ----------
  const Y3 = FLOORS[2];
  const SPOTS = [[10.1, -2.75], [11.1, -2.75], [12.1, -2.75], [10.6, -0.55], [11.7, -0.55]];
  const crowd = SPOTS.map(([x, z], i) => {
    const g = person(i, 2);
    // 每个人一份自己的材质，离开时单独渐隐
    const mats = [];
    g.traverse((o) => o.isMesh && ((o.material = o.material.clone()), mats.push(o.material)));
    g.userData.mats = mats;
    world.add(g);
    const p = { g, home: new THREE.Vector3(x, Y3, z), path: [], t: 0, go: 0, walk: false, s: 1 };
    // 走出会议室：先横着走到西头靠门那条过道，再从门出去
    p.path = [p.home.clone(), new THREE.Vector3(9.25, Y3, z), new THREE.Vector3(9.17, Y3, -0.2), new THREE.Vector3(9.17, Y3, 0.45), new THREE.Vector3(7.2, Y3, 0.45)]; // 出门后往西走，不朝镜头走
    return p;
  });
  const fade = (p, o) => p.g.userData.mats.forEach((m) => ((m.transparent = o < 0.999), (m.opacity = o), (m.depthWrite = o > 0.5)));
  const placeHome = () => crowd.forEach((p) => {
    p.g.position.copy(p.home);
    p.g.rotation.y = p.home.z < -1.65 ? 0 : Math.PI; // 面朝会议桌
    p.walk = false; p.go = 0; p.t = 0; p.s = 1;
    p.g.scale.setScalar(p.g.userData.base);
    fade(p, 1);
    p.g.visible = true;
  });
  placeHome();
  const inRoom = () => crowd.filter((p) => p.s > 0.5).length;
  // 人在传感器闪光圈
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.12, 40), new THREE.MeshBasicMaterial({ color: "#3fd0ff", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, -0.012, 0);
  PIR3.add(ring);
  let pirFlash = 0;

  // ---------- 右侧面板 ----------
  const hud = document.createElement("div");
  hud.className = "demo-hud on";
  hud.innerHTML = `
    <div class="demo-hud-head"><span>B 楼 · 智能传感</span><i data-clock></i></div>
    <button type="button" class="demo-play" data-win>▶ 门窗磁演示</button>
    <button type="button" class="demo-play" data-pir>▶ 人在传感器演示</button>
    <div class="demo-alarm" data-alarm><b>⚠ 报警</b>2F 办公室有人打开窗户<small data-alarm-time></small></div>
    <div class="demo-hud-card">
      <div class="demo-hud-name">▸ 2F 办公室 · 门窗磁</div>
      <div class="demo-hud-row"><span>窗户</span><span data-win-state></span></div>
    </div>
    <div class="demo-hud-card">
      <div class="demo-hud-name">▸ 3F 会议室 · 人在传感器</div>
      <div class="demo-hud-row"><span>在室人数</span><span data-people></span></div>
      <div class="demo-hud-row"><span>判定</span><span data-pir-state></span></div>
      <div class="demo-hud-row"><span>天花机</span><span data-ac></span></div>
    </div>`;
  document.body.appendChild(hud);
  const $ = (k) => hud.querySelector(`[${k}]`);
  const put = (k, v) => { const el = $(k); if (el.textContent !== v) el.textContent = v; };
  const callout = (at, parent = world) => {
    const t = tag(parent, "", at, "tag tag-main demo-callout");
    t.element.style.pointerEvents = "none";
    t.element.classList.add("demo-hidden");
    return t;
  };
  const CW = callout([-0.25, 0.28, -0.3], big), CP = callout([0, -0.45, 0], PIR3), CR = callout([11.1, Y3 + 2.0, -1.6]), CA = callout([0, -0.5, 0], MEET3.c.g);
  const say = (c, html) => (c.element.innerHTML = html, c.element.classList.remove("demo-hidden"));
  const hush = (...cs) => cs.forEach((c) => c.element.classList.add("demo-hidden"));

  // ---------- 状态 ----------
  const S = { open: 0, openGoal: 0, alarm: false, ac: true };
  let run = 0;
  const sleep = (ms, id) => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no("stop")), ms));
  const until = async (cond, id) => { while (!cond()) await sleep(120, id); };
  const VIEW = {
    win: [[10.6, Y + 1.75, 2.9], [13.45, Y + 1.5, 1.4]],
    winNear: [[12.0, Y + 1.85, 3.1], [13.4, MY, 1.75]],
    room: [[10.2, Y3 + 2.4, 5.2], [10.5, Y3 + 1.0, -1.4]], // 门在画面左侧，人走出门能看到
    pir: [[11.95, Y3 + 1.35, 0.35], [12.6, Y3 + 2.45, -0.9]],
    ac: [[10.5, Y3 + 1.4, 0.4], [11.1, Y3 + 2.45, -1.6]],
  };
  const fly = (k) => X.flyTo(...VIEW[k]);
  const stop = () => {
    run++;
    hush(CW, CP, CR, CA);
    $("data-win").textContent = "▶ 门窗磁演示";
    $("data-pir").textContent = "▶ 人在传感器演示";
  };
  async function playWin() {
    const id = ++run;
    $("data-win").textContent = "■ 停止演示";
    try {
      S.openGoal = 0;
      fly("win"); await sleep(1400, id);
      say(CW, "门窗磁传感器<br><small>大片装在窗框、小片装在窗扇；关窗时两片吸合在一起</small>"); await sleep(3000, id); hush(CW);
      fly("winNear"); await sleep(1400, id);
      spot(sash);
      S.openGoal = 1; await until(() => S.alarm, id);
      spot(big);
      say(CW, "<b class=\"demo-cmd-out\">⚠ 两片分开 → 报警</b>窗户被打开，信号上传平台"); await sleep(3600, id); hush(CW);
      fly("win"); await sleep(900, id);
      S.openGoal = 0; await until(() => S.open < 0.02, id); await sleep(1200, id);
    } catch (e) { if (e !== "stop") throw e; }
    if (id === run) stop();
  }
  async function playPir() {
    const id = ++run;
    $("data-pir").textContent = "■ 停止演示";
    try {
      placeHome(); S.ac = true; pirFlash = 0;
      fly("room"); await sleep(1400, id);
      say(CR, "3F 会议室有人<br><small>人在传感器检测到有人，天花机运行</small>"); await sleep(2800, id); hush(CR);
      crowd.forEach((p, i) => ((p.go = i * 0.9), (p.walk = true)));
      await until(() => inRoom() === 0, id); await sleep(700, id);
      fly("pir"); await sleep(1400, id);
      spot(PIR3); pirFlash = 1.6;
      say(CP, "人在传感器<br><small>检测不到人 → 判定会议室无人</small>"); await sleep(2800, id); hush(CP);
      fly("ac"); await sleep(1400, id);
      spot(MEET3.c.g); S.ac = false;
      say(CA, "天花机自动关闭<br><small>人走了空调就关，不再白白开着</small>"); await sleep(3000, id); hush(CA);
      fly("room"); await sleep(1200, id);
    } catch (e) { if (e !== "stop") throw e; }
    if (id === run) stop();
  }
  $("data-win").addEventListener("click", () => ($("data-win").textContent.startsWith("■") ? stop() : (stop(), playWin())));
  $("data-pir").addEventListener("click", () => ($("data-pir").textContent.startsWith("■") ? (stop(), placeHome(), (S.ac = true)) : (stop(), playPir())));

  X.running(MEET3.c.g, () => S.ac);
  let clock = 0, doorT = 0;
  X.onFrame((dt) => {
    clock += dt;
    // 窗扇开合、报警
    S.open += Math.sign(S.openGoal - S.open) * Math.min(Math.abs(S.openGoal - S.open), dt / 1.4);
    sash.rotation.y = -S.open * 0.8;
    const was = S.alarm;
    S.alarm = S.open > 0.05;
    if (S.alarm && !was) $("data-alarm-time").textContent = new Date().toTimeString().slice(0, 8);
    led.material.emissiveIntensity = S.alarm ? (Math.sin(clock * 12) > 0 ? 2.5 : 0.2) : 0;
    $("data-alarm").classList.toggle("on", S.alarm);
    put("data-win-state", S.alarm ? "已打开 · 报警" : "关闭");
    $("data-win-state").classList.toggle("demo-red", S.alarm);
    // 人走出会议室
    for (const p of crowd) {
      if (!p.walk) continue;
      p.go -= dt;
      if (p.go > 0) continue;
      p.t += dt * 1.1; // 每秒约 1.1 米
      let d = p.t, k = 0;
      while (k < p.path.length - 1 && d > p.path[k].distanceTo(p.path[k + 1])) d -= p.path[k].distanceTo(p.path[k + 1]), k++;
      if (k >= p.path.length - 1) { p.s = 0; p.g.visible = false; continue; }
      const a = p.path[k], b = p.path[k + 1], dir = b.clone().sub(a).normalize();
      p.g.position.copy(a).addScaledVector(dir, d);
      // 出了门再走 0.6 米开始渐隐，走到终点时完全看不见
      if (k === 3) (p.s = Math.max(0, 1 - (9.0 - p.g.position.x) / 1.6)), fade(p, Math.min(1, p.s));
      p.g.position.y = a.y + Math.abs(Math.sin(p.t * 6)) * 0.03; // 走路一颠一颠
      p.g.rotation.y = Math.atan2(dir.x, dir.z);
    }
    // 会议室门：有人走近门口就开，人都过去了就关
    const near = crowd.some((p) => p.walk && p.s > 0.05 && Math.hypot(p.g.position.x - 9.17, p.g.position.z + 0.2) < 1.1);
    doorT = ease(doorT, near ? 1 : 0, dt, 0.3);
    DOOR3.rotation.y = -1.35 * doorT;
    // 人在传感器闪光、天花机开关
    if (pirFlash > 0) pirFlash -= dt;
    ring.material.opacity = pirFlash > 0 ? (Math.sin(pirFlash * 14) > 0 ? 0.95 : 0.1) : 0;
    MEET3.t = ease(MEET3.t, S.ac ? 1 : 0, dt, 0.4);
    MEET3.airs.forEach((air) => air(dt, S.ac));
    MEET3.c.led.material.emissiveIntensity = 2 * MEET3.t;
    const n = crowd.filter((p) => p.s > 0.5 && p.g.position.z < -0.15).length; // 走出会议室门就不算在室
    put("data-people", `${n} 人`);
    put("data-pir-state", n ? "有人" : pirFlash > 0 || !S.ac ? "无人" : "检测中…");
    put("data-ac", S.ac ? "运行" : "已关闭");
    put("data-clock", new Date().toTimeString().slice(0, 8));
  });
}
