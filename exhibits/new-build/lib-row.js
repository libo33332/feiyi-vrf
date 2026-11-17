// ⑥ 配套数量用的「一排主机」（2026-11-09 从 lib-a.js 拆出来，第 1 条在用；第 2、4 条要按主机台数加减时也可以直接用）。
// 用户：「数量可操作没有意义，因为加减时主机没跟着加减」→ 进 ⑥ 后原来两台主机藏起来，换成一排复制的（主机 + 控制柜 + 配电柜 + 柜里装好的 W01P、485 线、天线），
// 按 LIB.rowN 台排开：1 台在 1# 的位置，2 台正好在原来两台的位置，3 台以上在机房里均匀排开（x -5.2～-16.4），最多 8 台；新加的从上面落下来，减掉的缩回去。
// 每台头上一块「n# 主机 · W01P × 1」，天线连到云平台。
// 用法：const row = mountRow(ctx, { modes: [4] })；每帧 row.tick(dt, mode)；镜头 VIEW.row = row.view；方案这一块写 row: true、cloudAt: row.cloud。
// inCab：W01P 在不在主机控制柜里（默认在）。第 1、2、4 条方式二「新加飞奕箱」W01P 装在主机旁边的飞奕箱里（plans/a1-box.js），传 () => false：复制的柜子里不放 W01P、导轨、天线，牌子只写「n# 主机」，不连云。
import { THREE } from "./kit/exhibit-kit.js";
import { block, M as MAT } from "./kit/equipment.js";
import { waves, link, BLUE } from "./signals.js";
import { cloneVisual } from "./lib-icons.js";

export const ROW_MAX = 8;

// span（可选，2026-11-11 第 5 条加）：3 台以上时这一排从东到西排在哪一段 [东头 x, 西头 x]，每帧读。不传就是原来的 -5.2～-16.4（第 1～4 条照旧）；
//   第 5 条方式二「新加飞奕箱」后墙东段挂着机房群控柜（x -6.27～-5.43），传 [-7.3, -16.75] 让开它和打开的柜门。
export function mountRow(ctx, { modes, inCab = () => true, span = () => [-5.2, -16.4] }) {
  const { X, world, LIB, CHLS, CHL_CABS, CHL_Z, SIG, CLOUDV, ptBox, union } = ctx;
  const V3 = THREE.Vector3;
  const CHL_X = CHLS.map((c) => c.gx);
  const cloud = [-10.8, 3.6, CHL_Z + 1.0];
  const rowX = (n) => {
    if (n === 1) return [CHL_X[0]];
    if (n === 2) return [...CHL_X];
    const [x0, x1] = span();
    return Array.from({ length: n }, (_, k) => x0 + ((x1 - x0) * k) / (n - 1));
  };
  const count = () => Math.max(1, Math.min(ROW_MAX, LIB.rowN ?? 2));
  const ROW = { slots: null, frames: 0, sig: 0, cab: true };
  const ROWG = new THREE.Group();
  ROWG.userData.campusSkip = true; // 不归到哪栋楼里（园区按坐标归楼，空组会被归到 B 楼）
  ROWG.visible = false;
  world.add(ROWG);
  const meshCount = (o) => {
    let n = 0;
    o.traverse((x) => x.isMesh && n++);
    return n;
  };
  function build() {
    const C = CHL_CABS[0], ch = CHLS[0];
    const parts = [ch.g, C.cc.g, C.pc.g];
    const sig = `${parts.reduce((n, o) => n + meshCount(o), 0)}${ROW.cab ? "" : "-noW01P"}`;
    if (ROW.slots && ROW.sig === sig) return; // 模型都加载完了、复制过了
    // 丢掉旧的一排之前先把每台的上云飞线、电波收掉：飞线不在 sl.g 里（在 SIG 组里），旧的一排丢掉以后没人再更新它，线和光点就一直停在半空。
    //   2026-11-16 01-1 查到：在「配套数量」里直接从方式一切到方式二（inCab 变了、这里重建），之后镜头凑近主机时，停着的光点就是一个浅蓝色大圆片（第 1、2、4 条都会）。
    //   dt 给 10 秒：亮度一下落到 0，线和光点就都藏了
    if (ROW.slots) for (const sl of ROW.slots) (sl.ln(10, 0, X.camera), sl.wv(10, 0, X.camera), ROWG.remove(sl.g));
    ROW.sig = sig;
    const O = new V3(ch.gx, 0, CHL_Z), wp = new V3(), wq = new THREE.Quaternion();
    const tip = C.ctl.antennaTip.getWorldPosition(new V3()).sub(O);
    const top = C.cc.g.getWorldPosition(new V3()).sub(O);
    ROW.slots = Array.from({ length: ROW_MAX }, (_, k) => {
      const g = new THREE.Group();
      ROWG.add(g);
      for (const src of parts) {
        src.updateMatrixWorld(true);
        const map = new Map(), cl = cloneVisual(src, map);
        cl.position.copy(src.getWorldPosition(wp).sub(O));
        cl.quaternion.copy(src.getWorldQuaternion(wq));
        cl.visible = true;
        g.add(cl);
        if (src !== C.cc.g) continue;
        // 控制柜：门开着、W01P 和导轨 / 天线 / 485 线都摆到位
        const pv = map.get(C.cc.pivot);
        if (pv) pv.rotation.y = -1.95;
        for (const pg of [...(X.pieces["W01P"] ?? []), ...(X.pieces["30W开关电源"] ?? [])]) { // 30W开关电源：W01P 左边的导轨电源（11-12 用户定每台主机一个）
          const m = map.get(pg);
          if (m) (m.visible = ROW.cab), m.scale.setScalar(1), (m.position.y = pg.userData.home ?? pg.position.y);
        }
        for (const o of ctx.W01?.[0]?.p30 ?? []) { // 30W 电源那一段导轨、24V 线（lib-a.js）
          const m = map.get(o);
          if (m) m.visible = ROW.cab;
        }
        for (const it of C.ctl.kit.items) {
          const m = map.get(it.kind === "part" ? it.g : it.mesh);
          if (m) (m.visible = ROW.cab), it.kind === "part" && m.position.set(0, 0, 0);
        }
      }
      block(g, [-0.75, 0, -1.7], [0.75, 0.15, 1.45], MAT.conc); // 机座（比原来窄一点，8 台挨着排也不打架）
      const t = new THREE.Object3D();
      t.position.copy(tip);
      g.add(t);
      const tag = X.tag(g, "", [top.x, top.y + C.cc.h + 0.55 + (k % 2) * 1.1, top.z], "tag tag-main tag-lib tag-rule"); // 高度、文字每帧按台数摆（tick）
      const x0 = rowX(2)[k] ?? CHL_X[1];
      return { g, k, tag, y0: top.y + C.cc.h + 0.55, x: x0, s: k < 2 ? 1 : 0, wv: waves(g, tip.toArray(), { size: 0.3 }), ln: link(SIG, t, CLOUDV, { color: BLUE, lift: 0.7, dots: 3, speed: 0.45, opacity: 0.8, near: 0.03, far: 0.12 }) };
    });
  }
  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    const cab = !!inCab();
    if (want && cab !== ROW.cab) (ROW.cab = cab), (ROW.frames = Math.min(ROW.frames, 1)); // 换了装法：等柜里的件摆好再重新复制
    ROW.frames = want ? ROW.frames + 1 : 0;
    if (want && ROW.frames === 4) build(); // 等几帧：柜门、W01P 先摆到位再复制
    const live = !!(want && ROW.slots && ROW.frames >= 4);
    // 只在自己藏过原来的主机时才还原（几条方案各有一个 mountRow，不能互相把对方藏起来的主机又显示出来）
    if (live || ROW.hid) {
      for (let i = 0; i < CHLS.length; i++) for (const o of [CHLS[i].g, CHLS[i].plinth, CHL_CABS[i].cc.g, CHL_CABS[i].pc.g]) if (o && o.visible === live) o.visible = !live;
      ROW.hid = live;
    }
    ROWG.visible = live;
    if (!ROW.slots) return;
    const n = count(), xs = rowX(n);
    // 牌子：4 台以内相邻两台一高一低（原来的样子）；5 台以上间距小，隔一台的也会叠（11-12 首页嵌着框窄查到），分三种高度、文字缩成「n# · W01P × 1」
    const lv = n >= 5 ? 3 : 2, dy = n >= 5 ? 0.8 : 1.1;
    ROW.slots.forEach((sl, k) => {
      sl.tag.position.y = sl.y0 + (k % lv) * dy;
      // 2 台时（默认）：1# 牌往右排、2# 往左排（1# 在东边、画面右边）。远景里一高一低差得不多，两块牌左右叠在一起（11-17 01-1 互查第 2 条 ⑤）；3 台以上照旧居中
      { const cx = n === 2 ? (k === 0 ? 0 : k === 1 ? 1 : 0.5) : 0.5; if (sl.tag.center.x !== cx) sl.tag.center.x = cx; }
      const txt0 = `<b>${k + 1}#${n >= 5 ? "" : " 主机"}</b>${ROW.cab ? " · W01P × 1" : n >= 5 ? " 主机" : ""}`;
      const txt = n < 5 && [4, 5, 6, 7].includes(mode) ? `<span class="lib-loc" style="opacity:.72">B1 机房${ROW.cab ? " · 主机控制柜下部" : ""}</span><br>${txt0}` : txt0; // 小投资第 1～4 条先写在哪（11-17 用户：标签描述增加位置指引；plans/loc-tag.js 的格式）
      if (sl.tag.element.innerHTML !== txt) sl.tag.element.innerHTML = txt;
      const on = live && k < n;
      if (on && sl.s < 0.02) sl.x = xs[k]; // 新加的一台：直接在自己的位置落下来
      if (on) sl.x += (xs[k] - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, (1 - sl.s) * 1.4, CHL_Z);
      sl.wv(dt, on && ROW.cab ? 1 : 0, X.camera);
      sl.ln(dt, on && ROW.cab && sl.s > 0.9 ? 1 : 0, X.camera);
    });
  }
  // 镜头：按现在的台数取景（台数一变，plan-library.js 重新取景）
  const view = () => {
    const xs = rowX(count());
    return { box: union(new THREE.Box3(new V3(Math.min(...xs) - 1.3, 0, CHL_Z - 1.75), new V3(Math.max(...xs) + 1.3, 2.4, CHL_Z + 1.5)), ptBox(cloud, 0.5)), dir: [0.3, 0.55, 1] };
  };
  return { tick, view, cloud };
}
