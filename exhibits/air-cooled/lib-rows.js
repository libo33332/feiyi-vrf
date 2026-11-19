// 方案库 ⑤ 配套数量用的「加减一排」（2026-11-12 01-1 窗口照 01 的 lib-row.js 写的）。
// mountGroups：主机台数。屋面那 8 台模块并成一组 = 主机 1；填 2、3 时在屋面东边空地上再画简化的模块组（每组 2 台模块，复制主控模块那台：
//   电控箱门开着、W01P 和 30W开关电源装好、箱顶天线连云），最多画 3 组，多的写「另有 x 组」。新加的从上面落下来，减掉的升上去收起。
//   用法：const g = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: () => false })；每帧 g.tick(dt, mode)；这一块写 row: true；镜头框 g.box()。
//   inBox()：W01P 不在模块电控箱里（第 5、6 条方式二装在新加的飞奕箱里）时传 () => true，复制的模块组不带 W01P、不连云，牌子只写「主机 n」。
import { THREE } from "./kit/exhibit-kit.js";
import { waves, link, BLUE } from "./signals.js";

export const GROUP_MAX = 3;

//   cloudOut（2026-11-18 晚加，默认 false = 原来的样子）：⑤ 的云放到楼东墙外（ctx.CLOUD_OUT，和照 01 标准改的条 ③ 的云一侧），
//     不在屋面正上方（11-18 标准第 5 条：云放楼外、比室外地坪高，别让人以为是加装的设备）。照 01 改过的条传 true
//   fyBox（2026-11-18 晚加，默认 null = 原来的样子）：W01P 装在电控箱下新加的飞奕标准箱里（plans/c12-box.js）时，
//     传 () => ({ g: 箱子三维组, tip: 箱子天线尖 })，⑤ 复制的模块组也各带一个装好的飞奕箱（一台设备一个箱子），箱子天线连云；不传时照旧不带箱、不连云
//   tagAt（2026-11-18 晚加，默认 null = 原来的位置）：{ roof: [x, y, z], more: [x, y, z] } 改「主机 1」牌、「另有 n 台主机」牌挂在哪。
//     ⑤ 镜头要框楼下几层客房时退得远，原来的位置三块牌叠在一起（11-18 自测第 2 条填 8 台时叠 668～1799 px²）
export function mountGroups(ctx, { modes, count, inBox = () => false, cloudOut = false, fyBox = null, tagAt = null }) {
  const { X, world, LIB, MODS, ROOF, SIG, CLOUDV, W01, M8, ptBox, union, box3, modsBox, TG } = ctx;
  const V3 = THREE.Vector3;
  const G = new THREE.Group();
  G.userData.lib = ctx.ALL_LIB; // 不被虚化
  G.visible = false;
  world.add(G);
  // 第 2、3 组的位置：屋面东边（水泵柜北边），每组两台模块沿 z 排
  const SLOT = [[4.55, -3.0], [4.55, -0.3]];
  const S = { slots: null, frames: 0, sig: "" };
  const n = () => Math.max(1, Math.round(count() || 1));
  const roofTag = X.tag(world, "", tagAt?.roof ?? [-4.6, ROOF + 3.1, -1.6], `${TG} tag-rule`); // 屋面那组的西半边上方（东边是第 2、3 组的牌子）
  const more = X.tag(world, "", tagAt?.more ?? [6.4, ROOF + 2.9, 1.4], `${TG} tag-warn`);
  // 填到 3 组时「主机 2」「主机 3」两张牌合成一张，挂在两组中间：两组在屋面上前后排，从 ⑤ 的视角看两张牌上下叠在一起（11-12 嵌在首页 800 宽查到）
  const pair = X.tag(world, "", [SLOT[0][0] + 0.4, ROOF + 2.75, (SLOT[0][1] + SLOT[1][1]) / 2 - 0.6], `${TG} tag-rule`);
  function build() {
    const box = inBox();
    const sig = `${box}`;
    if (S.slots && S.sig === sig) return;
    if (S.slots) for (const sl of S.slots) G.remove(sl.g);
    S.sig = sig;
    const map = new Map();
    const src = [M8.g, MODS[6].g];
    S.slots = SLOT.map(([x, z], k) => {
      const g = new THREE.Group();
      G.add(g);
      src.forEach((s, j) => {
        s.updateMatrixWorld(true);
        const cl = cloneVisual(s, map);
        if (!cl) return;
        cl.position.set(0, 0, j ? -1.2 : 0);
        cl.visible = true;
        g.add(cl);
        if (j) return;
        // W01P 和给它供电的 30W开关电源（都是产品件，装的时候有落下、缩放动画）摆到装好的位置；
        // W01P 在飞奕箱里的装法：复制的电控箱里不放 W01P、导轨、电源、线、天线
        for (const src of [W01.w01, W01.psu?.g]) {
          const c = src && map.get(src);
          if (c) (c.visible = !box), c.scale.setScalar(1), (c.position.y = src.userData.home ?? c.position.y);
        }
        for (const o of W01.parts) { const c = map.get(o); if (c) c.visible = !box; }
      });
      // 飞奕标准箱（fyBox）：箱子是挂在 world 上的柜子，不在 M8.g 里，单独复制一份，按它和主控模块的相对位置摆进这一组（箱里的线挂在 M8.g 上，上面已经跟着复制了）
      let fb = null;
      try { fb = box && fyBox ? fyBox() : null; } catch (err) { console.warn("⑤ 模块组：fyBox 出错，复制的组不带飞奕箱", err); }
      if (fb?.g) {
        fb.g.updateMatrixWorld(true);
        M8.g.updateMatrixWorld(true);
        const c = cloneVisual(fb.g, map);
        if (c) {
          const wp = fb.g.getWorldPosition(new V3()), mp = M8.g.getWorldPosition(new V3());
          c.position.copy(wp.sub(mp));
          c.visible = true;
          g.add(c);
        }
      }
      const tipSrc = fb?.tip ?? W01.antTip;
      const tipLocal = M8.g.worldToLocal(tipSrc.getWorldPosition(new V3()));
      const t = new THREE.Object3D();
      t.position.copy(tipLocal);
      g.add(t);
      const tag = X.tag(g, `<b>主机 ${k + 2}</b>（一组模块）${box ? (fb?.g ? " · 飞奕标准箱 + W01P + 30W开关电源 × 1" : "") : " · W01P + 30W开关电源 × 1"}`, [0.4, 2.75, -0.6], `${TG} tag-rule`);
      return { g, x, z, s: 0, tag, up: !box || !!fb?.g, wv: waves(g, tipLocal.toArray(), { size: 0.3 }), ln: link(SIG, t, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.8, near: 0.03, far: 0.12 }) };
    });
  }
  const cloneVisual = ctx.cloneVisual;
  let live = false;
  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4) build(); // 等几帧：电控箱门、W01P 先摆到位再复制
    live = !!(want && S.slots && S.frames >= 4);
    G.visible = live;
    const m = n(), box = inBox();
    roofTag.userData.hidden = !want;
    if (want) {
      const h = `<b>主机 1</b>（8 台模块并成一组）${box ? (fyBox ? " · 飞奕标准箱 + W01P + 30W开关电源 × 1" : "") : " · W01P + 30W开关电源 × 1"}`;
      if (roofTag.element.innerHTML !== h) roofTag.element.innerHTML = h;
    }
    const extra = want && m > GROUP_MAX;
    more.userData.hidden = !extra;
    if (extra) {
      const h = `另有 <b>${m - GROUP_MAX}</b> 台主机（画面只画 ${GROUP_MAX} 组，清单照填的数）`;
      if (more.element.innerHTML !== h) more.element.innerHTML = h;
    }
    pair.userData.hidden = !(live && m >= 3);
    if (live && m >= 3) {
      const h = `<b>主机 2、3</b>（各一组模块）${box ? (fyBox ? " · 各一个飞奕标准箱 + W01P + 30W开关电源" : "") : " · 各 W01P + 30W开关电源 × 1"}`;
      if (pair.element.innerHTML !== h) pair.element.innerHTML = h;
      pair.position.y = M8.g.position.y + 2.75;
    }
    if (!S.slots) return;
    S.slots.forEach((sl, k) => {
      sl.tag.userData.hidden = m >= 3;
      const on = live && k + 2 <= m;
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, M8.g.position.y + (1 - sl.s) * 1.4, sl.z);
      sl.wv(dt, on && sl.up ? 1 : 0, X.camera);
      sl.ln(dt, on && sl.up && sl.s > 0.9 ? 1 : 0, X.camera);
    });
  }
  // 镜头：屋面那组 + 东边两组都框进来（加减时不用重新取景）
  const box = () => union(modsBox(), box3([3.2, ROOF, -4.4], [6.0, ROOF + 2.6, 1.0]));
  const cloud = cloudOut && ctx.CLOUD_OUT ? [ctx.CLOUD_OUT[0], ROOF + 2.2, -1.4] : [1.6, ROOF + 4.4, -1.4]; // cloudOut：楼东墙外、比屋面高 2.2 m，和东边那两组模块同一段 z
  return { tick, box, cloud, view: () => ({ box: union(box(), ptBox(cloud, 0.6)), dir: [0.35, 0.75, 1] }) };
}

// mountPumpRow：水泵台数、水系统数（第 4、5、6 条）。这一块写 pumpRow: true 才出。
//   水泵：屋面原来两台（1# 用、2# 备，都接原有水泵柜的变频器）；填 1 台时 2# 收起，填 3、4 台时在 2# 东边再复制两台，多的写「另有」。
//   FQ24 个数 = 水泵台数 ÷ 2 向上取整：写进 LIB.fqN，lib-ac.js 按它在水泵柜 / 飞奕箱导轨上多画几个 FQ24（75W开关电源一个柜一个，不随件数变）。
//   水系统：第 1 个就是屋面原来的供、回水总管（两支温度传感器）；填 2、3 个时在屋面东边各画一段供、回水管和两支温度传感器，多的写「另有」。
//   用法：const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1 })；每帧 pr.tick(dt, mode)；镜头框 pr.box()。
export const PUMP_DRAW = 4, SYS_DRAW = 3;
//   mergeSys（2026-11-18 晚加，默认 false = 原来的样子）：水系统填到 3 个以上时「水系统 2」「水系统 3」两块牌合成一块（挂在水系统 2 那段上方）——
//     两段管子前后只差 1 m，从 ⑤ 的视角看两块牌上下叠一大半（11-18 自测第 4、5 条填 8 个时叠 839～1354 px²）。照 01 标准改的条传 true
export function mountPumpRow(ctx, { modes, pumps, systems, mergeSys = false }) {
  const { X, world, LIB, PUMPS, ROOF, PZ, PXS, TG, box3, union, cabBox, LPC, NB } = ctx;
  const G = new THREE.Group();
  G.userData.lib = ctx.ALL_LIB;
  G.visible = false;
  world.add(G);
  const XS = [-0.36, 1.35]; // 3#、4# 的位置（2# 东边）
  let clones = null;
  const build = () => {
    if (clones) return;
    const src = PUMPS[0].g;
    src.updateMatrixWorld(true);
    clones = XS.map((x, k) => {
      const g = new THREE.Group();
      const cl = ctx.cloneVisual(src, new Map());
      cl.position.set(0, 0, 0);
      cl.quaternion.copy(src.quaternion);
      cl.visible = true;
      g.add(cl);
      g.position.set(x, ROOF, PZ);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 1.7), new THREE.MeshStandardMaterial({ color: "#c9c6bf", roughness: 0.95 }));
      base.position.set(0, 0.06, 0);
      g.add(base);
      X.tag(g, `冷冻水泵 ${k + 3}#（变频）`, [0, 1.3, 0.4], "tag tag-dim tag-lib");
      G.add(g);
      return { g, s: 0 };
    });
  };
  // 挂在泵那一排的西前方：原来在 4# 泵上方偏东，台数加多时（⑤ 主机组、水系统、客房同时多画）压在「2F 客房」「水系统 3」牌上（11-12 嵌在首页 800 / 1100 宽查到，挪到这里第 4、5、6 条两种装法都不叠）
  const morePumps = X.tag(world, "", [-3.0, ROOF + 0.9, PZ + 2.2], `${TG} tag-warn`);
  // 水系统 2、3：屋面东边（模块组那块空地的南边）
  const SYS = Array.from({ length: SYS_DRAW - 1 }, (_, j) => {
    const g = new THREE.Group(), z = 1.5 + j * 1.0, x0 = 4.9, x1 = 7.6;
    g.visible = false;
    G.add(g);
    for (const [dy, color] of [[0.95, "#2f7fe0"], [0.6, "#f29a2e"]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, x1 - x0, 16), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
      m.rotation.z = Math.PI / 2;
      m.position.set((x0 + x1) / 2, ROOF + dy, z);
      g.add(m);
      const s = X.product("温度传感器", 1.4);
      s.position.set(x0 + 0.9, ROOF + dy + 0.07, z);
      g.add(s);
    }
    for (const x of [x0 + 0.3, x1 - 0.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.05), new THREE.MeshStandardMaterial({ color: "#9aa3a9", roughness: 0.5 }));
      leg.position.set(x, ROOF + 0.475, z);
      g.add(leg);
    }
    g.userData.sysTag = X.tag(g, `<b>水系统 ${j + 2}</b> · 温度传感器 × 2（供、回各 1 支）`, [x0 + 1.4, ROOF + 1.55, z], `${TG} tag-rule`);
    return g;
  });
  // 挂在水系统那一列的南边、贴近屋面：原来在第 3 个水系统牌的正下方，从 ⑤ 的视角看两张牌叠一条边（11-12 嵌在首页查到，挪到这里第 4、5、6 条 800 / 1100 宽两种装法都不叠）
  const moreSys = X.tag(world, "", [6.2, ROOF + 0.4, 4.4], `${TG} tag-warn`);
  let live = false, hid2 = false;
  function tick(dt, mode) {
    const on = LIB.open && modes.includes(mode);
    live = on && !!LIB.plan?.stages?.[LIB.stage]?.pumpRow;
    if (live) build();
    G.visible = live;
    const n = Math.max(1, Math.round(pumps() || 1)), ns = Math.max(1, Math.round(systems() || 1));
    if (on) LIB.fqN = live ? Math.ceil(n / 2) : 1;
    // 2#：填 1 台时收起（只在自己藏过时还原）
    const hide2 = live && n < 2;
    if (hide2 || hid2) {
      PUMPS[1].g.visible = !hide2;
      if (PUMPS[1].tagObj) PUMPS[1].tagObj.userData.hidden = hide2;
      hid2 = hide2;
    }
    clones?.forEach((c, k) => {
      const want = live && k + 3 <= n;
      c.s += ((want ? 1 : 0) - c.s) * (1 - Math.exp(-dt / 0.18));
      c.g.visible = c.s > 0.02;
      c.g.position.y = ROOF + (1 - c.s) * 1.2;
    });
    const xp = live && n > PUMP_DRAW, xs = live && ns > SYS_DRAW;
    morePumps.userData.hidden = !xp;
    if (xp) { const h = `另有 <b>${n - PUMP_DRAW}</b> 台水泵（画面只画 ${PUMP_DRAW} 台，清单照填的数）`; if (morePumps.element.innerHTML !== h) morePumps.element.innerHTML = h; }
    moreSys.userData.hidden = !xs;
    if (xs) { const h = `另有 <b>${ns - SYS_DRAW}</b> 个水系统（画面只画 ${SYS_DRAW} 个，清单照填的数）`; if (moreSys.element.innerHTML !== h) moreSys.element.innerHTML = h; }
    SYS.forEach((g, j) => (g.visible = live && j + 2 <= ns));
    if (mergeSys && SYS.length >= 2) {
      const both = live && ns >= 3, t2 = SYS[0].userData.sysTag, t3 = SYS[1].userData.sysTag;
      const h = both ? "<b>水系统 2、3</b> · 各温度传感器 × 2（供、回各 1 支）" : "<b>水系统 2</b> · 温度传感器 × 2（供、回各 1 支）";
      if (t2 && t2.element.innerHTML !== h) t2.element.innerHTML = h;
      if (t3) t3.userData.hidden = both;
    }
  }
  const box = () => union(box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [XS[1] + 0.6, ROOF + 1.7, PZ + 1.3]), cabBox(LPC, 0.2), cabBox(NB, 0.2), box3([4.8, ROOF, 1.3], [7.7, ROOF + 1.8, 3.7]), box3(ctx.S_AT, ctx.S_AT));
  return { tick, box, live: () => live };
}
