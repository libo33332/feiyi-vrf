// 柜门兼容垫片（2026-11-18 晚 bbx-03b，第 3、6、7、8 条用）：plan-library.js 的 doorsTo（③ 分步演示每一步开关柜门）对 A.DOORS 每一项都调 X.toggle，
//   lib-ac.js 的 DOORS.ebox（主控模块电控箱的门，只有 set，没有柜子的 tag）进去就报错，写了 fx.steps 的条点「下一步」整段断掉。
//   这里给它补一个空壳 tag，再把 open 改成 setter 转调 set：X.toggle 写 record.open 时就真开 / 关电控箱门。通用件改好以后（apply() 那样 d.set ? d.set() : X.toggle()）这里不起作用，也不冲突。
export function doorShim(ctx) {
  for (const d of Object.values(ctx.DOORS ?? {})) {
    if (!d || d.tag || typeof d.set !== "function" || d.__shim) continue;
    const stub = { textContent: "" };
    let open = false;
    Object.defineProperty(d, "open", { get: () => open, set: (v) => { open = !!v; d.set(open); }, configurable: true });
    d.tag = { element: { querySelector: () => stub } };
    d.__shim = true;
  }
}
