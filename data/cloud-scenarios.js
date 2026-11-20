import { CABINET_PROFILES } from './cabinet-config.js';
import { temperatureLinkageFrame } from './temperature-linkage.js';
import { baRoomFrame } from './ba-room-linkage.js';
import { towerStaging } from './tower-staging.js';
import { towerControlFrame } from './tower-control.js';
import { zoneValveProgress } from './zone-valve-timeline.js';

const profile = (line, control, telemetry, strategy, command, feedback, extra = {}) => ({
  line, gateway: CABINET_PROFILES[line]?.uplink, control, telemetry, strategy, command, feedback,
  guard: '现场保护与手动优先保留', ...extra,
});

export const CLOUD_SCENARIOS = {
  47: profile(47, 'F16G', '房间温度、设定与运行状态', '按房间占用调整设定与排程', '有人房 26 ℃，空房关闭风盘', '有人房自动风速，空房已停供', { gateway: 'F16G · 自带 4G', direct: true }),
  59: profile(59, 'FQ71', '分区回水温度、阀位与营业排程', '停用分区，复核最小流量许可', '关闭 1–2F 分区阀，其余保持开启', '首路阀已关，其余分区继续通水', { guard: '温度采集接口待核定；不以单点水温判断冷量' }),
  78: profile(78, 'FQ22 / FQ23', '储冷温度、流量与电价时段', '结合负荷与储冷余量安排移峰', '低谷蓄冷，高峰优先释冷', '储冷余量与泵阀状态回传', { kind: 'storage', guard: '云端排程，本地联锁；移峰不等于节电' }),
  143: profile(143, 'FQ22 / FQ23', '环境温湿度、水位、机组状态', '温湿度适宜且机组有冷却需求', '允许预冷，FQ11 本地控制泵阀', '预冷状态、保护事件与功率回传', { kind: 'evaporative', guard: '低液位本地停泵；机组通信接口待选型' }),
  155: profile(155, 'FQ23S', '出塔水温、运行状态 + 天气预报', '天气趋势与出塔水温满足减机条件', '按各水系统独立减台', '风机状态与出塔水温回传', {
    kind: 'tower',
    forecast: {
      samples: [{ time: '现在', temperature: 30 }, { time: '1 小时后', temperature: 27 }, { time: '3 小时后', temperature: 25 }],
      outletStart: 32, outletTarget: 31, outletLimit: 31,
    },
    guard: '采用方案库可选的出水温度控制，天气趋势仅作辅助；逼近度方式需另核湿球来源。出塔水温、散热余量、最短启停与现场保护共同许可后减台，超温恢复。每系统至少保留一台，水路持续循环。',
  }),
  161: profile(161, 'FQ23S', '4G 室外温湿度 + 出塔水温', '由温湿度计算湿球，结合出塔水温判断需求', '按各水系统独立减台', '风机状态与出塔水温回传', { kind: 'tower', auxiliarySensorDirect: true, guard: '4G 室外温湿度独立上传平台；减台前确认出塔水温与散热余量。每系统至少保留一台运行，水路持续循环。' }),
  169: profile(169, 'FQ24', '出塔水温与湿球输入（来源待核）', '按逼近度目标修正风机频率', '经 FQ24 调节原变频器，升温时恢复散热', '频率、水温与保护状态回传', { kind: 'tower-frequency', guard: '11/15 新版未填配套清单，FQ24 数量暂沿用旧版；湿球来源和接口待核定，本地保护保留' }),
  185: profile(185, 'FQ31 / FQ23', '原厂温度、驱动频率、运行故障与分项电量', '平台下发需求，FQ11 执行本地调度', '经 FQ31 写入核准目标，原厂供风驱动 50 → 38 Hz', '频率、电量及运行状态经 FQ11 回传', { route: '云平台 ↔ FQ11 ↔ FQ31 / FQ23 ↔ 原厂控制', guard: 'FQ31 接厂家开放协议；FQ23 只接启停与干接点。频率为供风驱动示意，压缩机调节与安全保护由原厂控制器执行。' }),
  191: profile(191, 'FQ23S', '风机运行、故障与分项电量', '非营业时段退出无效运行', '经原启停回路停止组空风机', '运行反馈：风机已停'),
  195: profile(195, 'FQ23S', '回风温度与风机运行状态', '温度达标，结合回差判断需求', '满足现场许可后停止供冷', '运行反馈：需求结束、风机已停', { guard: '匹配采集接口；保留最小新风与防冻保护' }),
  201: profile(201, 'FQ23S / FQ71A', '典型区域温湿度 · 4G 上传', '平台温度回差判断', '联动盘管水阀与组空风机', '阀位、风机状态与室温回传', { kind: 'temperature', sensorDirect: true, route: '4G 测点 → 云平台 → FQ31-TX → FQ23S / FQ71A', guard: '制冷示意：26 ℃，回差 ±0.5 ℃；现场保留最短运行、新风、消防及防冻联锁。湿度仅监测，阀门通信版本与反馈接口按选型核定。' }),
  206: profile(206, 'FQ71 / 执行器', '回风温度、阀门开度与运行状态', '温度达标后降低盘管供水需求', '比例阀开度 100% → 35%', '阀位 35%，风机继续送风', { guard: '调节型 FQ71 与采集接口按实际选型核定' }),
  214: profile(214, 'FQ24 / 原有变频器', '回风温度、运行频率与功率', '满足温度和必要新风量后降速', '风机频率 50 → 38 Hz', '38 Hz 运行，频率与功率回传'),
  221: profile(221, 'FQ24 / EC 驱动', '运行反馈与已有需求信号', '按核准需求调整 EC 转速', 'EC 内置驱动降速至 76%', '转速 76%，运行状态已回传', { guard: '需求来源及 EC 接口需核定，不虚增传感器' }),
  228: profile(228, 'FQ12 → FQ24', '现场温度与本地控制运行状态', '同步管理策略，现场保存本地逻辑', '模拟断网，FQ12 继续本地闭环', '恢复通信后补传现场运行状态', { kind: 'edge', guard: 'FQ31-TX 负责上云；FQ12 本地控制不依赖云连接' }),
  237: profile(237, 'F18G', '房间温度、风盘启停与设定', '按空房排程关闭无效供冷', '301 空房停供，302 有人房保留', '301 已停，302 继续供冷', { gateway: 'F18G · 自带 4G', direct: true }),
  242: profile(242, 'F16G', '房间温度、设定与温控器状态', '按楼层群组统一管理', '同组批量开关与设温', '各房温控器状态回传', { kind: 'ba', gateway: 'F16G · 内置 4G', direct: true, groupControl: true, route: '云平台 ⇄ 各房 F16G（4G）→ 本房风盘 / 水阀', guard: '每块 F16G 控制一台风盘；群组由平台批量下发，不把一块面板当成多台设备总控。沿用现场供电与保护，原房间控制器退出该风盘控制回路。' }),
  263: profile(263, 'FQ22 / FQ23', 'A02FG 读取外机状态 + 环境水位', 'FQ11 结合外机需求与环境许可', '本地泵阀执行预冷许可', '外机、泵阀与保护事件回传', { kind: 'evaporative', guard: 'A02FG 接多联机；FQ11 上云并执行本地保护' }),
};

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };

export function cloudFrame(line, elapsed, duration, quantity = {}) {
  const config = CLOUD_SCENARIOS[line];
  if (!config) return null;
  const progress = clamp(elapsed / Math.max(.01, duration));
  const temperature = config.kind === 'temperature' ? temperatureLinkageFrame(progress) : null;
  const building = config.kind === 'ba' ? baRoomFrame(progress, quantity.rooms ?? 4) : null;
  const repeated = config.kind === 'storage' || !!temperature || !!building;
  const towerControl = [161, 169].includes(Number(line)) ? towerControlFrame(line, progress, quantity) : null;
  const cycle = towerControl?.cycle ?? (repeated ? Math.min(1, Math.floor(progress * 2)) : 0);
  const local = towerControl?.local ?? (Number(line) === 59 ? zoneValveProgress(progress) : repeated ? Math.min(1, progress * 2 - cycle) : progress);
  const offline = config.kind === 'edge' && progress >= .4 && progress < .82;
  const staging = config.kind === 'tower' ? towerStaging(quantity) : null;
  let forecast = null;
  if (config.forecast) {
    const source = config.forecast;
    const outletTemperature = source.outletStart + (source.outletTarget - source.outletStart) * smooth((local - .2) / .16);
    const cooling = source.samples.at(-1).temperature < source.samples[0].temperature;
    const verified = local >= .36;
    const capacity = staging.standby.length > 0;
    forecast = { ...source, outletTemperature, verified, capacity, permitted: cooling && verified && outletTemperature <= source.outletLimit && capacity };
  }
  const action = towerControl?.action ?? (forecast && !forecast.permitted ? 0 : smooth((local - .52) / .28));
  const phase = local < .2 ? 'upload' : local < .36 ? 'decide' : local < .52 ? 'command' : local < .8 ? 'execute' : local < 1 ? 'feedback' : 'complete';
  let detail = ({ upload: config.telemetry, decide: config.strategy, command: config.command, execute: config.command, feedback: config.feedback, complete: config.feedback })[phase];
  let status = ({ upload: '采集上报', decide: '云端决策', command: '策略下发', execute: '现场执行', feedback: '状态回传', complete: '闭环完成' })[phase];
  let operationTime = action;
  if (Number(line) === 47) {
    const rooms = Math.max(1, Math.round(Number(quantity.stats) || 2));
    if (['command', 'execute'].includes(phase)) detail = rooms === 1 ? '有人房设为 26 ℃，保持自动风速' : '有人房设为 26 ℃，空房关闭风盘与水阀';
    else if (['feedback', 'complete'].includes(phase)) detail = rooms === 1 ? '有人房 26 ℃、自动风速，温控器状态已回传' : '有人房自动风速，空房风机已停、水阀已关';
  }
  if (Number(line) === 59) {
    const zones = Math.max(1, Math.round(Number(quantity.zones) || 3));
    if (phase === 'decide') detail = zones === 1 ? '唯一分区停用：先确认冷热源与循环泵停机许可及最小流量保护' : '按营业排程停用首路，先复核系统最小流量许可';
    else if (['command', 'execute'].includes(phase)) detail = zones === 1 ? '系统停机许可确认后，关闭唯一分区阀' : `关闭首路分区阀，其余 ${zones - 1} 路保持开启`;
    else if (['feedback', 'complete'].includes(phase)) detail = zones === 1 ? '唯一分区阀已关；冷热源与循环泵按停机许可退出，最小流量保护保留' : `首路阀已关，其余 ${zones - 1} 个分区继续通水`;
  }
  if (Number(line) === 237) {
    const rooms = Math.max(1, Math.round(Number(quantity.thermostats) || 2));
    if (['command', 'execute'].includes(phase)) detail = rooms === 1 ? '301 空房停供' : `301 空房停供，其余 ${rooms - 1} 间有人房保留`;
    else if (['feedback', 'complete'].includes(phase)) detail = rooms === 1 ? '301 已停，温控器状态已回传' : `301 已停，其余 ${rooms - 1} 间有人房继续供冷`;
  }
  if (config.kind === 'tower' && phase !== 'upload') {
    const targets = staging.standby.map(index => `${index + 1}#`).join('、');
    if (!targets) detail = phase === 'decide'
      ? '各水系统仅一台风机，本次不执行减台'
      : '保留各系统风机运行，水温与运行状态持续回传';
    else if (phase === 'decide') detail = '逐系统核对出塔水温、湿球条件与散热余量，满足许可后减台';
    else if (phase === 'command' || phase === 'execute') detail = `${targets} 风机退出，各系统其余风机保持运行`;
    else detail = `${targets} 已待机，${staging.fans - staging.standby.length} 台运行；水路持续循环`;
  }
  if (forecast) {
    const targets = staging.standby.map(index => `${index + 1}#`).join('、');
    if (phase === 'upload') {
      status = '获取天气预报';
      detail = `云端天气预报：未来 3 小时 ${forecast.samples[0].temperature} → ${forecast.samples.at(-1).temperature} ℃；同步上传出塔水温，风机保持运行。`;
    } else if (phase === 'decide') {
      status = '复核出塔水温与现场许可';
      detail = forecast.capacity
        ? '预报转凉，继续复核出塔水温、散热余量与最短启停保护；确认前所有风机保持运行。'
        : '预报转凉，但各水系统仅一台风机；保留运行，不执行减台。';
    } else if (!forecast.permitted) {
      status = '保持必要散热';
      detail = '减台许可未满足，风机保持运行；天气预报、出塔水温与运行状态持续更新。';
    } else if (phase === 'command') {
      detail = `天气趋势与出塔水温复核通过，平台经 FQ31-TX 向 FQ23S 下发 ${targets} 风机待机指令。`;
    } else if (phase === 'execute') {
      detail = `FQ23S 经原启停回路停止 ${targets} 风机；各系统至少一台继续运行，冷却水持续循环。`;
    } else {
      detail = `${targets} 已待机，${staging.fans - staging.standby.length} 台运行；出塔水温 ${forecast.outletTemperature.toFixed(1)} ℃，水路持续循环。`;
    }
  }
  if (towerControl) {
    const control = towerControl;
    const targets = control.staging.standby.map(index => `${index + 1}#`).join('、');
    const readings = `出塔 ${control.outletTemperature.toFixed(1)} ℃ − 湿球 ${control.wetBulb.toFixed(1)} ℃ = 逼近度 ${control.approach.toFixed(1)} K`;
    if (cycle) {
      status = phase === 'upload' ? '负荷增加 · 复核水温' : phase === 'execute' ? '升温保护 · 恢复散热' : '保护结果回传';
      detail = phase === 'upload' ? `模拟负荷增加，出塔水温上升；${readings}`
        : phase === 'execute' ? `水温超出 ${control.outletLimit} ℃ 示例限值，本地保护${control.variableSpeed ? '恢复原变频器至 50 Hz' : control.capacity ? `恢复 ${targets} 风机` : '保持各系统风机运行'}`
        : `${readings}；${control.variableSpeed ? '已恢复 50 Hz' : '风机全部运行'}，等待水温回落再评估节能许可`;
    } else if (phase === 'upload') {
      status = control.variableSpeed ? '读取水温与湿球输入' : '温湿度上报 · 计算湿球';
      detail = control.variableSpeed ? `湿球 24.0 ℃ 为演示输入，现场来源待核；${readings}` : `室外 30 ℃ / 60% RH，近似湿球 ${control.wetBulb.toFixed(1)} ℃；同步采集出塔水温`;
    } else if (!control.capacity) {
      status = '保持必要散热'; detail = '各水系统仅一台风机，本次不执行减台；水温和运行状态持续回传';
    } else if (phase === 'decide' || !control.permitted) {
      status = '复核逼近度与许可';
      detail = `${readings}；出塔 ≤ ${control.outletLimit} ℃、逼近度 ≤ ${control.approachLimit} K 且现场保护许可后${control.variableSpeed ? '降频' : '减台'}`;
    } else if (phase === 'command' || phase === 'execute') {
      detail = `${readings}，许可满足；${control.variableSpeed ? `FQ24 → 原变频器 ${control.frequency.toFixed(0)} Hz` : `${targets} 风机退出，各系统至少一台保持运行`}`;
    } else detail = `${readings}；${control.variableSpeed ? '40 Hz 运行' : `${targets} 已待机`}，水路持续循环`;
  }
  if (temperature) {
    if (phase === 'upload') detail = `室温 ${temperature.temperature.toFixed(1)} ℃ / ${temperature.humidity}% RH，4G 上报平台`;
    else if (phase === 'decide') detail = cycle ? '室温 ≤ 25.5 ℃，平台判定供冷需求结束' : '室温 ≥ 26.5 ℃，平台请求供冷';
    else if (phase === 'command') detail = cycle ? '平台经 FQ31-TX 下发关阀、延时停风机' : '平台经 FQ31-TX 下发开阀、启动风机';
    else if (phase === 'execute') detail = local < .68
      ? `FQ71A ${cycle ? '关闭' : '打开'}盘管水阀 · ${Math.round(temperature.valveOpening * 100)}%`
      : cycle ? '水阀已关，满足最短运行与新风许可后停风机' : '水阀已开，FQ23S 经原联锁启动风机';
    else detail = cycle ? '水阀已关 / 风机已停，室温与运行状态回传' : '水阀已开 / 风机运行，室温逐步回落';
    status = `${cycle ? '温度达标' : '温度偏高'} · ${progress >= 1 ? '闭环完成' : ({ upload: '采集上报', decide: '平台判断', command: '策略下发', execute: '现场执行', feedback: '状态回传' })[phase]}`;
  }
  if (building) {
    const members = building.targets.map(index => building.rooms[index].name).join('、');
    if (phase === 'upload') detail = `${building.rooms.length} 块 F16G 独立上云；平台按楼层分成 ${building.groupCount} 组`;
    else if (phase === 'decide') detail = `选中 ${building.groupName}（${members}），${cycle ? '统一设为 26℃ 并开启' : '按排程统一关闭'}`;
    else if (phase === 'command') detail = `平台经 4G 向 ${members} 的 F16G 批量下发${cycle ? '开启 / 26℃' : '关闭'}指令`;
    else if (phase === 'execute') detail = `${members} 风机、水阀同步${cycle ? '开启' : '关闭'}${building.groupCount > 1 ? '；其他组保持运行' : ''}`;
    else detail = `${building.groupName}已${cycle ? '开启 · 26℃' : '关闭'}；${building.runningCount} 间运行，温控器状态回传`;
    status = `${cycle ? '群组开启 / 设温' : '群组关闭'} · ${progress >= 1 ? '完成' : ({ upload: '状态上报', decide: '选择群组', command: '批量下发', execute: '同步执行', feedback: '状态回传' })[phase]}`;
  }
  if (config.kind === 'edge') {
    if (offline) { status = '断网 · 本地运行'; detail = 'FQ12 保持闭环，FQ24 继续调速'; }
    else if (progress >= .82) { status = '恢复连接 · 补传'; detail = config.feedback; }
  }
  if (config.kind === 'storage') {
    const mode = cycle ? '高峰释冷' : '低谷蓄冷';
    detail = phase === 'upload' ? config.telemetry : phase === 'decide' ? `${mode} · 负荷与储冷量复核` : phase === 'command' ? `${mode} · 排程下发 FQ11` : `${mode} · ${action < 1 ? '本地切换泵阀' : '余量与泵阀状态回传'}`;
    operationTime = cycle ? action > 0 ? 3.6 + action * 4.4 : 3.4 : action * 3.4;
  }
  if (config.kind === 'evaporative') {
    operationTime = progress < .52 ? 1.8 * progress / .52 : 1.9 + (progress - .52) / .48 * 4.9;
    if (operationTime >= 3.2 && operationTime < 4.4) { status = '本地保护 · 事件上报'; detail = '高湿停用预冷，外机继续散热'; }
    else if (operationTime >= 4.4 && operationTime < 5.6) { status = '本地保护 · 事件上报'; detail = '低液位立即停泵关阀，上报云端'; }
    else if (operationTime >= 5.6) { status = phase === 'complete' ? '闭环完成' : '许可恢复 · 状态回传'; detail = config.feedback; }
  }
  const protection = config.kind === 'evaporative' && operationTime >= 3.2 && operationTime < 5.6;
  return { config, progress, local, cycle, phase, status, detail, action, offline, operationTime, protection, temperature, building, forecast, towerControl, complete: progress >= 1 };
}
