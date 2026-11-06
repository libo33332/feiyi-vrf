const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
export const INITIAL = { mode: 3, waterFeedback:30, forecastDry:33, dry: 30, humidity: 65, load: 70, event: "normal", motion: true, dispatch: "parallel", activeCells: 3, candidateCells: 3, stageElapsed: 0, lead: 0, valvePositions: [1, 1, 1], towerModes: ["auto", "auto", "auto"], manualRuns: [false, false, false], manualHz: [35, 35, 35], driveHz: null, rooms: [true, true], roomSetpoints: [24, 24], roomTemperatures: [26, 26], cloudOnline: true, dehumidify: false };
export const STAGING_DELAY = 3;
export const VALVE_TRAVEL = 2;
export const DRIVE_RAMP_HZ_PER_SECOND = 9;
export const ENERGY_ASSUMPTIONS = { fanShaftKw: 5.5, motorEfficiency: .9, driveEfficiency: .97, standbyKw: .025, coolingKw: 600, chillerCop: 4.8 };

export function wetBulb(dry, humidity) {
  return dry * Math.atan(0.151977 * Math.sqrt(humidity + 8.313659)) + Math.atan(dry + humidity) - Math.atan(humidity - 1.676331) + 0.00391838 * humidity ** 1.5 * Math.atan(0.023101 * humidity) - 4.686035;
}

function demand(state) {
  const rooms = (state.rooms ?? [true, true]).map((enabled, index) => enabled && (state.roomTemperatures?.[index] ?? 26) > (state.roomSetpoints?.[index] ?? 24));
  const load = state.load / 100 * (state.mode === 4 ? rooms.filter(Boolean).length / 2 : 1);
  const wet = wetBulb(state.dry, state.humidity);
  const forecastWet = wetBulb(state.forecastDry ?? state.dry + 3, state.forecastHumidity ?? state.humidity);
  const forecastBias = state.mode === 2 ? clamp((forecastWet-wet)*.25,-.75,1) : 0;
  const designWet = wet;
  const target = Math.max(wet+2.5,Math.max(26,wet+3.5)-forecastBias);
  const waterFeedback = state.waterFeedback ?? 34;
  const requiredAir = clamp((4 * load / Math.max(target - designWet, 1.5)) ** (1 / 0.6), 0, 1);
  const requestedCells = load > 0 ? state.mode<=2 ? clamp(Math.ceil((waterFeedback-5*load-target-.3)/1.2),0,3) : clamp(Math.ceil(requiredAir * 3), 1, 3) : 0;
  return { rooms, load, wet, target, requiredAir, requestedCells, forecastWet, forecastBias, waterFeedback };
}

function branchCommands(state, requested) {
  const staged = state.dispatch === "staged";
  const count = requested.load > 0 ? (staged ? state.activeCells ?? 3 : 3) : 0;
  const order = [0, 1, 2].map(index => (index + (state.lead ?? 0)) % 3).filter(index => !(index === 0 && state.event === "isolate"));
  return [0, 1, 2].map(index => order.slice(0, count).includes(index));
}

export function advanceControl(state, delta) {
  if (!state.motion || delta <= 0) return;
  const requested = demand(state);
  const staged = state.dispatch === "staged";
  if (staged && state.event === "normal") {
    if (state.candidateCells !== requested.requestedCells) {
      state.candidateCells = requested.requestedCells;
      state.stageElapsed = 0;
    }
    if (state.activeCells !== requested.requestedCells) {
      state.stageElapsed += delta;
      if (state.stageElapsed >= STAGING_DELAY) {
        state.activeCells = requested.requestedCells;
        state.stageElapsed = 0;
      }
    } else state.stageElapsed = 0;
  }
  const commands = branchCommands(state, requested);
  state.valvePositions ??= [1, 1, 1];
  state.valvePositions = state.valvePositions.map((position, index) => clamp(position + (commands[index] ? 1 : -1) * delta / VALVE_TRAVEL, 0, 1));
  const target = solve({ ...state, driveHz: null });
  state.driveHz ??= target.commands.map(speed => speed * 50);
  state.driveHz = state.driveHz.map((frequency, index) => {
    if (!target.flowProven || !target.water[index] || (index === 0 && state.event === "feedback")) return 0;
    const desired = target.commands[index] * 50;
    return clamp(frequency + clamp(desired - frequency, -DRIVE_RAMP_HZ_PER_SECOND * delta, DRIVE_RAMP_HZ_PER_SECOND * delta), 0, 50);
  });
}

export function solve(state) {
  const requested = demand(state);
  const { load, wet, target, requiredAir } = requested;
  const lowLevel = state.event === "low-level";
  const sensorValid = state.event !== "sensor";
  const valves = branchCommands(state, requested);
  const positions = (state.valvePositions ?? [1, 1, 1]).map((position, index) => state.event === "isolate" && index === 0 ? 0 : position);
  const ready = positions.map((position, index) => valves[index] && position >= 0.98);
  const pumpOn = !lowLevel && load > 0 && ready.some(Boolean);
  const flowProven = pumpOn && state.event !== "no-flow";
  const water = positions.map(position => flowProven && position > 0.02);
  const available = ready.map((open, index) => open && !(index === 0 && state.event === "fan-stop"));
  const onlineCount = available.filter(Boolean).length;
  const autoFrequency = clamp(requiredAir * 3 / Math.max(onlineCount, 1), 0.4, 1);
  const fanOrder = [0, 1, 2].map(index => (index + (state.lead ?? 0)) % 3).filter(index => available[index]);
  const commands = available.map((open, index) => {
    if (!flowProven || !open) return 0;
    const localMode = state.towerModes?.[index] ?? "auto";
    if (localMode === "off") return 0;
    if (localMode === "hand") return state.manualRuns?.[index] ? clamp(state.manualHz?.[index] ?? 35, 20, 50) / 50 : 0;
    if (!sensorValid) return 1;
    if (state.mode >= 3) return autoFrequency;
    return Number(fanOrder.slice(0, requested.requestedCells).includes(index));
  });
  const speeds = commands.map((speed, index) => !flowProven || !ready[index] || (index === 0 && ["feedback", "fan-stop"].includes(state.event)) ? 0 : clamp(state.driveHz?.[index] ?? speed * 50, 0, 50) / 50);
  const airflow = speeds.reduce((sum, speed) => sum + speed, 0) / 3;
  const approach = clamp(4 * load / Math.max(airflow, 0.12) ** 0.6, 1.5, 14);
  const outlet = flowProven ? state.mode<=2 ? requested.waterFeedback-5*load : wet + approach : null;
  const inlet = outlet === null ? null : outlet + 5 * load;
  const temperature = value => sensorValid && value !== null ? `${value.toFixed(1)} ℃` : "无有效读数";
  const fanKw = speeds.reduce((sum, speed) => sum + ENERGY_ASSUMPTIONS.fanShaftKw * speed ** 3, 0);
  const fanInputKw = speeds.map(speed => speed > .001 ? ENERGY_ASSUMPTIONS.fanShaftKw * speed ** 3 / (ENERGY_ASSUMPTIONS.motorEfficiency * ENERGY_ASSUMPTIONS.driveEfficiency) + ENERGY_ASSUMPTIONS.standbyKw : ENERGY_ASSUMPTIONS.standbyKw);
  const heatDemandKw = load * ENERGY_ASSUMPTIONS.coolingKw * (1 + 1 / ENERGY_ASSUMPTIONS.chillerCop);
  const heatRejectedKw = flowProven ? heatDemandKw * Math.min(1, airflow / Math.max(requiredAir, .05)) : 0;
  const towerHeatKw = speeds.map(speed => heatRejectedKw * speed / Math.max(airflow * 3, .001));
  const towerEfficiency = speeds.map((speed, index) => speed > .05 && towerHeatKw[index] > 0 ? towerHeatKw[index] / fanInputKw[index] : null);
  const chillerOn = flowProven && sensorValid;
  const rooms = requested.rooms.map(occupied => occupied && chillerOn);
  const chilledPumpHz = chillerOn ? (state.mode === 4 ? 25 + 25 * load : 50) : 0;
  const chilledSet = state.mode === 4 && !state.dehumidify ? 7 + 2 * (1 - load) : 7;
  const staged = state.dispatch === "staged";
  const staging = staged && state.activeCells !== requested.requestedCells;
  const alarm = lowLevel || !sensorValid || state.event === "no-flow" || state.event === "feedback";
  const status = lowLevel ? "低低液位：撤销冷却泵和主机许可" : state.event === "no-flow" ? "冷却泵仍有运行反馈，但流量证明丢失：撤销主机许可，手动也不能越过联锁" : !sensorValid ? "水温信号失效：退出温度优化，等待人工复核" : state.event === "feedback" ? "CT-01 有启动指令，无风机运行反馈" : state.event === "fan-stop" ? "CT-01 风机停止，塔支路仍通水" : state.event === "isolate" ? "CT-01 支路隔离，其他可用塔继续通水" : staging ? "塔数变化待延时确认；实际工程还需最小布水量和厂家运行边界校核" : "按水温、负荷及可用设备调节；手动停风机不等于关闭水路";
  return {
    water, valves, valvePositions: positions, speeds, commands, pumpOn, flowProven, chillerOn, rooms, lowLevel, alarm, status, fanKw, fanInputKw, towerHeatKw, towerEfficiency, heatRejectedKw, totalFanInputKw: fanInputKw.reduce((sum, power) => sum + power, 0), tOut: outlet, tIn: inlet, target, wet, load, chilledSet, chilledPumpHz, staging, requestedCells: requested.requestedCells,
    wetCells: water.filter(Boolean).length, fanCount: speeds.filter(speed => speed > 0).length, forecastWet:requested.forecastWet, forecastBias:requested.forecastBias,
    flowSpeed: flowProven ? 0.5 + load * 0.5 : 0,
    stats: [["室外湿球 · 计算值", `${wet.toFixed(1)} ℃`], ["出塔水温 / 目标 · 示意", `${temperature(outlet)} / ${target.toFixed(1)} ℃`], ["通水塔 / 运行风机", `${water.filter(Boolean).length} / ${speeds.filter(speed => speed > 0).length} 台`], ["风机输入功率 · 仿真", `${fanInputKw.reduce((sum, power) => sum + power, 0).toFixed(2)} kW`]],
    screens: {
      edgeStatus: state.cloudOnline ? "云端同步 · 模拟" : "离线 · 本地继续运行",
      pumpProof: pumpOn ? "运行反馈成立" : "停止", chillerPermit: chillerOn ? `负荷需求 ${Math.round(load * 100)}%` : "许可撤销",
      plantDemand: `${Math.round(load * 100)}% 需求 · 冷冻水设定 ${chilledSet.toFixed(1)} ℃`,
      chilledPump: `${Math.round(chilledPumpHz)} Hz · 压差调节示意`,
      wb: `${state.dry} ℃ / ${state.humidity}%RH → 湿球 ${wet.toFixed(1)} ℃`, fc: `1h 假设预报湿球 ${requested.forecastWet.toFixed(1)} ℃ · 前馈 ${requested.forecastBias.toFixed(1)} K`, tout: temperature(outlet), tin: temperature(inlet),
      level: lowLevel ? "低低液位" : "正常", flow: flowProven ? "有流量证明" : pumpOn ? "泵运行 · 无流量证明" : "无流量证明",
      ...Object.fromEntries(rooms.map((running, index) => [`room${index}`, running ? "有需求 · 风盘供冷" : "无供冷 · 水阀关闭"])),
      ...Object.fromEntries(speeds.map((speed, index) => [`t${index}`, `风机 ${Math.round(speed * 50)} Hz · 水${water[index] ? "通" : "断"}`])),
      ...Object.fromEntries(commands.map((speed, index) => [`vfd${index}`, `指令 ${Math.round(speed * 50)} / 反馈 ${Math.round(speeds[index] * 50)} Hz`]))
    }
  };
}
