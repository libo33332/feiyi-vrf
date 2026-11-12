// 方案库 ⑤ 配套数量用的「加减一排」（2026-11-12 01-1 窗口照 01 的 lib-row.js 写的）。
// mountGroups：主机台数。屋面那 8 台模块并成一组 = 主机 1；填 2、3 时在屋面东边空地上再画简化的模块组（每组 2 台模块，复制主控模块那台：
//   电控箱门开着、W01L 装好、箱顶天线连云），最多画 3 组，多的写「另有 x 组」。新加的从上面落下来，减掉的升上去收起。
//   用法：const g = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: () => false })；每帧 g.tick(dt, mode)；这一块写 row: true；镜头框 g.box()。
//   inBox()：W01L 不在模块电控箱里（第 5、6 条方式二装在新加的飞奕箱里）时传 () => true，复制的模块组不带 W01L、不连云，牌子只写「主机 n」。
import { THREE } from "./kit/exhibit-kit.js";
import { waves, link, BLUE } from "./signals.js";

export const GROUP_MAX = 3;

export function mountGroups(ctx, { modes, count, inBox = () => false }) {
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
  const roofTag = X.tag(world, "", [-4.6, ROOF + 3.1, -1.6], `${TG} tag-rule`); // 屋面那组的西半边上方（东边是第 2、3 组的牌子）
  const more = X.tag(world, "", [6.4, ROOF + 2.9, 1.4], `${TG} tag-warn`);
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
        // W01L 摆到装好的位置；W01L 在飞奕箱里的装法：复制的电控箱里不放 W01L、导轨、电源、线、天线
        const wl = map.get(W01.w01);
        if (wl) (wl.visible = !box), wl.scale.setScalar(1), (wl.position.y = W01.w01.userData.home ?? wl.position.y);
        for (const o of W01.parts) { const c = map.get(o); if (c) c.visible = !box; }
      });
      const tipLocal = M8.g.worldToLocal(W01.antTip.getWorldPosition(new V3()));
      const t = new THREE.Object3D();
      t.position.copy(tipLocal);
      g.add(t);
      X.tag(g, `<b>主机 ${k + 2}</b>（一组模块）${box ? "" : " · W01L × 1"}`, [0.4, 2.75, -0.6], `${TG} tag-rule`);
      return { g, x, z, s: 0, wv: waves(g, tipLocal.toArray(), { size: 0.3 }), ln: link(SIG, t, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.8, near: 0.03, far: 0.12 }) };
    });
  }
  const cloneVisual = ctx.cloneVisual;
  let live = false;
  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4) build(); // 等几帧：电控箱门、W01L 先摆到位再复制
    live = !!(want && S.slots && S.frames >= 4);
    G.visible = live;
    const m = n(), box = inBox();
    roofTag.userData.hidden = !want;
    if (want) {
      const h = `<b>主机 1</b>（8 台模块并成一组）${box ? "" : " · W01L × 1"}`;
      if (roofTag.element.innerHTML !== h) roofTag.element.innerHTML = h;
    }
    const extra = want && m > GROUP_MAX;
    more.userData.hidden = !extra;
    if (extra) {
      const h = `另有 <b>${m - GROUP_MAX}</b> 台主机（画面只画 ${GROUP_MAX} 组，清单照填的数）`;
      if (more.element.innerHTML !== h) more.element.innerHTML = h;
    }
    if (!S.slots) return;
    S.slots.forEach((sl, k) => {
      const on = live && k + 2 <= m;
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, M8.g.position.y + (1 - sl.s) * 1.4, sl.z);
      sl.wv(dt, on && !box ? 1 : 0, X.camera);
      sl.ln(dt, on && !box && sl.s > 0.9 ? 1 : 0, X.camera);
    });
  }
  // 镜头：屋面那组 + 东边两组都框进来（加减时不用重新取景）
  const box = () => union(modsBox(), box3([3.2, ROOF, -4.4], [6.0, ROOF + 2.6, 1.0]));
  const cloud = [1.6, ROOF + 4.4, -1.4];
  return { tick, box, cloud, view: () => ({ box: union(box(), ptBox(cloud, 0.6)), dir: [0.35, 0.75, 1] }) };
}
