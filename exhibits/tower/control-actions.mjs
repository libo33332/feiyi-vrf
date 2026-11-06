export function controlTower(state, index, action, value) {
  if (!Number.isInteger(index) || index < 0 || index > 2) return false;
  if (action === "cycle") {
    const modes = ["auto", "hand", "off"];
    state.towerModes[index] = modes[(modes.indexOf(state.towerModes[index]) + 1) % modes.length];
    state.manualRuns[index] = false;
  } else if (action === "mode" && ["auto", "hand", "off"].includes(value)) {
    state.towerModes[index] = value;
    state.manualRuns[index] = false;
  } else if (action === "start") {
    if (state.towerModes[index] !== "hand") return false;
    state.manualRuns[index] = true;
  } else if (action === "stop") {
    state.manualRuns[index] = false;
    if (state.towerModes[index] === "auto") state.towerModes[index] = "off";
  } else if (action === "frequency" && Number.isFinite(Number(value))) {
    state.manualHz[index] = Math.max(20, Math.min(50, Number(value)));
  } else return false;
  return true;
}

export function controlRoom(state, index, action) {
  if (!Number.isInteger(index) || index < 0 || index > 1) return false;
  state.mode = 4;
  if (action === "toggle") state.rooms[index] = !state.rooms[index];
  else if (action === "warmer") state.roomSetpoints[index] = Math.min(28, state.roomSetpoints[index] + 1);
  else if (action === "cooler") state.roomSetpoints[index] = Math.max(20, state.roomSetpoints[index] - 1);
  else return false;
  return true;
}

export function towerAppearance(result, index) {
  if (result.alarm && (result.lowLevel || !result.flowProven || result.commands[index] > 0 && result.speeds[index] === 0)) return { color: "#c25343", status: "联锁 / 故障", icon: "!" };
  const frequency = result.speeds[index] * 50;
  if (frequency < .5) return { color: "#82929a", status: result.water[index] ? "停风 · 通水" : "待机 · 断水", icon: "Ⅱ" };
  if (frequency <= 30) return { color: "#198d77", status: "低速运行", icon: "↘" };
  if (frequency < 43) return { color: "#327fc0", status: "变频运行", icon: "~" };
  return { color: "#ba8127", status: "高负荷运行", icon: "↗" };
}
