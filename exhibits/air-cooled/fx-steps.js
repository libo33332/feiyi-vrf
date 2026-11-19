// 03 风冷模块类小机房：2026-11-18 晚从 01 全品类空调群控的 fx-steps.js（main d7b4982）原样复制，不 import 01 的文件；下面说明里的 lib-a.js 在 03 是 lib-ac.js，
//   plans/a1-fx.js 这类例子在 03 是 plans/cN-fx.js。
// ③ 节能效益「分步讲解」的通用部分（2026-11-16：用户看了第 1 条的旧演示——3.4 秒、镜头不动，最后两块牌子变一下——问「所谓演示 只有加了两个描述的标签吗？」，
//   同意改成一步一步讲：先讲问题 → 数据从哪到哪 → 设备怎么动 → 少用了多少电 → 落到结果；第 2 条起照这个做）。
// 分工：plan-library.js 按方案的 fx.steps 管界面——每步换讲解条的字、飞镜头、开关柜门、左上角的供需对比条、最后让结果小牌亮一下、放完 / 跳过回到全显示；
//   方案文件（例 plans/a1-fx.js）管三维——飞线、光点、牌子、读数滚动，按下面的 stepStart / span 排时间。
//   只对 plan-fx-table.js 写了 manual: true 的条（进 ③ 全显示、点「▶ 演示原理」才放）用过；没写 steps 的条照旧（一段 dur 秒的动画）。
//
// 挂到某一条上：
//   plan.fx = fxSteps({ steps: [...], bars: {...}, kw: [...], screen: {...}, text: "..." })   // fxSteps 把各步秒数加起来填 dur（lib-a.js 按 dur 算 fxDone）
//   两种装法：ways[i].fx 里只写要换的（例 { steps: 方式二的步骤表 }），plan-library.js 的 useWay 会和 plan.fx 合并；两种装法各步秒数要一样（dur 用 plan.fx 的）
//   三维件要跟着步骤动：方案文件自己的 tick 里按 LIB.fxT 排（例子见 plans/a1-fx.js）。读数屏（主机门上的屏）演示中自己 redrawScreen 的，停下那一帧把
//     W01[i].screenState 设成 null，让 lib-a.js 下一帧按自己的规则重画（不然放到一半离开 ③，屏幕停在中途的读数）
//   steps 每一步：
//     t       这一步几秒（镜头飞过去 0.6 秒，这一步的动作排在飞到以后；stepLen 算）
//     act     这一步的动作在第几秒做完（2026-11-16 16:37 用户：演示改成自己点「下一步」翻——放到 act 就停住等着，不再停 PACE.hold、等读字；不写 = 停在这一步末尾）
//     say     讲解条上的字（短句、大白话、说清从哪到哪），前面自动标「第 n / 共几 步」；放完换回这一块原来的讲解（stages[5].say）
//     cam     镜头名（VIEW / CAM 里的）；不写 = 这一块的镜头 stages[5].cam（最后一步不写，放完正好停在全显示的位置）。
//             这一步自己的镜头取景时让开左边一列（方案小卡 + 对比条），比全显示的镜头能放大一半；VIEW 里 box 框住这一步要看的东西就行
//     cams    这一步里要换镜头时用，代替 cam：[[0, "镜头 1"], [1.6, "镜头 2"]]（这一步第几秒飞到哪个镜头；减少动态效果时直接到位）
//     doors   开着门的柜子（A.DOORS 里的门名）；不写 = stages[5].doors
//     bars    左上角的供需对比条（11-17 用户：演示时不出，plan-library.js 不再显示；字段留着不报错）："over" / "shrink" / "fit"
//     barsAt  bars: "shrink" 时红色那截从这一步第几秒缩到第几秒，[a, b]；不写 = 这一步的 30%～85%
//     flash   （11-17 起不用：演示时下面的结果小牌、换算横条收起，亮一下看不到）
//   bars（对比条的字，整条写一次）：{ supply: "主机供的冷", need: "房间要的冷", over: "多供的冷 = 白耗的电", fit: "供冷刚好够用", note: "示意" }
//     对比条只是示意，不写具体数（用户定）。
//   方案的 tick 里排三维动作：const s0 = stepStart(fx, 2) 第 3 步从第几秒开始；span(LIB.fxT, a, b) 在 a～b 秒之间从 0 平滑到 1（之前 0、之后 1）。
//     减少动态效果（prefers-reduced-motion）时 span 不滚动，到 a 秒直接变 1；镜头也直接到位（plan-library.js）。讲解和最后的样子照样走到。
//   读数牌跟着滚（lib-a.js 读 fx.kw[fxDone ? 1 : 0]）：kw: live(() => 现在该显示的字, "放完的字")，第 0 项每次读的时候现算。
//     注意：①②④⑤ 也读第 0 项，那时 LIB.fx 是 false、LIB.fxT 停在离开 ③ 时的值——函数里先 if (!LIB.fx) return 改造前的字，不然回到 ① 读数是中途 / 放完的
// 全显示（进 ③、放完、跳过、切装法、离开再回来）时 LIB.fxT ≥ dur：方案的三维要摆成「放完」的样子，和演示最后一刻一样。

// 节奏（2026-11-17 下午用户：「原理演示过程中如果是有变化的场景那么节奏加快，不然用户不知道就自动点击下一步了」）：现在是点着翻（放到 act 停住等点下一步），
//   变化出来太慢，用户没等到就点了下一步。改成：镜头飞 ≤ 0.7 秒、一到位就开始变化，单个变化（光点、数字滚动、出水设定、负荷 / 功率、大牌弹出）≤ 1.5 秒，
//   进这一步后 3 秒内做完（一步里换两段镜头的 5 秒内）。没有变化的步骤不用动。
//   （11-16 15:2x 定的「飞 1 秒 / 停 3 秒 / 每秒读 4.5 字」是自动往下走那时候的，按上面的新说法改掉）
//   fly  每步（和一步里换镜头 cams）先让镜头飞到位：镜头飞 fly − 0.1 秒，动作从这一步第 fly 秒起排（plan-library.js 的飞行时长也读它）
//   hold、cps 只用来把每步的 t 算得比 act 长一截（stepLen）：点着翻时放到 act 就停住，act 以后那段不会放，讲解靠人自己读
export const PACE = { fly: 0.7, hold: 3, cps: 4.5 };
// 一步多长：动作在这一步第 actEnd 秒做完 → 再停 hold 秒；讲解没读完就停到读完。保留一位小数
export const readSec = (say) => String(say).replace(/\s/g, "").length / PACE.cps;
export const stepLen = (say, actEnd) => +Math.max(actEnd + PACE.hold, readSec(say)).toFixed(1);

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// 步骤表 → fx：填 dur（各步秒数加起来）
export function fxSteps({ steps, ...rest }) {
  return { ...rest, steps, dur: +steps.reduce((a, s) => a + s.t, 0).toFixed(3) };
}

// 第 i 步从第几秒开始（i = 步数时就是 dur）
export function stepStart(fx, i) {
  let t = 0;
  for (let k = 0; k < i && k < fx.steps.length; k++) t += fx.steps[k].t;
  return t;
}

// 现在第几步：{ i 第几步（0 起；全显示 / 放完时 = n）, n 步数, t 这一步第几秒, T 这一步几秒, u 这一步走了多少（0～1） }；没有步骤表给 null
export function stepAt(fx, time) {
  const steps = fx?.steps;
  if (!steps?.length) return null;
  let t0 = 0;
  for (let i = 0; i < steps.length; i++) {
    const T = steps[i].t;
    if (time < t0 + T) return { i, n: steps.length, t: Math.max(0, time - t0), T, u: Math.max(0, (time - t0) / T) };
    t0 += T;
  }
  return { i: steps.length, n: steps.length, t: 0, T: 0, u: 1 };
}

// a～b 秒之间 0 → 1（两头缓）；减少动态效果时到 a 秒直接 1
export function span(time, a, b) {
  if (time <= a) return 0;
  if (time >= b || reducedMotion()) return 1;
  const u = (time - a) / (b - a);
  return u * u * (3 - 2 * u);
}

// 读数牌第 0 项现算：live(() => "160 kW", "151 kW ↓ 约 10%") → [现算, 放完]
export function live(now, done) {
  const arr = [null, done];
  Object.defineProperty(arr, 0, { get: now, enumerable: true });
  return arr;
}

// 对比条这一步红色那截剩多少（1 全在、0 没了）
export function barsLeft(step, s) {
  if (step?.bars === "fit") return 0;
  if (step?.bars === "shrink") { const [a, b] = step.barsAt ?? [s.T * 0.3, s.T * 0.85]; return 1 - span(s.t, a, b); }
  return 1;
}
