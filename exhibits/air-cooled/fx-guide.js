// 03 风冷模块类小机房：2026-11-18 晚从 01 全品类空调群控的 fx-guide.js（main d7b4982）原样复制，不 import 01 的文件；下面说明里的 lib-a.js 在 03 是 lib-ac.js，aN-fx.js 是 plans/cN-fx.js。
// ③ 节能效益演示的「牌子 → 产品 → 效果」指引（2026-11-17 12:1x 用户：「原理展示的表现 不够明显，得引导到是什么产品达到的这样的效果」「需要你正确的引导一下」，
//   附图自己画了红箭头：从「W01P → 主控板」那块牌往下指到柜里的 W01P，再从 W01P 指到「1# 主机功率 143 kW ↓ 约 15%」）。
// 画在三维画布和标签层中间的一层 SVG（不挡点击）：
//   - arrow：一根细线 + 箭头。from / to 可以是牌子（CSS2D 标签，按牌子在屏幕上的框）、三维件（按它投到屏幕上的框）、
//     或者返回 Box3 / 世界坐标 [x, y, z] 的函数。线从 from 的框边出发、落到 to 的框边上（to 是产品时落在它的描边上）
//   - focus：这一步的主角产品。描一圈橙色圆角框、自己持续发亮（能自发光的材质调自发光，照点产品卡「闪两下」那种，但一直亮），
//     画面别的地方蒙一层淡色（主角周围留一块不蒙），一步只亮一个主角
// 用法：const guide = createGuide(ctx)；guide.arrow(() => 什么时候出, from, to)；guide.focus(() => 什么时候出, [主角, …])；每帧 guide.tick(dt)
//   第 1～4 条各自建一个（各管各的 when，别的条在放时自己那套都不出），共用同一层 SVG
// 找不到 / 看不见（被藏、在镜头后面、出了画面）的端点：这一根不画，不报错
// 2026-11-18 用户：「这个红色的箭头很突兀，有没有别的更好的方法，目的就是为了凸显它的位置，功能让用户看到就好」；
//   去掉箭头后又说「这两块还是容易看不出是指向哪里，怕人误会」——箭头不再画线（LINES = false），改成两样：
//   - 气泡牌：「牌子 → 产品」那一对，牌子挪到产品正上方，底边一个小尖角指着产品（.fxg-callout）。挪的是网页上的 translate（CSS2D 每帧写 transform，
//     translate 另算），不动牌子的三维位置，各条方案每帧摆牌子的代码不受影响；同一块牌子指几样（例：两台泵）就对着这几样合起来的正上方。
//     气泡顶着的那件产品自己的名字牌（din 的 userData.label）这时先收起，免得叠在一起。
//   - 高亮：取产品那一头（to 是产品就用 to，to 是牌子就用 from）当主角：自己发浅蓝光（图标类的 sprite 染浅蓝）+ 画面别处淡一层，不描框。
//   arrow 的 opts.glow false：只气泡、不发光（例：牌子贴在主机上，主机不是我们的产品）。各条 aN-fx.js 里的 .arrow(…) 不用改
const LINES = false;
const NS = "http://www.w3.org/2000/svg";
// 颜色：浅蓝（2026-11-18 用户截图：「产品凸显用蓝色，不用红色」，再看：「要浅蓝色，不需要框起来」）。产品自发光、图标染色都用这一个浅蓝，不描框
const BLUE = "#0151A4", GLOW = "#8fd0ff";
let layer = null; // 整页一层，几条方案共用

function makeLayer() {
  const host = document.querySelector(".labels")?.parentNode;
  if (!host) return null;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "fx-guide");
  svg.innerHTML = `<defs>
      <marker id="fxg-arr" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0.6 L10 5 L0 9.4 z" fill="${BLUE}"/></marker>
      <radialGradient id="fxg-hole"><stop offset="0.62" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
      <mask id="fxg-mask" maskUnits="userSpaceOnUse"><rect x="0" y="0" width="100%" height="100%" fill="#fff"/><g class="fxg-holes"></g></mask>
    </defs>
    <rect class="fxg-dim" x="0" y="0" width="100%" height="100%" mask="url(#fxg-mask)"/>
    <g class="fxg-boxes"></g><g class="fxg-lines"></g>`;
  host.insertBefore(svg, document.querySelector(".labels"));
  return { svg, holes: svg.querySelector(".fxg-holes"), boxes: svg.querySelector(".fxg-boxes"), lines: svg.querySelector(".fxg-lines"), owner: null };
}

// 能自发光的材质（three.js 里这几种才有 emissive；kit/exhibit-kit.js 的 startPulse 同一个判断）
const canGlow = (m) => (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial) && m.emissive?.isColor;

export function createGuide({ X, THREE }) {
  const arrows = [], focuses = [], blinks = [];
  const V = new THREE.Vector3(), B = new THREE.Box3();
  const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 端点 → 屏幕上的框 { x0, y0, x1, y1 }；看不见给 null
  function shown(o) {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }
  function projBox(box) {
    if (box.isEmpty()) return null;
    const W = innerWidth, H = innerHeight;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      V.set(x, y, z).project(X.camera);
      if (V.z > 1 || V.z < -1) return null; // 有一角在镜头后面
      const sx = ((V.x + 1) / 2) * W, sy = ((1 - V.y) / 2) * H;
      (x0 = Math.min(x0, sx)), (x1 = Math.max(x1, sx)), (y0 = Math.min(y0, sy)), (y1 = Math.max(y1, sy));
    }
    if (x1 < 0 || y1 < 0 || x0 > W || y0 > H) return null;
    return { x0, y0, x1, y1 };
  }
  function rectOf(spec) {
    const s = typeof spec === "function" ? spec() : spec;
    if (!s) return null;
    if (s.isCSS2DObject) {
      const el = s.element;
      if (!shown(s) || !el.isConnected || el.offsetParent === null) return null;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || +cs.opacity < 0.3 || el.classList.contains("lib-cut")) return null;
      const r = el.getBoundingClientRect();
      if (r.width < 2) return null;
      return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, tag: true };
    }
    if (s.isBox3) return projBox(s);
    if (Array.isArray(s)) return projBox(B.makeEmpty().expandByPoint(V.set(...s)).expandByScalar(0.02));
    if (s.isObject3D) return shown(s) ? projBox(B.setFromObject(s)) : null;
    return null;
  }
  const grow = (r, k) => ({ ...r, x0: r.x0 - k, y0: r.y0 - k, x1: r.x1 + k, y1: r.y1 + k });
  const ctr = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  // 从框中心朝 (tx, ty) 走，走到框边上的那一点
  function edge(r, tx, ty) {
    const [cx, cy] = ctr(r), dx = tx - cx, dy = ty - cy;
    const hw = (r.x1 - r.x0) / 2, hh = (r.y1 - r.y0) / 2;
    const k = Math.min(dx ? hw / Math.abs(dx) : 1e9, dy ? hh / Math.abs(dy) : 1e9, 1);
    return [cx + dx * k, cy + dy * k];
  }
  const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const PAD = 6; // 主角描边比它投到屏幕上的框大一圈

  // ---------- 主角发亮：把它的材质换成副本调自发光，不当主角了换回去（副本被别处换走了就不换回，免得冲掉别人的） ----------
  const lit = new Map(); // obj → [{ o, orig, copy, mats }]
  function glowOn(obj) {
    const swaps = [];
    obj.traverse((o) => {
      if (o.isSprite && o.material) { // 图标（云平台、小程序这类 sprite）没有自发光：换一份材质，按亮度染浅蓝
        const orig = o.material, copy = orig.clone();
        o.material = copy;
        swaps.push({ o, orig, copy, mats: [], tint: copy });
        return;
      }
      if (!o.isMesh || !o.material) return;
      const orig = o.material, mats = [];
      const copy = [].concat(orig).map((m) => {
        if (!canGlow(m)) return m;
        const c = m.clone();
        c.emissive.set(GLOW);
        c.emissiveIntensity = 0;
        // 白色 / 接近白色的件（例：飞奕箱里的空气开关）加浅蓝自发光还是白的，看不出在闪（11-18 用户：「新加飞弈箱的空开也是新加的」）：
        //   这类件改成底色往蓝里带、自发光减弱；有颜色的件照旧只加自发光（已经认可的浅蓝样子不变）
        if (m.color?.isColor && 0.2126 * m.color.r + 0.7152 * m.color.g + 0.0722 * m.color.b > 0.75) c.userData.fxgBase = m.color.clone();
        mats.push(c);
        return c;
      });
      if (!mats.length) return;
      o.material = Array.isArray(orig) ? copy : copy[0];
      swaps.push({ o, orig, copy: o.material, mats });
    });
    lit.set(obj, swaps);
  }
  function glowOff(obj) {
    for (const { o, orig, copy, mats, tint } of lit.get(obj) ?? []) if (o.material === copy) (o.material = orig), mats.forEach((m) => m.dispose()), tint?.dispose();
    lit.delete(obj);
  }

  // ---------- 气泡牌（见文件开头）：这一帧「牌子 → 产品」的牌子挪到产品正上方，尖角朝下指着它；不在气泡里的牌子放回原处 ----------
  const TINT = new THREE.Color(GLOW), DEEP = new THREE.Color("#4aa3e8"); // DEEP：白色件闪的时候底色带到这个蓝
  const bubbles = new Map(); // 牌子的 CSS2DObject → { el, label（收起的产品名字牌）, was（它原来的 hidden） }
  function callouts(as) {
    const W = innerWidth, H = innerHeight, want = new Map();
    for (const a of LINES ? [] : as) {
      const tag = (() => { try { return typeof a.from === "function" ? a.from() : a.from; } catch { return null; } })();
      if (!tag?.isCSS2DObject) continue;
      const to = (() => { try { return typeof a.to === "function" ? a.to() : a.to; } catch { return null; } })();
      if (!to || to.isCSS2DObject) continue; // 牌子 → 牌子（全局里两头的位置牌）不做气泡
      const r = rectOf(to);
      if (!r) continue;
      const w = want.get(tag) ?? { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, labels: [] };
      (w.x0 = Math.min(w.x0, r.x0)), (w.y0 = Math.min(w.y0, r.y0)), (w.x1 = Math.max(w.x1, r.x1)), (w.y1 = Math.max(w.y1, r.y1));
      if (to.isObject3D && to.userData?.label?.isCSS2DObject) w.labels.push(to.userData.label);
      want.set(tag, w);
    }
    for (const [tag, b] of bubbles) if (!want.has(tag)) {
      b.el.style.translate = "";
      b.el.classList.remove("fxg-callout");
      for (const [lb, was] of b.labels) if (lb.userData.hidden === true) lb.userData.hidden = was;
      bubbles.delete(tag);
    }
    for (const [tag, w] of want) {
      const el = tag.element;
      if (!el.isConnected || el.offsetParent === null) continue;
      let b = bubbles.get(tag);
      if (!b) bubbles.set(tag, (b = { el, labels: [] }));
      for (const lb of w.labels) { if (!b.labels.some(([x]) => x === lb)) b.labels.push([lb, lb.userData.hidden]); lb.userData.hidden = true; }
      tag.getWorldPosition(V).project(X.camera);
      const sx = ((V.x + 1) / 2) * W, sy = ((1 - V.y) / 2) * H; // CSS2D 把牌子中心摆在这里
      const h = el.offsetHeight, TAIL = 9;
      const cx = Math.min(W - el.offsetWidth / 2 - 8, Math.max(el.offsetWidth / 2 + 8, (w.x0 + w.x1) / 2)); // 左右别出框：尖角还是对着产品（见 --tail）
      const cy = Math.max(h / 2 + 8, w.y0 - 2 - TAIL - h / 2);
      el.style.translate = `${(cx - sx).toFixed(1)}px ${(cy - sy).toFixed(1)}px`;
      el.style.setProperty("--tail", `${((w.x0 + w.x1) / 2 - cx).toFixed(1)}px`);
      el.classList.add("fxg-callout");
    }
  }

  const api = {
    // when：() => 这一刻出不出；from / to 见开头；opts.dash 虚线（正在变、还没变完；可以给函数每帧判断）
    arrow(when, from, to, opts = {}) { arrows.push({ when, from, to, ...opts }); return api; },
    // targets：主角（三维件 / 返回 Box3 的函数 / 坐标）；opts.glow false 只描边不发亮（例如不是我们的产品：水泵、变频器）；
    //   opts.hole 主角周围留多大一块不蒙（像素，默认 90）：主角旁边的东西也要变淡时给小一点（例如柜门上的旋钮，旁边的按钮要淡）
    //   opts.box false 不描橙框（主角自己有高亮时，只要周围变淡）
    //   opts.dim false（arrow、focus 都认）：这一刻整个画面不蒙淡色。11-18 用户截图第 1 条 ③ 第 5 步：「为什么页面整体漂白？」——那一步讲的是主机少出力，
    //     不蒙的只有 W01P 和主机顶上效果牌那一点，主机自己和背景全蒙了一层白；效果那一步给 dim: false
    focus(when, targets, opts = {}) { focuses.push({ when, targets: [].concat(targets), glow: opts.glow !== false, hole: opts.hole ?? 90, box: opts.box !== false, dim: opts.dim }); return api; },
    // blink：一组产品一起忽闪（蓝色自发光一亮一暗，不描框、不蒙别处、不画线）。list 返回三维件数组，每帧现取（模型陆续加载、装法切换会变）。
    //   ② 推荐产品用（2026-11-18 用户：「推荐产品 这环节 给用到的产品做个高亮的忽闪效果，目的是为了突出它的位置和存在」，lib-a.js）
    //   opts.from：() => 从哪一刻（performance.now 毫秒）开始闪；给了就从暗开始、每 0.6 秒一下（例：④ 挂飞奕箱，箱子落位那一刻起闪两下，when 管闪多久），不给就一直按全局时钟闪
    //   opts.cycle：配 from 用，每隔多少毫秒再闪两下（闪两下 1.2 秒 + 停一会，例：④ 总览那一步的原有柜子）
    blink(when, list, opts = {}) { blinks.push({ when, list, from: opts.from, cycle: opts.cycle }); return api; },
    tick(dt) {
      layer ??= makeLayer();
      if (!layer) return;
      const fs = focuses.filter((f) => safe(f.when)), as = arrows.filter((a) => safe(a.when));
      // 箭头不画线时：取产品那一头当主角（见文件开头 LINES）
      const one = (spec) => { try { const v = typeof spec === "function" ? spec() : spec; return v && !v.isCSS2DObject ? v : null; } catch { return null; } };
      if (!LINES) for (const a of as) { const t = one(a.to) ?? one(a.from); if (t) fs.push({ targets: [t], glow: a.glow !== false && !!t.isObject3D, hole: 90, box: false }); }
      // 发亮：这一刻是主角、能发光的三维件
      const want = new Set(fs.filter((f) => f.glow).flatMap((f) => f.targets.map((t) => (typeof t === "function" ? null : t))).filter((t) => t?.isObject3D));
      const now = performance.now();
      const blinkK = new Map(); // 忽闪的件 → 这一刻亮度
      for (const b of blinks) {
        if (!safe(b.when)) continue;
        let list = [];
        try { list = [].concat(b.list() ?? []); } catch (err) { console.warn("产品忽闪：没取到产品，这一帧不闪", err); }
        let t0 = null;
        try { t0 = b.from ? b.from() : null; } catch { t0 = null; }
        const dt0 = t0 == null ? 0 : b.cycle ? Math.max(0, now - t0) % b.cycle : Math.max(0, now - t0);
        const kb = reduced() ? 0.5 : t0 != null ? (dt0 < 1200 ? 0.9 * Math.sin((Math.PI * dt0) / 600) ** 2 : 0) : 0.06 + 0.84 * (0.5 + 0.5 * Math.sin(now / 190)) ** 2; // 忽闪：约 0.6 秒一下，暗的时候几乎是原色
        for (const o of list) if (o?.isObject3D && shown(o)) blinkK.set(o, Math.max(blinkK.get(o) ?? 0, kb));
      }
      for (const o of blinkK.keys()) want.add(o);
      for (const o of [...lit.keys()]) if (!want.has(o)) glowOff(o);
      for (const o of want) if (!lit.has(o)) glowOn(o);
      const k = reduced() ? 0.45 : 0.32 + 0.18 * (0.5 + 0.5 * Math.sin(now / 420));
      for (const [o, swaps] of lit) {
        const v = blinkK.get(o) ?? k;
        for (const s of swaps) {
          for (const m of s.mats) {
            if (m.userData.fxgBase) (m.emissiveIntensity = v * 0.35), m.color.copy(m.userData.fxgBase).lerp(DEEP, Math.min(1, v * 0.95));
            else m.emissiveIntensity = v;
          }
          if (s.tint) s.tint.color.setRGB(1, 1, 1).lerp(TINT, Math.min(1, v * 1.4));
        }
      }
      callouts(as);
      // 这一条在放时才归它画：别的条的 guide 这一帧没东西，不去清别人的
      if (!fs.length && !as.length) {
        if (layer.owner === api) (layer.owner = null), layer.svg.classList.remove("on");
        return;
      }
      layer.owner = api;
      layer.svg.classList.add("on");
      // 主角：描边、蒙层上挖洞
      const rects = [];
      for (const f of fs) for (const t of f.targets) { const r = rectOf(t); if (r) rects.push({ ...grow(r, PAD), hole: f.hole, box: f.box }); }
      sync(layer.boxes, [], "rect", (el, r) => { // 不描框（11-18 用户：「不需要框起来」）；只靠产品发光 + 别处变淡
        set(el, { x: r.x0, y: r.y0, width: r.x1 - r.x0, height: r.y1 - r.y0, rx: 6 });
      });
      sync(layer.holes, rects, "ellipse", (el, r) => {
        const [cx, cy] = ctr(r);
        set(el, { cx, cy, rx: (r.x1 - r.x0) / 2 + r.hole, ry: (r.y1 - r.y0) / 2 + r.hole, fill: "url(#fxg-hole)" });
      });
      // 不再蒙淡色（11-18 用户看第 3 条 ③：「原理演示的第一步和第二步画面发白，这是刻意的吗」「变频器怎么也发白」）：主角只靠自己发浅蓝光 + 气泡牌，
      //   画面别处照原样。opts.dim 留着不用（第 1、2、4 条已写的 dim: false 不用删）；要恢复把下面的 false 改回 rects.length > 0
      layer.svg.classList.toggle("dim", false);
      // 箭头：from 框边 → to 框边（to 是主角时落在描边上）
      const segs = [];
      for (const a of LINES ? as : []) {
        let ra = rectOf(a.from), rb = rectOf(a.to);
        if (!ra || !rb) continue;
        if (!rb.tag) rb = grow(rb, PAD + 2);
        if (!ra.tag) ra = grow(ra, PAD);
        const [bx, by] = ctr(rb), [ax, ay] = ctr(ra);
        let p, q;
        if (overlap(ra, rb)) {
          // 牌子压着产品的一部分：从牌子边指到产品中间；产品中间也被牌子盖住就不画
          if (bx > ra.x0 && bx < ra.x1 && by > ra.y0 && by < ra.y1) continue;
          (p = edge(ra, bx, by)), (q = [bx, by]);
        } else (p = edge(ra, bx, by)), (q = edge(rb, ax, ay));
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 8) continue;
        segs.push({ p, q, dash: typeof a.dash === "function" ? safe(a.dash) : !!a.dash });
      }
      sync(layer.lines, segs, "g", (el, s) => {
        if (!el.firstChild) el.innerHTML = `<path class="fxg-halo"/><path class="fxg-line" marker-end="url(#fxg-arr)"/>`;
        const d = `M${s.p[0].toFixed(1)} ${s.p[1].toFixed(1)} L${s.q[0].toFixed(1)} ${s.q[1].toFixed(1)}`;
        for (const c of el.children) c.setAttribute("d", d);
        el.classList.toggle("dash", !!s.dash);
      });
    },
  };
  function safe(fn) {
    try { return !!fn(); } catch (err) { console.warn("③ 指引：判断出不出时出错，这一根先不画", err); return false; }
  }
  return api;
}

function set(el, attrs) {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, typeof v === "number" ? v.toFixed(1) : v);
}
// 让 parent 里正好有 list.length 个 tag 元素，逐个 draw
function sync(parent, list, tag, draw) {
  while (parent.children.length > list.length) parent.lastChild.remove();
  while (parent.children.length < list.length) parent.appendChild(document.createElementNS(NS, tag));
  list.forEach((x, i) => draw(parent.children[i], x));
}
