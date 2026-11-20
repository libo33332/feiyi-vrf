import { cabinetBom, cabinetProducts } from '../../data/cabinet-config.js';

const productAliases = {
  FQ23: 'FQ23S',
  '温度传感器': '出塔水温+变送器',
  '4G温湿度': '4G室外温湿度计',
  '室外温湿度传感器': '4G室外温湿度计',
};

const quantities = [
  { key: 'systems', label: '冷却水系统数量', def: 1, min: 1, max: 6, cam: 'quantity' },
  { key: 'fans', label: '风机台数', def: 3, min: 1, max: 8, cam: 'quantity' },
];

const definitions = [
  {
    seq: 1, line: 155, name: '天气预报 + 冷却塔出水温度控制风机启停',
    raw: '30%*10%', a: 30, b: 10, c: 3, controller: 'FQ23S',
    products: ['温度传感器', 'FQ23'],
    before: '屋面风机原先一直全开，天气转凉、出塔水温已下降时仍继续开机。',
    effect: '天气预报转凉，复核出塔水温与现场许可后逐系统减台；每系统至少一台风机运行，水路持续循环。',
    preset: '沿用原风机与保护回路；核对风机归属、出塔水温限值和最短启停时间。云端配置当地天气预报并校验时效；若采用逼近度控制，需核实湿球来源，不能用干球预报代替。',
    wiring: '将出塔水温变送器接入匹配的采集或通信接口；FQ23S 接原风机启停与运行反馈端子，接触器和保护回路保留。',
  },
  {
    seq: 2, line: 161, name: '室外温湿度 + 冷却塔出水温度控制风机启停',
    raw: '30%*10%', a: 30, b: 10, c: 3, controller: 'FQ23S',
    products: ['温度传感器', '室外温湿度传感器', 'FQ23'],
    before: '风机原先一直全开，现场温湿度和出塔水温尚未参与启停判断。',
    effect: '先由室外温湿度换算湿球，复核出塔水温与逼近度后逐系统减台；再演示负荷增加、升温恢复。每系统至少一台风机运行，水路持续循环。',
    preset: '沿用原风机和保护回路；室外温湿度点选在避开排风、飘水及太阳直晒的位置。',
    wiring: '出塔水温变送器接匹配采集接口，FQ23S 接启停与运行反馈；4G 室外温湿度计独立上云，原保护回路保留。',
  },
  {
    seq: 3, line: 169, name: '根据逼近度控制已有变频器',
    raw: '50%*10%', a: 50, b: 10, c: 5, controller: 'FQ24',
    products: ['温度传感器', 'FQ24'],
    before: '原柜内已有风机变频器，但频率仍固定，未随冷却水温与湿球条件优化。',
    effect: '出塔水温减室外湿球得到逼近度：满足示例目标后降至 40 Hz，负荷增加、出塔升温后恢复 50 Hz；配套、湿球来源和现场阈值待核定。',
    preset: '新版方案库配套栏为空，暂沿用旧版 FQ24 每 2 台风机 1 个供演示，待核定。保留已有变频器；核实湿球来源、出塔水温、调速接口和运行下限。',
    wiring: '按原端子定义接入变频调速、启停与反馈；原变频器及串联保护回路继续保留。',
  },
];

function installationSteps(definition, way) {
  const cabinet = way === 'new' ? 'added' : 'original';
  const doors = way === 'new' ? ['original', 'added'] : ['original'];
  const steps = [
    { text: '先看屋面布局：停机断电并验电，确认出塔汇总管测点、控制柜与检修通道，再分区安装。', show: ['safe'], cam: 'overview', doors: ['original'], duration: 2.4 },
  ];
  steps.push({ text: '冷却水系统停机泄压后，将温度探头装入各系统出塔汇总管的预留套管，压紧接头并固定变送器；每系统一套。', show: ['probe'], cam: 'probe', doors, duration: 3.2 });
  if (definition.seq === 2) steps.push({ text: '在避开排风和飘水的测点夹紧支架，固定 4G 室外温湿度计；每个项目一套。', show: ['weather'], cam: 'weather', doors, duration: 3 });
  if (way === 'new') steps.push({ text: '把新控制箱固定在原柜旁，同一排布置；原柜和原保护设备完整保留。', show: ['cabinet'], cam: 'addedCabinet', doors, duration: 2.8 });
  steps.push(
    { text: '在安装板预留位置固定 DIN 导轨，保持与原强电元件、线槽的检修间距。', show: ['rail'], cam: cabinet === 'added' ? 'addedCabinet' : 'cabinet', doors, duration: 2.6 },
    { text: `${definition.controller} 与配套电源沿导轨对位，先挂上沿再压入下卡扣。`, show: ['controller'], cam: cabinet === 'added' ? 'addedCabinet' : 'cabinet', doors, duration: 3 },
    { text: '卡装 FQ31-TX 与电表、控制支路空开、隔离继电器。I/O 模块经 FQ31-TX 上云，同柜共用通信网关。', show: ['uplink', 'services'], cam: cabinet === 'added' ? 'addedCabinet' : 'cabinet', doors, duration: 3.4 },
    { text: definition.wiring, show: ['wire'], cam: cabinet === 'added' ? 'addedCabinet' : 'cabinet', doors, duration: 3.6 },
    { text: definition.seq === 3 ? '首个 FQ24 示范完成，其余暂按旧版每 2 台风机 1 个同步安装；新版未列配套，数量与接口待核定。' : '首台风机的控制器示范完成，其余按每台风机 1 个同步安装并核对端子。', show: ['replicate'], cam: 'cabinetRow', doors, duration: 2.4 },
    { text: definition.seq === 1 ? '送电核对出塔水温采集，验证云端天气预报的地区与时效；水温和现场保护许可后测试减台、状态回传及超温恢复。' : '复核接线后送电，确认出塔水温、环境数据与运行反馈；核验最短启停和本地保护，再恢复自动运行。', show: ['commission'], cam: 'effect', doors: [], duration: 3.2 },
  );
  return steps;
}

export const TOWER_PLANS = definitions.map(definition => {
  const all = ['probe', 'rail', 'controller', 'uplink', 'services', 'wire', 'replicate', 'commission', ...(definition.seq === 2 ? ['weather'] : [])];
  const stages = {
    1: { say: definition.before, keys: ['before'], doors: [], cam: 'overview', quiet: true },
    2: { say: definition.preset, keys: ['preset'], doors: ['original'], cam: 'overview', quiet: true },
    3: { say: (definition.seq === 3 ? '新版配套栏为空，以下为旧版暂用、待核定：每系统 1 套测温与变送器，FQ24 每 2 台风机 1 个，已有变频器沿用。' : `每个冷却水系统一套出塔水温探头与变送器；FQ23S 每台风机 1 个${definition.seq === 2 ? '，4G 室外温湿度计每项目 1 套' : ''}。`) + ' 本组增配 FQ31-TX 上云，补齐电表、空开、隔离和供电。' + (definition.seq === 1 ? ' 天气预报由云端获取，无需另装室外传感器。' : ''), keys: all, doors: ['original'], cam: 'cabinet', quiet: true },
    4: { say: '首套逐步示范，其余同步完成。', keys: [], doors: [], cam: 'cabinet', quiet: true },
    5: { say: definition.effect, keys: [...all, 'effect'], doors: [], cam: 'effect', fx: true, quiet: true },
    6: { say: '调整系统数与风机台数，设备、独立管路、测温与控制器同步变化。启停方案逐系统减台，每系统仅一台时保留运行。', keys: [...all, 'quantity'], doors: ['original'], cam: 'quantity', row: true, quiet: true },
  };
  stages[3].tour = [
    { label: '控制柜与通信配套', cam: 'cabinet' },
    { label: '出塔水温测点', cam: 'probe' },
    ...(definition.seq === 2 ? [{ label: '室外温湿度测点', cam: 'weather' }] : []),
  ];
  return {
    ...definition,
    products: [...definition.products, ...cabinetProducts(definition.line)],
    invest: '小投资', item: '冷却塔', v2: true,
    benefitNote: '11/15方案库预估，适用原先全开且未按温度联动的工况。' + (definition.seq === 3 ? '配套清单待核定。' : ''),
    productAliases,
    roles: {
      FQ23: '原文每台风机一个 FQ23S；FQ23 仅供外形参考，传感器采集与启停接口待核定。',
      FQ24: '旧版暂用每 2 台风机一个；11/15 方案库配套栏为空，数量与接口待核定。沿用已有变频器。',
      'FQ31-TX': 'I/O 不独立上云；本方案未配 FQ11，同柜设备经 FQ31-TX 接入云平台。',
      '电表': '记录改造前后同工况输入功率及电量，通过匹配通信总线接入网关。',
      '温度传感器': '原配套栏名为“回水温度+变送器”；按新版方案简述和节能原理，安装于每个冷却水系统出塔汇总管。模拟量不能直接接开关量端子，采集接口待核定。',
      '4G温湿度': '每个项目一套，提供室外实测温湿度。',
      '室外温湿度传感器': '室外型外壳参考；原方案要求 4G 上云，接口版本须核定。',
    },
    stages,
    steps: installationSteps(definition, 'existing'),
    ways: [
      { key: 'existing', name: '原有柜子里加装', steps: installationSteps(definition, 'existing') },
      { key: 'new', name: '原柜旁新增控制箱', steps: installationSteps(definition, 'new'), stages: {
        3: { keys: [...all, 'cabinet'], doors: ['original', 'added'], cam: 'addedCabinet', tour: stages[3].tour.map(view => view.cam === 'cabinet' ? { ...view, cam: 'addedCabinet' } : view) },
        5: { keys: [...all, 'cabinet', 'effect'] },
        6: { keys: [...all, 'cabinet', 'quantity'], doors: ['original', 'added'] },
      } },
    ],
    fx: { dur: definition.seq === 1 ? 10 : 12, text: definition.effect },
    calc: quantities.map(quantity => ({ ...quantity })),
    bom: quantity => [
      ['出塔水温+变送器', quantity.systems, '每个冷却水系统一套；装于出塔汇总管' + (definition.seq === 3 ? '；旧版暂用，新版待核定' : '')],
      ...(definition.seq === 2 ? [['4G室外温湿度计', 1, '每个项目一套']] : []),
      [definition.controller, definition.seq === 3 ? Math.ceil(quantity.fans / 2) : quantity.fans, definition.seq === 3 ? '每2台风机一个；旧版暂用，新版待核定' : '每台风机一个'],
      ...cabinetBom(definition.line, quantity.cabinets ?? 1),
    ],
  };
});
