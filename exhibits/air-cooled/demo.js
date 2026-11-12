// 风冷模块类小机房的方案演示动画（每个方案一段，目前做了方案 1）。
// 方案 1「主机 + 水泵」：挑出 8# 风冷模块和 1# 循环泵，其他模块、备用泵变成透明度 0.1、低饱和度，它们的支管和无关的柜子、线都藏起来；
// 画面右侧叠一块群控界面，点「一键开机 / 一键关机」，按真实连锁顺序动作：开机先开泵、泵运行后再开主机；关机先停主机、延时再停泵。
// 主机、水泵的运行外观（运行彩色、停机灰）也在这里管，其他方案沿用原来的规则。
import { THREE, ease } from "./kit/exhibit-kit.js";
import { uplinkSign } from "./kit/cabinet-interior.js";
import { makeSpot } from "./spot.js";

// 运行外观 + 淡化：每个零件克隆一份材质，run 0～1 在停机灰和本色之间过渡，dim 0～1 变半透明、压低饱和度
function look(group, { on = null, off = "#555b61" } = {}) {
  const items = new Map();
  const offC = new THREE.Color(off);
  const collect = () =>
    group.traverse((o) => {
      if (!o.isMesh || items.has(o) || !o.material || o.material.isShaderMaterial) return;
      const m = o.material.clone();
      o.material = m;
      const keep = o.userData.keep || m.isMeshBasicMaterial; // 接管口的色环、贴图面板只做淡化，不变灰
      const base = on && !keep ? new THREE.Color(on) : m.color.clone();
      const l = base.r * 0.3 + base.g * 0.59 + base.b * 0.11;
      const grey = keep ? base.clone() : on ? offC.clone() : new THREE.Color(l * 0.62, l * 0.62, l * 0.64);
      items.set(o, { o, cast: o.castShadow, m, base, grey, pale: new THREE.Color().setScalar(Math.min(1, l * 0.6 + 0.42)) });
    });
  let shown = "";
  // hi：被挑中时运行状态再往亮蓝色推一些（同群控大屏：运行的模块是蓝色、停机是灰色），0～1
  const HI = new THREE.Color("#7fb0ff");
  return (run, dim, hi = 0) => {
    collect();
    const key = `${run.toFixed(3)}|${dim.toFixed(3)}|${hi.toFixed(3)}|${items.size}`;
    if (key === shown) return;
    shown = key;
    for (const { o, cast, m, base, grey, pale } of items.values()) {
      o.castShadow = cast && dim < 0.5; // 淡化的不投影子，不然地上还留一块影子
      m.color.copy(grey).lerp(base, run).lerp(HI, run * hi * 0.55).lerp(pale, dim * 0.75);
      if (m.transparent !== dim > 0.01) (m.transparent = dim > 0.01), (m.needsUpdate = true);
      m.opacity = 1 - 0.9 * dim;
      m.depthWrite = true; // 淡化后透明度 0.1；照写深度，箱体里层的面不再一层层叠加，看起来才真的淡
    }
  };
}

// 轻量打开（带 lib=N，main.js 的 LITE）不建 mountDemo（方案 1 的演示），但方案库一直靠它给主机、水泵上「运行彩色、停机灰」：
// 1# 泵运行是蓝色、2# 备用是停机灰，⑤ 复制的一排泵也按这两台的颜色（11-12 合并 wip/03-3 后查到：7c66fdc 轻量打开以后两台泵都成了模型本色）。
// 这里只留 mountDemo 每帧里方案库走的那一支（方案号 > SCENE_N：不淡化、按 solve 的 modules / hz），注册位置和 mountDemo 一样（在方案库之前）
export function mountRunLook(X, { MODS, PUMPS, PIPES_BY }) {
  const modLooks = MODS.map((m) => look(m.g));
  const pumpLooks = PUMPS.map((p) => look(p.g, { on: "#2f6fd8" }));
  const runs = { mod: MODS.map(() => 1), pump: PUMPS.map(() => 1) };
  X.onFrame((dt, r) => {
    MODS.forEach((m, k) => {
      runs.mod[k] = ease(runs.mod[k], k < r.modules ? 1 : 0, dt, 0.35);
      modLooks[k](runs.mod[k], 0, 0);
    });
    PUMPS.forEach((p, i) => {
      runs.pump[i] = ease(runs.pump[i], r.hz > 0 && !i ? 1 : 0, dt, 0.35);
      pumpLooks[i](runs.pump[i], 0);
    });
    for (const list of Object.values(PIPES_BY)) for (const mesh of list) mesh.visible = true; // 同 mountDemo：不淡化时模块、泵的支管都显示
  });
}

export function mountDemo(X, { D2, SEL, MODS, PUMPS, PIPES_BY, DEMO, ROOF, UPLINKS = [], PUMP_CAB, CZ, SCENE_N = 6 }) {
  const { world, tag } = X;
  const st = X.state;
  const D1 = () => st.mode === 2; // 面板第 1 项是总览，方案 1 是第 2 项
  const modLooks = MODS.map((m) => look(m.g));
  const pumpLooks = PUMPS.map((p) => look(p.g, { on: "#2f6fd8" }));
  const runs = { mod: MODS.map(() => 1), pump: PUMPS.map(() => 1) };
  let dim = 0;

  // 被挑中设备脚下的提示光环：动作过程中一圈圈往外扩，运行时留一圈淡光
  const halo = (x, z, r) => {
    const g = new THREE.Group();
    g.position.set(x, ROOF + 0.02, z);
    world.add(g);
    const rings = [0, 1].map(() => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.92, r, 64), new THREE.MeshBasicMaterial({ color: "#3fd0ff", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      g.add(m);
      return m;
    });
    return { g, rings, t: 0 };
  };
  const m0 = MODS[SEL].g.position, p0 = PUMPS[0];
  const HALOS = { mod: halo(m0.x, m0.z, 1.45), pump: halo(p0.x, p0.g.position.z, 0.95) };

  // 设备头顶的状态牌：运行（绿）/ 启动中、停机中（黄）/ 已停机（灰）
  const badge = (parent, at) => {
    const t = tag(parent, "", at, "tag tag-main demo-badge");
    t.element.style.pointerEvents = "none";
    return t;
  };
  const modBadge = badge(world, [m0.x, ROOF + 2.95, m0.z]);
  const pumpBadge = badge(world, [p0.x, ROOF + 1.7, p0.g.position.z]);
  const setBadge = (b, text, cls) => {
    if (b.element.dataset.k === text) return;
    b.element.dataset.k = text;
    b.element.innerHTML = text;
    b.element.className = `tag tag-main demo-badge demo-${cls}`; // 只在方案 1 里刷新，demo-hidden 不会被冲掉
  };

  // W01G、FQ24 产品本身顶上的 4G 上云信号（同集水井 4G 模块箱里的动画），挂在产品件上、朝产品正面；只在方案 1 显示
  const signs = UPLINKS.map(([parent, at]) => {
    const m = uplinkSign(0.66);
    m.position.set(...at);
    parent.add(m);
    return m;
  });

  // ---------- 右侧群控界面 ----------
  const hud = document.createElement("div");
  hud.className = "demo-hud";
  hud.innerHTML = `
    <div class="demo-hud-head"><span>风冷模块群控系统</span><i data-clock></i></div>
    <button type="button" class="demo-play" data-play>▶ 播放演示</button>
    <div class="demo-hud-sec">快捷操作</div>
    <div class="demo-hud-ops">
      <button type="button" data-power="1">一键开机</button>
      <button type="button" data-power="0">一键关机</button>
    </div>
    <div class="demo-hud-step" data-step></div>
    <div class="demo-hud-card">
      <div class="demo-hud-name">▸ 8# 风冷模块 <em>W01G</em></div>
      <div class="demo-hud-chips"><b data-mod-state></b><b data-mod-lwt></b><b>远程</b></div>
      <div class="demo-hud-row"><span>出水温度</span><span data-lwt></span></div>
      <div class="demo-hud-row"><span>压机电流</span><span data-amp></span></div>
    </div>
    <div class="demo-hud-card">
      <div class="demo-hud-name">▸ 1# 循环泵 <em>FQ24</em></div>
      <div class="demo-hud-chips"><b data-pump-state></b><b data-hz></b><b>自动</b></div>
    </div>
    <div class="demo-hud-note">开机：先开水泵，确认水流后再开主机<br>关机：先停主机，延时再停水泵</div>`;
  document.body.appendChild(hud);
  // 演示用的小手：在界面上移到按钮上点一下
  const hand = document.createElement("div");
  hand.className = "demo-hand";
  hand.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34"><path fill="#fff" stroke="#1b2a4a" stroke-width="1.2" stroke-linejoin="round" d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l.5-.1V8.5a1.5 1.5 0 0 1 3 0v1.6l.4-.1a1.5 1.5 0 0 1 3 .4V15c0 3.3-2.4 6-5.8 6h-1.4c-1.8 0-3.4-.9-4.4-2.4L4.1 14a1.6 1.6 0 0 1 2.5-2l2.4 2"/></svg><i></i>`;
  document.body.appendChild(hand);
  const $ = (k) => hud.querySelector(`[${k}]`);
  hud.querySelectorAll("[data-power]").forEach((b) => b.addEventListener("click", () => (st.power = b.dataset.power === "1")));
  const set = (k, v) => { const el = $(k); if (el.textContent !== v) el.textContent = v; };

  // ---------- 自动播放：先看 W01G、FQ24 各管什么，再由小手点一键关机 / 开机，镜头跟着去看泵、主机按顺序动作 ----------
  const callout = (at, html) => {
    const t = tag(world, html, at, "tag tag-main demo-callout");
    t.element.style.pointerEvents = "none";
    t.element.classList.add("demo-hidden"); // 标签的显隐由框架按距离管，这里另用一个类强制藏起来
    return t;
  };
  const EB = MODS[SEL].g.position, PX = PUMPS[0].x, PZ0 = PUMPS[0].g.position.z;
  const CALL = {
    w01: callout([EB.x + 1.3, EB.y + 1.25, EB.z + 0.18], "W01G 水机控制器<br><small>接主机通讯口，远程控制主机开关机、读出水温度</small>"),
    fq24: callout([PUMP_CAB.g.position.x + 0.3, ROOF + 1.15, CZ + 0.1], "FQ24 电机控制器<br><small>装进原有水泵柜，控制水泵启停、读运行频率</small>"),
    w01cmd: callout([EB.x + 1.3, EB.y + 1.25, EB.z + 0.18], ""),
    fq24cmd: callout([PUMP_CAB.g.position.x + 0.3, ROOF + 1.15, CZ + 0.1], ""),
  };
  // 控制器收到云端指令、再下发给设备：标注写清两步，产品顶上的 4G 信号同时放大闪一下
  const command = async (who, recv, send, id) => {
    const c = CALL[`${who}cmd`], sign = signs[who === "w01" ? 0 : 1];
    c.element.innerHTML = `<b class="demo-cmd-in">☁ 收到云端指令</b>「${recv}」`;
    c.element.classList.add("demo-cmd");
    show(c, true);
    for (let k = 0; k < 6; k++) (sign.scale.setScalar(k % 2 ? 1 : 1.6), await sleep(180, id));
    await sleep(500, id);
    c.element.innerHTML = `<b class="demo-cmd-out">↓ 下发指令</b>${send}`;
    await sleep(1600, id);
    show(c, false);
  };
  const VIEW = {
    all: [[9.5, ROOF + 9, 11], [-1.2, ROOF + 0.6, 1.2]],
    w01: [[EB.x + 2.9, EB.y + 2.0, EB.z + 1.7], [EB.x + 1.25, EB.y + 1.45, EB.z + 0.18]],
    fq24: [[PUMP_CAB.g.position.x + 0.9, ROOF + 1.5, CZ + 2.9], [PUMP_CAB.g.position.x + 0.35, ROOF + 1.05, CZ]],
    pump: [[PX + 2.6, ROOF + 2.6, PZ0 + 3.2], [PX, ROOF + 0.4, PZ0]],
    mod: [[EB.x + 4.8, ROOF + 4.2, EB.z + 4.2], [EB.x, ROOF + 1.0, EB.z]],
  };
  const fly = (k) => X.flyTo(...VIEW[k]);
  const show = (c, on) => c.element.classList.toggle("demo-hidden", !on);
  let run = 0;
  // 演示时控制器要先「收到指令、下发指令」，设备才动：gate 为 false 时对应设备停在原状态等着；手动点按钮时一直放行
  const gate = { mod: true, pump: true };
  const playBtn = hud.querySelector("[data-play]");
  const sleep = (ms, id) => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no("stop")), ms));
  const until = async (cond, id) => { while (!cond()) await sleep(120, id); };
  const tapAt = async (btn, id) => {
    const r = btn.getBoundingClientRect();
    hand.classList.add("on");
    hand.style.transform = `translate(${r.left + r.width * 0.6}px, ${r.top + r.height * 0.55}px)`;
    await sleep(900, id);
    hand.classList.add("tap");
    btn.click();
    await sleep(350, id);
    hand.classList.remove("tap");
  };
  const stopPlay = () => {
    run++;
    playBtn.textContent = "▶ 播放演示";
    hand.classList.remove("on", "tap");
    Object.values(CALL).forEach((c) => show(c, false));
    gate.mod = gate.pump = true;
    if (PUMP_CAB.open) X.toggle(PUMP_CAB, false);
  };
  async function play() {
    const id = ++run;
    playBtn.textContent = "■ 停止演示";
    try {
      st.power = true;
      const r = hud.getBoundingClientRect();
      hand.style.transform = `translate(${r.left - 60}px, ${r.top + 200}px)`;
      fly("w01"); await sleep(1300, id);
      show(CALL.w01, true); await sleep(3200, id); show(CALL.w01, false);
      fly("fq24"); await sleep(1100, id);
      X.toggle(PUMP_CAB, true); await sleep(700, id);
      show(CALL.fq24, true); await sleep(3200, id); show(CALL.fq24, false);
      X.toggle(PUMP_CAB, false);
      fly("all"); await sleep(1400, id);
      // 一键关机：W01G 收到指令 → 下发给主机 → 主机停；FQ24 收到指令 → 下发给变频器 → 水泵停
      gate.mod = gate.pump = false;
      await tapAt(hud.querySelector('[data-power="0"]'), id);
      fly("w01"); await sleep(1300, id);
      await command("w01", "一键关机", "停机命令 → 8# 风冷模块", id);
      fly("mod"); await sleep(1200, id); // 镜头先到设备跟前，再放行：设备一动就有箭头指着、高亮闪两下
      gate.mod = true; await until(() => DEMO.mod <= 0, id); await sleep(400, id);
      fly("fq24"); await sleep(1100, id);
      X.toggle(PUMP_CAB, true); await sleep(600, id);
      await command("fq24", "主机已停 · 延时停泵", "停泵命令 → 变频器 → 1# 循环泵", id);
      X.toggle(PUMP_CAB, false);
      fly("pump"); await sleep(1200, id); // 镜头先到设备跟前，再放行：设备一动就有箭头指着、高亮闪两下
      gate.pump = true; await until(() => DEMO.pump <= 0, id); await sleep(900, id);
      fly("all"); await sleep(1400, id);
      // 一键开机：FQ24 先收到指令开泵，泵运行后 W01G 再下发开机给主机
      gate.mod = gate.pump = false;
      await tapAt(hud.querySelector('[data-power="1"]'), id);
      fly("fq24"); await sleep(1100, id);
      X.toggle(PUMP_CAB, true); await sleep(600, id);
      await command("fq24", "一键开机", "启泵命令 → 变频器 → 1# 循环泵", id);
      X.toggle(PUMP_CAB, false);
      fly("pump"); await sleep(1200, id); // 镜头先到设备跟前，再放行：设备一动就有箭头指着、高亮闪两下
      gate.pump = true; await until(() => DEMO.pump >= 1, id); await sleep(500, id);
      fly("w01"); await sleep(1300, id);
      await command("w01", "水泵已运行 · 开主机", "开机命令 → 8# 风冷模块", id);
      fly("mod"); await sleep(1200, id); // 镜头先到设备跟前，再放行：设备一动就有箭头指着、高亮闪两下
      gate.mod = true; await until(() => DEMO.mod >= 1 && DEMO.lwt < 7.4, id); await sleep(1200, id);
      gate.mod = gate.pump = true;
      fly("all"); await sleep(1200, id);
      stopPlay();
    } catch (e) { if (e !== "stop") throw e; }
  }
  playBtn.addEventListener("click", () => (playBtn.textContent.startsWith("■") ? stopPlay() : play()));

  let lastMode = null, stopDelay = 0;
  // 设备一开始启动 / 停机：小箭头指一下、高亮闪两下
  const spot = makeSpot(X);
  const moving = { mod: false, pump: false };
  X.onFrame((dt, r) => {
    const d1 = D1();
    // 进入方案 1：镜头飞到能同时看到 1# 模块和 1# 泵的位置，界面出现
    if (st.mode !== lastMode) {
      if (d1 && !location.search.includes("thumb")) fly("all");
      hud.classList.toggle("on", d1);
      if (!d1) stopPlay();
      lastMode = st.mode;
    }
    // 方案 1 的开关机时序
    if (d1) {
      const ramp = (v, goal, sec) => (goal > v ? Math.min(goal, v + dt / sec) : Math.max(goal, v - dt / sec));
      if (st.power) {
        stopDelay = 0;
        if (gate.pump) DEMO.pump = ramp(DEMO.pump, 1, 1.6);
        if (gate.mod) DEMO.mod = ramp(DEMO.mod, DEMO.pump >= 1 ? 1 : 0, 2.2);
      } else {
        if (gate.mod) DEMO.mod = ramp(DEMO.mod, 0, 1.8);
        if (DEMO.mod <= 0) stopDelay += dt;
        if (gate.pump) DEMO.pump = ramp(DEMO.pump, stopDelay > 1.5 ? 0 : 1, 1.6);
      }
      DEMO.lwt = ease(DEMO.lwt, DEMO.mod >= 1 ? 7 : DEMO.mod > 0 ? 10.5 : 12, dt, 2.2);
    }
    dim = ease(dim, d1 ? 1 : 0, dt, 0.35);
    MODS.forEach((m, k) => {
      const goal = d1 ? (k !== SEL ? 0 : DEMO.mod) : st.mode >= 3 && st.mode <= SCENE_N ? (k < D2.mods ? 1 : 0) : k < r.modules ? 1 : 0; // 方案库（方案号 > SCENE_N）按总览的常规运行
      runs.mod[k] = d1 ? goal : ease(runs.mod[k], goal, dt, 0.35);
      modLooks[k](runs.mod[k], k !== SEL ? dim : 0, k !== SEL ? 0 : dim);
      m.tagObj.element.style.opacity = k !== SEL ? String(1 - 0.8 * dim) : "";
    });
    PUMPS.forEach((p, i) => {
      const goal = d1 ? (i ? 0 : DEMO.pump) : st.mode >= 3 && st.mode <= SCENE_N ? (!i && D2.hz > 0 ? 1 : 0) : r.hz > 0 && !i ? 1 : 0; // 方案 2 也是 1# 泵运行、2# 备用
      runs.pump[i] = d1 ? goal : ease(runs.pump[i], goal, dt, 0.35);
      pumpLooks[i](runs.pump[i], i ? dim : 0);
      p.tagObj.element.style.opacity = i ? String(1 - 0.8 * dim) : "";
    });
    for (const [name, list] of Object.entries(PIPES_BY)) {
      const faded = name === "pump1" || (name.startsWith("mod") && name !== `mod${SEL}`);
      for (const mesh of list) mesh.visible = !(faded && dim > 0.5); // 没挑中的模块、备用泵的支管直接藏掉
    }
    for (const [k, g] of [["mod", MODS[SEL].g], ["pump", PUMPS[0].g]]) {
      const mv = d1 && DEMO[k] > 0 && DEMO[k] < 1;
      if (mv && !moving[k]) spot(g);
      moving[k] = mv;
    }
    // 光环、状态牌、界面读数
    for (const [k, h] of Object.entries(HALOS)) {
      const v = DEMO[k], moving = d1 && v > 0 && v < 1;
      h.g.visible = d1;
      h.t = (h.t + dt / (moving ? 1.1 : 2.4)) % 1;
      h.rings.forEach((ring, j) => {
        const t = (h.t + j * 0.5) % 1;
        ring.scale.setScalar(moving ? 1 + t * 0.7 : 1);
        ring.material.opacity = moving ? 0.85 * (1 - t) : v >= 1 ? (j ? 0 : 0.35 + 0.15 * Math.sin(h.t * Math.PI * 2)) : 0;
        ring.material.color.set(moving ? "#ffcc33" : "#3fd0ff");
      });
    }
    for (const b of [modBadge, pumpBadge]) b.element.classList.toggle("demo-hidden", !d1);
    for (const m of signs) m.visible = d1;
    if (!d1) return;
    const stage = (v, goalOn) => (v >= 1 ? ["运行", "run"] : v <= 0 ? ["已停机", "off"] : [goalOn ? "启动中…" : "停机中…", "move"]);
    const [ms, mc] = stage(DEMO.mod, st.power), [ps, pc] = stage(DEMO.pump, st.power);
    setBadge(modBadge, `8# 风冷模块 · ${ms}`, mc);
    setBadge(pumpBadge, `1# 循环泵 · ${ps}`, pc);
    set("data-mod-state", DEMO.mod > 0 ? "制冷" : "待机");
    set("data-mod-lwt", `${DEMO.lwt.toFixed(1)}℃`);
    set("data-lwt", `${DEMO.lwt.toFixed(1)} ℃`);
    set("data-amp", `${(39 * DEMO.mod).toFixed(0)}A / ${(39 * DEMO.mod).toFixed(0)}A`);
    set("data-pump-state", DEMO.pump > 0 ? "运行" : "停止");
    set("data-hz", `${(50 * DEMO.pump).toFixed(1)}Hz`);
    const waiting = (st.power ? (DEMO.pump < 1 && !gate.pump) || (DEMO.pump >= 1 && DEMO.mod < 1 && !gate.mod) : (DEMO.mod > 0 && !gate.mod) || (DEMO.mod <= 0 && DEMO.pump > 0 && !gate.pump));
    const step = waiting ? "… 指令下发中（云端 → 控制器）" : st.power
      ? DEMO.pump < 1 ? "① 正在启动 1# 循环泵…" : DEMO.mod < 1 ? "② 水流正常，正在启动 8# 风冷模块…" : DEMO.lwt > 7.3 ? "③ 主机运行，出水温度下降中…" : "✓ 运行中"
      : DEMO.mod > 0 ? "① 正在停 8# 风冷模块…" : DEMO.pump > 0 ? "② 主机已停，延时停 1# 循环泵…" : "✓ 已停机";
    set("data-step", step);
    $("data-step").dataset.busy = String(!step.startsWith("✓"));
    hud.querySelectorAll("[data-power]").forEach((b) => b.classList.toggle("active", (b.dataset.power === "1") === st.power));
    set("data-clock", new Date().toTimeString().slice(0, 8));
  });
}
