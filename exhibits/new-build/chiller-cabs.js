// A 楼 B1 两台主机自己的控制柜、配电柜（2026-11-09 用户：「模型有点太粗糙了，参考一样把主机的配电柜、控制柜画出来」，照 08 能效检测）。
// 冷机模型顶上两个柜子原是整块实体，chiller() 的 openPanels 挖掉了，这里按原位置、原大小重做能开门的柜子；柜门朝东（+x），合页在左。
// 控制柜：门上主机控制面板的屏（负荷、出水温度），柜里原厂主控板（485 通讯口）、电流模块板、开关电源、I/O 板、端子排；
//   加装件（导轨、485 通讯线、4G 天线和天线线）平时不显示，方案库里按安装步骤一样样装上（lib-a.js）。
// 配电柜：主断路器、铜排、保险、出线；08 的 E90A / E90B 加装件这里不用，一直不显示。
import { mat } from "./kit/exhibit-kit.js";
import { controlPanel, powerPanel, controlDoor, powerDoor, screenDraw } from "./chiller-panels.js";

// 屏幕画面：on 运行 / 备用；out 出水温度，hi 出水温度这一行高亮（方案库改了温度时）
export const SCREEN = (n, on, { out = "7.0 ℃", load = "60 %", hi = false } = {}) =>
  on
    ? [`冷机 ${n}# · 运行`, ["负荷", load], ["冷冻出水", out, hi ? "#7ff0b0" : undefined], ["冷却进水", "32.0 ℃"]]
    : [`冷机 ${n}# · 备用`, ["状态", "待机", "#ffd36b"], ["冷冻出水", "—"], ["冷却进水", "—"]];

export function buildChillerCabs(X, { CHLS, ROT, CHL_Z, CHL_ON }) {
  const SHELL = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
  return CHLS.map((c, i) => {
    // 柜子范围（主机组的局部坐标）→ 世界坐标的柜子中心底面、宽高深；门板 2 厘米，柜体前面退进去
    const place = (b) => {
      const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, zf = z1 - 0.02;
      return { at: ROT([(x0 + x1) / 2, y0, (z0 + zf) / 2], [c.gx, CHL_Z]), w: x1 - x0, h: y1 - y0, d: zf - z0 };
    };
    const on = CHL_ON(i);
    let ctl, pw;
    const cc = X.cabinet({ ...place(c.panels.control), rotY: Math.PI / 2, name: `${c.n}# 主机 · 控制柜`, plate: null, shell: SHELL, doorMat: DOOR, fly: true, near: true, tagY: 0.1, view: 1.2,
      interior: (g, o) => (ctl = controlPanel(g, o)), decorate: (pivot, o) => controlDoor(pivot, o, screenDraw(SCREEN(c.n, on))) });
    const pc = X.cabinet({ ...place(c.panels.power), rotY: Math.PI / 2, name: `${c.n}# 主机 · 配电柜`, plate: null, shell: SHELL, doorMat: DOOR, fly: true, near: true, tagY: 0.02, plateZ: 0.06, view: 1.45,
      interior: (g, o) => (pw = powerPanel(g, o)), decorate: powerDoor });
    // 加装件平时都不显示（方案库按步骤装）；配电柜的 E90A / E90B 加装件 01 不用
    for (const it of ctl.kit.items) it.set(0);
    for (const it of pw.kit.items) it.set(0);
    pw.addon.visible = false;
    ctl.boardLeds.slice(0, 4).forEach((s) => s(0.85)); // 主控板绿灯常亮（第 5 只是红色故障灯，不亮）
    ctl.psuLed(1);
    return { c, n: c.n, on, cc, pc, ctl, pw, screen: cc.doorFace };
  });
}
