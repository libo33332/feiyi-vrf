// 风冷模块小机房的教学模型：8 台 65 kW 风冷模块 + 冷冻水泵（一用一备）+ 三层客房（每层按 130 kW 冷负荷算）。
// 五种方案共用这一套设备，只是接入的控制器不同、控制规则不同。
// 依据（数字取常见值，用于教学示意，不代表某台机组的实测曲线）：
//  - 供回水设计 7/12 ℃，温差 5 ℃；水的比热 4.18 kJ/(kg·K)
//  - 出水温度每升 1 ℃，主机 COP 约升 1%～3%，这里取 2%
//  - 室外温度每降 1 ℃，风冷机组 COP 约升 2.5%（冷凝温度随之降低）
//  - 水泵功率 ∝ 转速³（相似定律），变频下限 30 Hz
//  - 风机盘管要除湿，出水温度上限取 12 ℃

export const MODULE_KW = 65;
export const MODULES = 8;
export const ROOMS = 3;
export const ROOM_DESIGN_KW = 130; // 每层在室外 35 ℃ 时的冷负荷
export const PUMP_KW = 11; // 50 Hz 时的轴功率（25 L/s 左右的冷冻泵）
export const DESIGN_DT = 5;
export const FLOW_DESIGN = (MODULE_KW * MODULES) / (4.18 * DESIGN_DT); // L/s，约 24.9
export const LWT_MIN = 7;
export const LWT_MAX = 12;
export const HZ_MIN = 30;
export const ROOM_SET = 26;

// 产品组合按《飞奕产品解决方案矩阵（群控+氟机）》风冷模块类小机房一行
export const MODES = [
  { id: 1, name: "主机 + 水泵", targets: ["A","C","D","F"], products: ["W01G", "FQ24", "FQ22", "FQ23"], rule: "主机按 7 ℃ 出水，水泵跟主机连锁启停，一直 50 Hz" },
  { id: 2, name: "主机 + 末端温控器，精准风水联动", targets: ["C","F"], products: ["W01G", "F18G"], rule: "按开着的风机盘管算负荷，主机跟着卸载；末端全关就停主机和水泵" },
  { id: 3, name: "主机 + 典型末端温度", targets: ["F"], products: ["W01G", "4G温湿度"], rule: "看代表房间的温度：房间偏凉就把出水温度往上调，最高 12 ℃" },
  { id: 4, name: "主机 + 天气联动", targets: ["C","F"], products: ["W01G"], rule: "按室外温度重设出水温度：35 ℃ 时 7 ℃，每凉 1 ℃ 升 0.4 ℃，最高 12 ℃" },
  { id: 5, name: "主机 + 电动阀 + 水泵变频", targets: ["A"], products: ["W01G", "FQ24", "FQ71A", "FQ31", "FQ32", "FQ22", "FQ23", "变频器", "温度传感器"], rule: "房间关了就关电动阀；水泵按供回水温差 5 ℃ 变频，最低 30 Hz" },
];

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// 每间房的冷负荷：室外 20 ℃ 时约为设计值的 35%，35 ℃ 时满负荷
export const roomLoad = (outdoor) => ROOM_DESIGN_KW * clamp(0.35 + (0.65 * (outdoor - 20)) / 15, 0.2, 1.1);

export const copOf = (lwt, outdoor) => 3.0 * (1 + 0.02 * (lwt - 7)) * (1 + 0.025 * (35 - outdoor));

// state: { mode, outdoor, rooms: [bool, bool, bool] }
export function solve({ mode, outdoor, rooms }) {
  const open = rooms.filter(Boolean).length;
  const load = roomLoad(outdoor) * open;
  const capacity = MODULE_KW * MODULES;
  let modules = MODULES;
  let lwt = LWT_MIN;
  let hz = 50;
  let pumpOn = true;
  let valves = [true, true, true];

  if (mode === 2 || mode === 5) {
    modules = open ? clamp(Math.ceil(load / (MODULE_KW * 0.95)), 1, MODULES) : 0;
    pumpOn = open > 0;
  }
  if (mode === 3) {
    // 7 ℃ 出水时代表房间被过度冷却的程度：富余冷量越多，房间越凉
    const spare = clamp(1 - load / capacity, 0, 1);
    const room = ROOM_SET - 3 * spare;
    lwt = clamp(LWT_MIN + 1.6 * (ROOM_SET - room), LWT_MIN, LWT_MAX);
  }
  if (mode === 4) lwt = clamp(LWT_MIN + 0.4 * (35 - outdoor), LWT_MIN, LWT_MAX);
  if (mode === 5) {
    valves = rooms.slice();
    const need = load / (4.18 * DESIGN_DT); // 保持 5 ℃ 温差所需流量
    hz = pumpOn ? clamp((50 * need) / FLOW_DESIGN, HZ_MIN, 50) : 0;
  }
  if (!pumpOn) hz = 0;

  const flow = (FLOW_DESIGN * hz) / 50; // L/s
  const dt = flow > 0 ? load / (4.18 * flow) : 0; // 实际温差
  const cop = copOf(lwt, outdoor);
  const chillerKw = modules > 0 ? load / cop + 1.5 * modules : 0; // 每台开着的模块另有约 1.5 kW 风机与待机损耗
  const pumpKw = PUMP_KW * (hz / 50) ** 3;
  const rws = lwt + dt;
  return { mode, outdoor, rooms, open, load, modules, lwt, rws, hz, flow, dt, cop, valves, pumpOn, chillerKw, pumpKw, totalKw: chillerKw + pumpKw };
}

// 同一工况下基础方案（方案 1）的能耗，用来算“省了多少”
export const baseline = (state) => solve({ ...state, mode: 1 }).totalKw;
