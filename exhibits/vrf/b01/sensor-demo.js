// 11-12 照 01 exhibits/new-build/sensor-demo.js 原样复制（11 号方案库第 3 条「传感器联动」用），只在最后多返回几个函数给方案库播放条调。
// B 楼（多联机）的两段传感器演示，右侧一块小面板控制：
// ① 门窗磁：2F 办公室东墙（靠 C 楼分体机这一侧）开一扇平开窗，窗框上装大片、窗扇上装小片（白色），
//    关窗时两片吸合；窗一打开两片分开，传感器亮红灯报警，面板弹出「2F 有人打开窗户」。
// ② 人在传感器：3F 会议室里几个人，陆续走出会议室；人都走了以后吊顶上的人在传感器闪一下（判定无人），天花机自动关闭。
// 每一步镜头先拉到对应的东西上，再动作；动作的设备上方有黄色小箭头指示。
import { THREE, ease } from "./kit/exhibit-kit.js";
import { M as MAT, block, mat } from "./kit/equipment.js";
import { person } from "./people.js";
import { makeSpot } from "./spot.js";

export function mountSensorDemo(X, { FLOORS, MEET3, PIR3, DOOR3, PIRS = [], onPirStep = () => {}, onWinStep = () => {} }) {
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
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 10), new THREE.MeshStandardMaterial({ color: "#3a0b0b", emissive: "#ff3020", emissiveIntensity: 0 }));
  led.position.set(-0.023, 0.03, 0.013);
  big.add(led);
  const small = new THREE.Group();
  small.position.set(-0.035, MY, SW - 0.035);
  sash.add(small);
  block(small, [-0.016, -0.025, -0.02], [0, 0.025, 0], WHITE);
  const winTag = tag(big, "门窗磁传感器", [-0.05, 0.12, 0], "tag tag-dim");
  // 冷气外泄（11-18 用户：开窗冷气往外跑要有动画）：和天花机送风同一种蓝色流线（X.airFlow），上中下三排从屋里窗前穿过窗口往窗外飘、略往下沉；
  //   窗开得越大越浓，关上就淡掉
  const cold = (() => {
    const zc = (W0 + W1) / 2, w = W1 - W0 - 0.35;
    const flows = [H1 - 0.3, (H0 + H1) / 2, H0 + 0.3].map((y) => X.airFlow([xi - 0.75, y, zc], { width: w, dir: [1, 0, 0], drop: 0.12, count: 6, color: [0.25, 0.6, 1.0] }));
    return (dt, k) => flows.forEach((f) => f(dt, Math.max(0, Math.min(1, (k - 0.15) * 1.4))));
  })();
  winTag.element.style.pointerEvents = "none";
  // 开窗报警强化（11-18 用户；同日「有点强了」「再弱一点」调了两次：波纹、红光、光晕都淡一些、慢一些）：报警时 ① 门窗磁上一圈圈红色波纹往外扩 ② 整个窗洞红光一闪一闪 ③ 窗上方一块闪烁的红色报警牌 ④ 画面四周一圈红色光晕
  const alarmFx = (() => {
    const RED = "#ff2b2b";
    const rings = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.07, 48), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
      m.rotation.y = Math.PI / 2; // 贴着窗框、面朝屋里
      m.position.set(big.position.x - 0.03, MY, big.position.z + 0.013);
      m.renderOrder = 30;
      world.add(m);
      return m;
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(W1 - W0, H1 - H0), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    glow.rotation.y = Math.PI / 2;
    glow.position.set(xi - 0.02, (H0 + H1) / 2, (W0 + W1) / 2);
    world.add(glow);
    const sign = tag(world, "⚠ 报警 · 窗户被打开", [xi - 0.25, H1 + 0.4, (W0 + W1) / 2], "tag tag-main win-alarm-tag demo-hidden");
    sign.element.style.pointerEvents = "none";
    const veil = document.createElement("div");
    veil.className = "win-alarm-veil";
    document.body.append(veil);
    let t = 0, on = false;
    return (dt, alarm) => {
      if (alarm !== on) (on = alarm), sign.element.classList.toggle("demo-hidden", !on), veil.classList.toggle("on", on), (t = 0);
      for (const r of rings) r.visible = on;
      glow.visible = on;
      if (!on) return;
      t += dt;
      rings.forEach((r, i) => { const k = (t * 0.8 + i / 3) % 1; r.scale.setScalar(1 + k * 5); r.material.opacity = 0.45 * (1 - k); });
      glow.material.opacity = 0.04 + 0.06 * (0.5 + 0.5 * Math.sin(t * 5));
    };
  })();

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
  // 门窗磁演示拆成三步（11-12 用户：「想看哪个就点哪个」）：点哪一步就从哪一步开始，前面的状态直接摆好（点 ③ 时窗户先是开着的）
  // 11-12 用户：门窗磁也分原本状态 / 推荐产品——① 没有门磁（原本状态）；② 安装门磁 ③ 开窗报警 ④ 关窗解除（推荐产品）
  // 11-18 用户：原本状态拆成「有人开窗」「冷气外跑」（开着窗冷气往外跑要有动画），推荐产品三步不变
  const WIN_STEPS = ["有人开窗", "冷气外跑", "安装门磁", "开窗报警", "关窗解除"];
  // 人在传感器演示也拆成四步（11-12 用户）：点 ③ ④ 时会议室直接是人走光的样子
  // 11-12 用户：加「安装传感器」一步，原本状态 = ①②（会议室里还没有人在传感器），推荐产品 = ③④⑤
  const PIR_STEPS = ["有人开会", "散会离开", "安装", "判定无人", "自动关机"]; // ③ 是安装人在传感器（按钮宽，写短）
  hud.innerHTML = `
    <div class="demo-hud-head"><span>B 楼 · 智能传感</span><i data-clock></i></div>
    <button type="button" class="demo-play" data-win>▶ 门窗磁演示</button>
    <div class="demo-steps-row five" data-win-steps>${WIN_STEPS.map((t, i) => `<button type="button" data-win-step="${i}"><span>${"①②③④⑤"[i]}</span>${t}</button>`).join("")}</div>
    <button type="button" class="demo-play" data-pir>▶ 人在传感器演示</button>
    <div class="demo-steps-row five" data-pir-steps>${PIR_STEPS.map((t, i) => `<button type="button" data-pir-step="${i}"><span>${"①②③④⑤"[i]}</span>${t}</button>`).join("")}</div>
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
    cold: [[11.2, Y + 2.3, 4.4], [13.9, Y + 1.4, 1.2]], // 冷气外跑：屋里斜后方看窗口，窗外也在画面里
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
    winMark(-1);
    pirMark(-1);
  };
  const pirMark = (k) => hud.querySelectorAll("[data-pir-step]").forEach((b, i) => (b.classList.toggle("on", i === k), b.classList.toggle("done", k >= 0 && i < k)));
  // 人在传感器装没装：没装时四层会议室吊顶上的都藏掉（标签也藏）；pop：安装那一下从小放大到原尺寸
  let pop = null, walkK = 1; // walkK：人走路的快慢倍数
  const setFit = (on) => {
    for (const { g, t } of PIRS) ((g.visible = on), g.scale.setScalar(1), t?.element.classList.toggle("demo-hidden", !on));
    if (!on) pop = null;
  };
  // 门窗磁装没装（原本状态没有）；winPop：安装那一下两片从小放大到原尺寸
  let winFit = true, winPop = null;
  const setWinFit = (on) => {
    winFit = on;
    big.visible = small.visible = on;
    big.scale.setScalar(1), small.scale.setScalar(1);
    winTag.element.classList.toggle("demo-hidden", !on);
    if (!on) winPop = null;
  };
  // 人都已经走出会议室（从后面几步开始看时用）
  const emptyRoom = () => crowd.forEach((p) => ((p.walk = false), (p.s = 0), (p.g.visible = false)));
  // 步骤按钮：当前这一步品牌蓝，看过的变浅
  const winMark = (k) => hud.querySelectorAll("[data-win-step]").forEach((b, i) => (b.classList.toggle("on", i === k), b.classList.toggle("done", k >= 0 && i < k)));
  // from：从第几步开始（0 起）；前面几步不播，窗户直接摆到那一步开始时的样子
  const WIN_PLAY = [
    async (id) => { // ① 有人开窗：没有门窗磁，开了窗没人知道
      setWinFit(false); S.open = S.openGoal = 0;
      fly("win"); await sleep(1200, id);
      spot(sash);
      S.openGoal = 1; await until(() => S.open > 0.95, id);
      say(CW, "有人打开窗户<br><small>窗上没有门窗磁，平台不知道窗开了</small>"); await sleep(2600, id); hush(CW);
    },
    async (id) => { // ② 冷气外跑：窗开着、空调照开，冷气从窗口往外跑（蓝色气流），最后关窗
      setWinFit(false); S.open = S.openGoal = 1;
      fly("cold"); await sleep(1400, id);
      say(CW, "冷气往外跑<br><small>空调照样开着，冷气从窗口一直往外跑，白白浪费</small>"); await sleep(4200, id); hush(CW);
      S.openGoal = 0; await until(() => S.open < 0.02, id);
    },
    async (id) => { // ② 安装门磁：大片装窗框、小片装窗扇（放大飞上去）
      setWinFit(false); S.open = S.openGoal = 0;
      fly("winNear"); await sleep(1400, id);
      setWinFit(true); winPop = { t: 0 };
      spot(big);
      say(CW, "安装门窗磁<br><small>大片装在窗框、小片装在窗扇；关窗时两片吸合在一起</small>"); await sleep(3000, id); hush(CW);
    },
    async (id) => { // ③ 开窗报警：窗一开两片分开，红灯闪、面板报警
      setWinFit(true); S.open = S.openGoal = 0;
      fly("winNear"); await sleep(1200, id);
      spot(sash);
      S.openGoal = 1; await until(() => S.alarm, id);
      spot(big);
      say(CW, "<b class=\"demo-cmd-out\">⚠ 两片分开 → 报警</b>窗户被打开，信号上传平台"); await sleep(3600, id); hush(CW);
    },
    async (id) => { // ④ 关窗解除：窗关上两片吸合，报警消失
      setWinFit(true); S.open = S.openGoal = 1;
      fly("win"); await sleep(1400, id);
      S.openGoal = 0; await until(() => S.open < 0.02, id);
      spot(big);
      say(CW, "窗户关上<br><small>两片吸合，报警解除</small>"); await sleep(2400, id); hush(CW);
    },
  ];
  // from / to：从第几步放到第几步（0 起，含 to）；方案库原本状态放 0、推荐产品放 1～3
  async function playWin(from = 0, to = WIN_PLAY.length - 1) {
    const id = ++run;
    $("data-win").textContent = "■ 停止演示";
    try {
      for (let k = from; k <= to; k++) {
        winMark(k);
        onWinStep(k); // 方案库讲解条下面的小步骤跟着亮（../main.js）
        await WIN_PLAY[k](id);
      }
      await sleep(600, id);
    } catch (e) { if (e !== "stop") throw e; }
    if (id === run) stop();
  }
  // from：从第几步开始（0 起）；前面几步不播，会议室直接摆到那一步开始时的样子
  const PIR_PLAY = [
    // ①② 是方案库的「原本状态」，11-12 用户：加快——等待、字幕时间砍到六成左右，人走路快一倍、出门间隔从 0.9 秒缩到 0.4 秒
    async (id) => { // ① 有人开会：会议室里 5 个人，天花机运行（原本状态：吊顶上还没有人在传感器）
      placeHome(); S.ac = true; pirFlash = 0; setFit(false);
      fly("room"); await sleep(900, id);
      say(CR, "3F 会议室有人开会<br><small>会议室天花机开着</small>"); await sleep(1600, id); hush(CR);
    },
    async (id) => { // ② 散会离开：人陆续走出会议室，走光了天花机还开着
      placeHome(); S.ac = true; pirFlash = 0; setFit(false);
      fly("room"); await sleep(600, id);
      say(CR, "散会了<br><small>人陆续走出会议室，没人记得关空调</small>");
      walkK = 2;
      crowd.forEach((p, i) => ((p.go = i * 0.4), (p.walk = true)));
      await until(() => inRoom() === 0, id); hush(CR); await sleep(300, id);
      fly("ac"); await sleep(900, id);
      spot(MEET3.c.g);
      say(CA, "人都走了，天花机还开着<br><small>没人知道会议室已经空了，空调一直吹</small>"); await sleep(2200, id); hush(CA);
    },
    async (id) => { // ③ 安装传感器：会议室吊顶装上人在传感器（放大飞上去）
      emptyRoom(); S.ac = true; pirFlash = 0; setFit(false);
      fly("pir"); await sleep(1400, id);
      setFit(true); pop = { t: 0 };
      spot(PIR3);
      say(CP, "安装人在传感器<br><small>装在会议室吊顶上，每个会议室一个</small>"); await sleep(3000, id); hush(CP);
    },
    async (id) => { // ④ 判定无人：人在传感器闪一下
      emptyRoom(); S.ac = true; setFit(true);
      fly("pir"); await sleep(1400, id);
      spot(PIR3); pirFlash = 1.6;
      say(CP, "人在传感器<br><small>检测不到人 → 判定会议室无人</small>"); await sleep(2800, id); hush(CP);
    },
    async (id) => { // ⑤ 自动关机：天花机关闭
      emptyRoom(); S.ac = true; setFit(true);
      fly("ac"); await sleep(1400, id);
      spot(MEET3.c.g); S.ac = false;
      say(CA, "天花机自动关闭<br><small>人走了空调就关，不再白白开着</small>"); await sleep(3000, id); hush(CA);
      fly("room"); await sleep(1200, id);
    },
  ];
  // from / to：从第几步放到第几步（0 起，含 to）；方案库原本状态放 0～1、推荐产品放 2～4
  async function playPir(from = 0, to = PIR_PLAY.length - 1) {
    const id = ++run;
    $("data-pir").textContent = "■ 停止演示";
    try {
      for (let k = from; k <= to; k++) {
        pirMark(k);
        onPirStep(k); // 方案库讲解条下面的小步骤跟着亮（../main.js）
        await PIR_PLAY[k](id);
      }
    } catch (e) { if (e !== "stop") throw e; }
    if (id === run) stop();
  }
  hud.querySelector("[data-pir-steps]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pir-step]");
    if (b) (stop(), playPir(Number(b.dataset.pirStep)));
  });
  hud.querySelector("[data-win-steps]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-win-step]");
    if (b) (stop(), playWin(Number(b.dataset.winStep)));
  });
  $("data-win").addEventListener("click", () => ($("data-win").textContent.startsWith("■") ? stop() : (stop(), playWin())));
  $("data-pir").addEventListener("click", () => ($("data-pir").textContent.startsWith("■") ? (stop(), placeHome(), (S.ac = true)) : (stop(), playPir())));

  X.running(MEET3.c.g, () => S.ac);
  let clock = 0, doorT = 0;
  X.onFrame((dt) => {
    if (pop) {
      pop.t += dt / 0.7;
      const k = Math.min(1, pop.t), sc = k < 1 ? 0.05 + 2.6 * k - 1.65 * k * k : 1; // 0 → 冲到约 1.05 → 1
      PIR3.scale.setScalar(Math.max(0.05, sc));
      if (k >= 1) pop = null;
    }
    clock += dt;
    // 窗扇开合、报警
    S.open += Math.sign(S.openGoal - S.open) * Math.min(Math.abs(S.openGoal - S.open), dt / 1.4);
    sash.rotation.y = -S.open * 0.8;
    cold(dt, S.open);
    alarmFx(dt, winFit && S.open > 0.05);
    const was = S.alarm;
    S.alarm = winFit && S.open > 0.05; // 没装门窗磁：窗开着也没人知道
    if (winPop) {
      winPop.t += dt / 0.7;
      const k = Math.min(1, winPop.t), sc = k < 1 ? 0.05 + 2.6 * k - 1.65 * k * k : 1;
      big.scale.setScalar(Math.max(0.05, sc)), small.scale.setScalar(Math.max(0.05, sc));
      if (k >= 1) winPop = null;
    }
    if (S.alarm && !was) $("data-alarm-time").textContent = new Date().toTimeString().slice(0, 8);
    led.material.emissiveIntensity = S.alarm ? (Math.sin(clock * 12) > 0 ? 2.5 : 0.2) : 0;
    $("data-alarm").classList.toggle("on", S.alarm);
    put("data-win-state", S.alarm ? "已打开 · 报警" : S.open > 0.05 ? "已打开 · 冷气外泄" : "关闭");
    $("data-win-state").classList.toggle("demo-red", S.alarm);
    // 人走出会议室
    for (const p of crowd) {
      if (!p.walk) continue;
      p.go -= dt;
      if (p.go > 0) continue;
      p.t += dt * 1.1 * walkK; // 每秒约 1.1 米（原本状态里 ×2）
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
  // 方案库播放条（../main.js）调：播人在传感器 / 门窗磁演示、停止、人回到会议室
  return { playWin, playPir, setFit, setWinFit, empty: emptyRoom, stop: () => (stop(), placeHome(), (S.ac = true)), VIEW, fly };
}
