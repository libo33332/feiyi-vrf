// ④ 总览「要装 N 处」编号牌互相让开（2026-11-18 晚 bbx-03b，第 6、8 条用；协调窗口复核 c8 总览两块牌叠在一起、窄框里 c6 屋面几块挤成一团）。
// 照 01 第 4 条「处数多、挤在一起就只挪开叠住的牌子」：不动牌子的三维位置，只在网页上挪（style.translate，CSS2D 每帧写的是 transform，translate 另算，和 fx-guide.js 的气泡同一个做法）。
// spreadTags(movable, fixed, { cover })：
//   movable：可以挪的牌子（CSS2D 标签），按先后顺序摆，前面的先占位；
//   fixed：不挪、只当障碍的牌子（例：做成气泡指着安装位的那几块，fx-guide 每帧自己摆）；
//   cover：画面上的面板选择器（安装进度卡、讲解条……），牌子也让开它们。
//   每块牌子从原位起，按「上、下、左、右」一圈圈往外试（每圈上下 16 px、左右 28 px，最多 7 圈），用第一个谁也不碰、不出画面的位置；都不行就留在原位。
//   每帧先清掉上一帧的挪动再量，镜头不动时结果不变，不会抖。不在总览时调 spreadTags([], [], {}, false) 把挪动清掉。
const RECT = (el) => el.getBoundingClientRect();
const hit = (a, b, m = 4) => a.left < b.right + m && a.right + m > b.left && a.top < b.bottom + m && a.bottom + m > b.top;
const shown = (t) => { const el = t?.element; if (!el || !el.isConnected || el.offsetParent === null) return false; const cs = getComputedStyle(el); return cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.3; };

export function spreadTags(movable, fixed = [], { cover = [".lib-instcard", "[data-panel]", ".lib-crumbbar", ".lib-tree", ".embed-back"] } = {}, on = true) {
  for (const t of movable) if (t?.element?.dataset.ovs) (t.element.style.translate = ""), delete t.element.dataset.ovs;
  if (!on) return;
  const W = innerWidth, H = innerHeight;
  const obst = [...fixed.filter(shown).map((t) => RECT(t.element)), ...cover.map((s) => document.querySelector(s)).filter((el) => el && getComputedStyle(el).display !== "none" && RECT(el).width).map(RECT)];
  for (const t of movable) {
    if (!shown(t)) continue;
    const r0 = RECT(t.element);
    const at = (dx, dy) => ({ left: r0.left + dx, right: r0.right + dx, top: r0.top + dy, bottom: r0.bottom + dy });
    const ok = (r) => r.left >= 4 && r.right <= W - 4 && r.top >= 4 && r.bottom <= H - 4 && !obst.some((o) => hit(r, o));
    let best = [0, 0];
    if (!ok(at(0, 0))) {
      search: for (let k = 1; k <= 7; k++) for (const [dx, dy] of [[0, -16 * k], [0, 16 * k], [-28 * k, 0], [28 * k, 0], [-28 * k, -16 * k], [28 * k, -16 * k]]) if (ok(at(dx, dy))) { best = [dx, dy]; break search; }
    }
    if (best[0] || best[1]) (t.element.style.translate = `${best[0]}px ${best[1]}px`), (t.element.dataset.ovs = "1");
    obst.push(at(...best));
  }
}
