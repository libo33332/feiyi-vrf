import source from '../../data/index-tree.json';
import { CABINET_PROFILES, cabinetBom, cabinetProducts, cloudRoute } from '../../data/cabinet-config.js';
import { SCHEME_DEVICE_REPLACEMENTS } from '../../data/installation-equipment.js';

const count = (key, label, def = 2, max = 8) => ({ key, label, def, min: 1, max });
const step = (text, show, cam = 'cabinet', duration = 2.8) => ({ text, show, cam, duration, doors: ['original'] });
const enclosureWays = (steps, prerequisite) => {
  const cabinetStep = steps.findIndex(entry => entry.cam === 'cabinet' && !entry.show.includes('isolated'));
  return [
    { key: 'existing', name: '原有控制柜内加装', steps, stages: { 2: { say: prerequisite + ' 复核原柜导轨余位、供电和端子，保留原保护与手动回路。', cam: 'overview' } } },
    { key: 'adjacent', name: '紧邻原柜新增控制箱', steps: steps.map((entry, index) => index === cabinetStep ? { ...entry, text: '在原柜旁固定新控制箱，核对接地和进出线口。' + entry.text, show: ['enclosure', ...entry.show], playbackSeconds: 5.2 } : entry), stages: { 2: { say: prerequisite + ' 原柜余位不足时，旁设新增模块控制箱，保留原设备和保护回路。', cam: 'overview' } } },
  ];
};
const moduleSteps = (model, extra = []) => [
  step('停机、验电并隔离原控制回路，保留消防、防冻及手动优先条件。', ['isolated'], extra[0]?.cam ?? 'cabinet'),
  ...extra,
  step('在柜内背板固定 DIN 导轨，检查固定点和线槽距离。', ['rail']),
  step(`${model} 上端先挂导轨，下端按压卡扣，模块实体就位。`, ['control']),
  step('按核定图纸接电源、命令和运行反馈；控制线与动力线分开布置。', ['wires']),
  step('核对本机启停和反馈，再把相同设备同步配置，最后恢复运行。', ['commission', 'repeat'], 'overview'),
];

const definitions = [
  {
    seq: 1, line: 191, name: '远程统一管理，启停控制', kind: 'ahu', item: '组空风机', products: ['FQ23S'],
    before: '非营业时段仍有组空运行，现场逐台启停容易漏关。',
    recommendation: '每台组空风机一个 FQ23S，安装在原控制柜导轨，接入原启停与运行反馈回路。',
    prerequisite: '复用原接触器、手动开关和保护联锁；远程命令不能越过安全许可。',
    effect: '营业排程 → FQ23S → 原启停回路 → 风机停机；风流与输入功率同步归零。',
    effectResult: '演示：非营业时段停止无效运行。5% 为原方案预估，实际按运行时长及计量复核。',
    signal: ['营业排程', 'FQ23S', '原联锁回路', '风机停止'],
    calc: [count('ahuFans', '组空风机台数')],
    bom: quantity => [['FQ23S', quantity.ahuFans, '每1台组空风机一个']],
    steps: moduleSteps('FQ23S'),
    installed: ['rail', 'control', 'wires', 'repeat'],
  },
  {
    seq: 2, line: 195, name: '根据回风温度控制', kind: 'ahu', item: '组空', products: ['回风温度+变送器', 'FQ23S'],
    before: '风机按固定时间长开，回风温度已经达标仍继续供冷。',
    recommendation: '每个组空一套回风探头及变送器，每台组空风机一个 FQ23S；测点在回风主管混合风之前。',
    prerequisite: '确认回风代表性、探头插入深度及匹配采集接口，保留最小新风和设备保护。',
    effect: '回风温度 → 匹配采集端 → 需求与回差判断 → FQ23S 停机；不是直接短接温度探头与开关量端子。',
    effectResult: '演示温度达标后退出供冷，回差与最短运行时间防止频繁启停。10% 为原方案预估。',
    signal: ['回风 24.0 ℃', '采集 / 回差', 'FQ23S', '需求结束'],
    calc: [count('ahus', '组空台数'), count('ahuFans', '组空风机台数')],
    bom: quantity => [['回风温度+变送器', quantity.ahus, '每个组空一套'], ['FQ23S', quantity.ahuFans, '每1台组空风机一个']],
    steps: moduleSteps('FQ23S', [step('回风主管预留测孔：探头沿套管插入，法兰贴合管壁后固定变送器。', ['sensor'], 'sensor')]),
    installed: ['rail', 'control', 'sensor', 'wires', 'repeat'],
  },
  {
    seq: 3, line: 201, name: '远程统一管理，启停控制+典型室内温度计', kind: 'ahu', item: '典型区域', products: ['4G温湿度', 'FQ23S', 'FQ71A', '冷热水电动开关阀'],
    before: '原人工管理，营业期间组空全开；设备间回风不能反映典型区域的温度。',
    recommendation: '按新版方案配置典型区域 4G 温湿度计和风机启停 FQ23S；按本次联动扩充 FQ71A、盘管电动开关阀，平台经 FQ31-TX 控制风机及水阀。',
    prerequisite: '核对测点与组空服务区域的对应关系、阀门通信版本和开关反馈；保留原接触器、新风、消防、防冻及最短运行联锁。',
    effect: '制冷设定 26 ℃，回差 ±0.5 ℃：温度偏高 → 平台开阀启风机；达标 → 关阀、许可后延时停机。',
    effectResult: '原人工管理、营业期间全开的预估为 5%；原已时控的按新版记 0，不套用此收益。湿度仅监测，动画时间压缩展示。',
    signal: ['室温 / 湿度', '云平台 / FQ31-TX', 'FQ23S / FQ71A', '风机 / 盘管水阀'],
    calc: [count('regions', '典型区域数量'), count('ahus', '组空台数', 1), count('cabinets', '控制柜数量', 1)],
    bom: quantity => [
      ['4G温湿度', quantity.regions, '每个典型区域装一个'],
      ['FQ23S', quantity.ahus, '新版方案配套；每个组空一个，接原风机启停与反馈'],
      ['FQ71A', quantity.ahus, '联动扩充；每个组空一个，控制开关型水阀'],
      ['冷热水电动开关阀', quantity.ahus, '两管制示意；每个组空盘管支路一个'],
    ],
    steps: [
      step('停机验电、隔离盘管水路并泄压；确认室内测点对应的组空与水阀。', ['isolated'], 'roomSensor', 2),
      step('固定侧墙底座，温湿度计卡入；接入插座适配电源，避开直吹与日晒。', ['roomSensor'], 'roomSensor'),
      step('拆下盘管支路旧阀，沿检修方向移出后淡出。', ['oldValveRemoved'], 'valve'),
      step('电动开关阀对正流向装入原接口，紧固法兰；执行器保留检修空间。', ['valve'], 'valve'),
      step('原柜导轨卡装 FQ23S 与 FQ71A，分别对应风机启停和盘管开关阀。', ['rail', 'control', 'valveControl'], 'cabinet', 3.4),
      step('接入原风机联锁、阀门执行器与反馈；控制线沿线槽走线。', ['wires'], 'cabinet', 3.2),
      step('4G 测点上传平台；FQ31-TX 接收策略，绑定对应的风机和水阀。', ['wireless'], 'overview', 3),
      step('校验开阀启风机、关阀延时停机；复核回差与最短运行，同步其余测点。', ['commission', 'repeat'], 'overview', 3.2),
    ],
    installed: ['rail', 'control', 'valveControl', 'services', 'uplink', 'valve', 'wires', 'roomSensor', 'wireless', 'repeat'],
    effectDuration: 14,
    roles: { FQ23S: '新版方案配套；接原风机启停与运行反馈', FQ71A: '本次联动扩充；控制开关型水阀，通信和反馈按选型核定', '冷热水电动开关阀': '两管制冷热水盘管支路开关阀；四管制分别配置冷热阀' },
  },
  {
    seq: 4, line: 206, name: '回风温度+比例调节阀', kind: 'ahu', item: '组空', products: ['比例调节阀', '回风温度+变送器', 'FQ71'],
    before: '低负荷仍以大开度供水，盘管冷量与实际需求不匹配。',
    recommendation: '每个组空一套比例调节阀和回风温度变送器，每个阀门一个适配调节型 FQ71。',
    prerequisite: '适用于有水盘管、原人工全开且无回风测温的组空；无水管新风机不适用。核对阀门流向、调节特性及 FQ71 执行器接口。',
    effect: '回风温度 → 匹配调节控制 → FQ71 与执行器 → 阀门逐渐关小；水量减少，风机仍送风。',
    effectResult: '10% 对应原人工全开、水阀全开且无回风测温；原已时控的按新版记 0。演示阀门 100% → 35%，不由开度直接换算收益。',
    signal: ['回风温度', '调节需求', 'FQ71 / 执行器', '水量减小'],
    calc: [count('ahus', '组空台数'), count('valves', '阀门数量')],
    bom: quantity => [['比例调节阀', quantity.valves, '按受控水路配置，每个组空至少一套'], ['回风温度+变送器', quantity.ahus, '每个组空一套'], ['FQ71', quantity.valves, '每个阀门一个']],
    steps: [
      step('停机隔离盘管支路，泄压排水，确认原柜余位与检修空间。', ['isolated'], 'valve'),
      step('拆开连接件，旧阀沿检修方向移出，再淡出画面。', ['oldValveRemoved'], 'valve'),
      step('新比例阀对正流向移入原接口，压紧密封并对角紧固法兰。', ['valve'], 'valve'),
      step('回风探头沿预留孔插入，固定法兰和变送器。', ['sensor'], 'sensor'),
      step('固定导轨，再将适配调节型 FQ71 卡入；核对电源与执行器接线。', ['rail', 'control', 'wires']),
      step('通水检漏并校验全开、全关和反馈，其余同类支路同步完成。', ['commission', 'repeat'], 'overview'),
    ],
    installed: ['rail', 'control', 'sensor', 'valve', 'wires', 'repeat'],
    ways: true,
  },
  {
    seq: 5, line: 214, name: '风机变频控制', kind: 'ahu', item: '风机', products: ['回风温度+变送器', 'FQ24'],
    before: '原柜已有变频器，但未启用按需调速；风机持续按 50 Hz 运行。',
    recommendation: '每个组空配回风温度变送器，每台风机配 FQ24，接入原柜已有变频器；保留原驱动和电机动力回路。',
    prerequisite: '适用于已有变频器未启用调速、2016 年以后安装且无大修、风机大于 11 kW 的组空。核验驱动接口、必要风量及原保护；原变频器保留在原柜。',
    effect: '回风温度与必要风量 → FQ24 → 原有变频器 → 电机降速；风量、转速与功率同步变化。',
    effectResult: '演示 50 → 38 Hz；新版原 50 Hz 工况换算为系统 2%，原 40 Hz 工况约 1%，随原运行频率降低而减少，须按同工况计量复核。',
    signal: ['温度 / 风量需求', 'FQ24', '原有变频器', '50 → 38 Hz'],
    calc: [count('ahus', '组空台数'), count('fans', '风机台数')],
    bom: quantity => [['回风温度+变送器', quantity.ahus, '每个组空一套'], ['FQ24', quantity.fans, '每1台风机一个，接入已有变频器']],
    steps: [
      step('断电验电，记录原变频器参数及保护；已有驱动保留原位，核对控制接口。', ['isolated'], 'cabinetPair'),
      step('回风探头插入测孔，固定法兰与变送器。', ['sensor'], 'sensor'),
      step('安装 DIN 导轨，将 FQ24 上挂下扣卡入导轨。', ['rail', 'control']),
      step('FQ24 接原变频器调速、启停和反馈接口，控制线沿线槽布置；原动力回路保留。', ['wires']),
      step('核对电机参数、转向和最小频率，其余风机按同样参数边界同步完成。', ['commission', 'repeat'], 'overview'),
    ],
    installed: ['rail', 'control', 'sensor', 'wires', 'repeat'],
    ways: true,
  },
  {
    seq: 6, line: 221, name: '将原风机更换为 EC 风机（45 kW 以上）', kind: 'ahu', item: '原风机', products: ['EC风机', 'FQ24'],
    before: '老旧大风机及传动效率低，皮带与轴承维护量较大。',
    recommendation: '原文每台 EC 风机配 FQ24；按原风机工作点对位替换，调速与反馈接口尚需厂家核定。',
    prerequisite: '适用于 45 kW 以上工厂大风机，24 小时运行、年运行超过 6000 小时；短时运行不适合。核对风量、全压及系统阻力，通过复核后才考虑取消原回风机。',
    effect: '需求 → FQ24 适配接口 → EC 内置驱动 → 风机按需调速；EC 输入侧不再串普通变频器。',
    effectResult: '演示 EC 按需调速，必须以同风量、同全压的输入功率实测复核。',
    signal: ['送风需求', 'FQ24', 'EC 内置驱动', '转速 / 风量匹配'],
    calc: [count('originalFans', '原风机台数'), count('fans', '风机台数')],
    bom: quantity => [['EC风机', quantity.originalFans, '原风机对位替换'], ['FQ24', quantity.fans, '每1台风机一个']],
    steps: [
      step('停机验电，确认吊装通道、承重和原风机工作点。', ['isolated'], 'fan'),
      step('吊具承载旧风机，松开底座和软接后移出检修口。', ['oldFanRemoved'], 'fan', 3.2),
      step('吊具托住 EC 模块，对正底座下降落位；手只辅助导向。', ['ec'], 'fan', 3.2),
      step('紧固减振底座、软接和防护网，安装导轨并卡入 FQ24。', ['rail', 'control']),
      step('按厂家要求接 EC 电源与适配控制接口，不增加普通外置变频器。', ['wires']),
      step('测风量、静压、振动和功率，其余原风机对位同步完成。', ['commission', 'repeat'], 'overview'),
    ],
    installed: ['rail', 'control', 'ec', 'wires', 'repeat'],
    ways: true,
  },
  {
    seq: 7, line: 228, name: '本地边缘控制', kind: 'ahu', item: '组空', products: ['回风温度+变送器', 'FQ24', 'FQ12'],
    before: '现场逻辑和云端管理边界不清，断网时难以确认组空是否能继续受控。',
    recommendation: '每组空一套回风测点、每台风机一个 FQ24，FQ12 按每项目每 200 点一个配置。',
    prerequisite: '先核对点表与原有可调设备；控制与保护在本地执行，云端只做监督与管理。',
    effect: '模拟云端断网 → FQ12 继续读取现场温度 → FQ24 保持本地闭环 → 恢复后同步数据。',
    effectResult: '本条为非节能需求：验证离线控制与保护连续性，不填写或推导节能率。',
    signal: ['云端断开', 'FQ12 本地逻辑', 'FQ24', '现场继续运行'],
    calc: [count('ahus', '组空台数'), count('fans', '风机台数'), count('points', '点位数', 200, 4000)],
    bom: quantity => [['回风温度+变送器', quantity.ahus, '每个组空一套'], ['FQ24', quantity.fans, '每1台风机一个'], ['FQ12', Math.ceil(quantity.points / 200), '每个项目每200个点一个']],
    steps: [
      step('核对组空点表和本地保护条件，记录现有调速设备接口。', ['isolated'], 'sensor'),
      step('回风探头插入预留测孔，固定变送器。', ['sensor'], 'sensor'),
      step('安装导轨，FQ12 与 FQ24 依次上挂下扣卡入。', ['rail', 'edge', 'control']),
      step('接本地采集、控制和反馈线，云端通信与安全回路分层。', ['wires']),
      step('下载并核对本地逻辑，主动断网验证仍能控制，恢复后再同步其余设备。', ['commission', 'repeat'], 'overview'),
    ],
    installed: ['rail', 'edge', 'control', 'sensor', 'wires', 'repeat'],
    ways: true,
  },
  {
    seq: 8, line: 237, name: '更换 4G 温控器联网统一管理', kind: 'room', item: '原温控器', products: ['F18G'],
    before: '各房间温控器独立运行，空房漏关与设定偏差难以统一管理。',
    recommendation: '每个原温控器更换一个 F18G，安装在原侧墙 86 盒位置，本地操作和房间风盘控制保留。',
    prerequisite: '逐项核对原 86 盒、供电、风机档位和水阀线序；记录后断电拆旧。',
    effect: '空房排程 → F18G → 本房风机与水阀退出；旁边有人房继续运行。',
    effectResult: '模拟仅关闭空房风盘，保留有人房供冷。10% 为原方案预估，实际按占用和运行记录复核。',
    signal: ['空房排程', 'F18G', '本房风机 / 水阀', '空房停供'],
    calc: [count('thermostats', '原温控器数量')],
    bom: quantity => [['F18G', quantity.thermostats, '每个原温控器一个']],
    steps: [
      step('关闭该房风盘电源，验电并记录原温控器端子线序。', ['isolated'], 'thermostat'),
      step('拆下原温控器面板与底座，沿墙面法线移出，露出原 86 盒。', ['oldThermostatRemoved'], 'thermostat'),
      step('复核线序并接入 F18G 底座，螺钉固定在原 86 盒。', ['thermostatBase', 'wires'], 'thermostat'),
      step('F18G 面板对准卡槽贴墙压入，通电后检查本地温控和 4G。', ['thermostat'], 'thermostat'),
      step('验证风机档位与水阀动作，首间示范完成后其余房间同步更换。', ['commission', 'repeat'], 'rooms'),
    ],
    installed: ['thermostatBase', 'thermostat', 'wires', 'repeat'],
  },
  {
    seq: 9, line: 242, name: 'BA 客房 F16G 群组控制', kind: 'room', item: '房间', products: ['F16G'],
    before: '各房间独立设温、开关，统一关闭或调整设定需要逐间操作。',
    recommendation: '每房安装一块 F16G，内置 4G 直接连接飞奕云平台。按楼层或用途建立群组，统一开关、设温和风速。',
    prerequisite: '核对风盘两管制或四管制、阀型、AC 220V 供电和负载；保留现场保护，确认原温控器退出该房控制回路。',
    effect: '选择 3F 客房组 → 同组统一关闭 → 统一设为 26℃ 并开启；4F 组持续运行。',
    effectResult: '群组指令分别发送到各房 F16G，每块面板只控制一台风盘。演示批量开关与设温；10% 为原方案预估，实际收益以同工况计量为准。',
    signal: ['房间温控器', '云平台选择群组', 'F16G 批量执行', '温控器状态回传'],
    calc: [count('rooms', '房间数量', 4, 12)],
    bom: quantity => [['F16G', quantity.rooms, '每房一个，独立 4G 上云；群组按平台配置']],
    roles: { F16G: '一块面板控制一台风盘及水阀；内置 4G，平台批量下发同组开关、设温和风速' },
    steps: [
      step('首房断电验电，核对供电、风机和水阀线序，保留原现场保护。', ['isolated'], 'thermostat', 2.2),
      step('首房拆下原温控器，移出后淡出，露出原 86 盒。', ['oldThermostatRemoved'], 'thermostat'),
      step('按核定线序连接 F16G 底座与原风盘、水阀，固定原 86 盒。', ['thermostatBase', 'roomWires'], 'thermostat'),
      step('F16G 面板压入底座，通电检查温度显示、风速和水阀控制。', ['thermostat'], 'thermostat', 3.2),
      step('通过蓝牙配置和 4G 上云，按房号建立 3F、4F 客房群组。', ['groupBinding'], 'rooms', 3.2),
      step('其余房间同步换装；验证同组批量开关与设温，其他组保持独立。', ['commission', 'repeat'], 'rooms', 3.4),
    ],
    installed: ['roomWires', 'thermostatBase', 'thermostat', 'groupBinding', 'repeat'],
    effectDuration: 14,
  },
  {
    seq: 10, line: 185, name: '老旧定频水冷柜机更换', kind: 'replacement', item: '主机', products: ['新变频水冷柜机', '变频器', 'FQ11', 'FQ31', 'FQ23'],
    before: '10 年以上定频水冷柜机可能超配，低负荷反复启停，实际负荷尚待调研。',
    recommendation: '新水冷柜机配套原厂变频驱动；按用户要求扩充 FQ11、FQ31、FQ23，分别承担本地控制、协议接入和启停反馈。',
    prerequisite: '按实测负荷选机；核对原厂通信点表、启停许可和驱动配置，原厂压缩机保护及安全联锁保持有效。',
    effect: '平台需求 → FQ11 本地策略 → FQ31 接原厂驱动、FQ23 接启停反馈；低负荷供风降速，运行状态回传。',
    effectResult: '配套按用户要求扩充；供风 50 → 38 Hz 为教学示意。原方案预估不是更换后的实测收益，须在同负荷、同舒适条件下计量复核。',
    signal: ['运行数据', '云平台 / FQ11', 'FQ31 / FQ23', '原厂变频驱动'],
    calc: [count('units', '主机台数', 1, 6), count('cabinets', '控制柜数量', 1, 6)],
    bom: quantity => [
      ['新变频水冷柜机', quantity.units, '按实测负荷与同系统条件选型'],
      ['变频器', quantity.units, '新机原厂成套配备，实际驱动数量按厂家方案'],
      ['FQ11', quantity.cabinets, '每个控制柜一台；按项目点数核定'],
      ['FQ31', quantity.units, '每台主机一台协议接入模块，容量和点表待核定'],
      ['FQ23', quantity.units, '每台主机一台，接原启停及运行故障干接点'],
    ],
    roles: { '变频器': '新机原厂驱动；不对压缩机重复串接普通变频器', FQ11: '本地调度与平台接入', FQ31: '原厂控制器、驱动及计量的协议接入，经 FQ11 上云', FQ23: '经原控制回路执行启停，采集运行故障；不独立上云' },
    steps: [
      step('测实际负荷、风量及水温，确认同系统选型、吊装通道和基础承载。', ['isolated'], 'replacement'),
      step('隔离水电并按规程拆接，旧柜机由吊具承载移出基础。', ['oldUnitRemoved'], 'replacement', 3.2),
      step('新变频水冷柜机由吊具下降到减振基础，手仅指示位置。', ['newUnit'], 'replacement', 3.2),
      step('接驳供回水、风管和冷凝水，复核接口流向与检修间距。', ['connections'], 'replacement', 3.4),
      step('打开新机原厂电气舱，核对成套变频驱动及接线；不额外串接压缩机变频器。', ['vfd'], 'drive', 3.2),
      step('原控制柜固定导轨，卡装 FQ11 本地控制器，保留原联锁与手动回路。', ['rail', 'control'], 'cabinet'),
      step('卡装 FQ31 与 FQ23，分别对接原厂通信点表和启停、运行、故障干接点。', ['communication', 'io'], 'cabinet', 3.4),
      step('控制与反馈经线槽接入，动力线独立布置；逐项核对柜内端子与设备接口。', ['wires'], 'cabinet', 3.4),
      step('FQ11 上云并保存本地逻辑，复核原厂许可后联调启停、调速与反馈。', ['commission'], 'cabinet', 3.2),
      step('其余机组按同样接口配置，在同负荷、同舒适条件下记录总电量。', ['repeat'], 'overview'),
    ],
    installed: ['newUnit', 'vfd', 'rail', 'control', 'communication', 'io', 'connections', 'wires', 'repeat'],
    effectDuration: 8,
    noEnergyPromise: true,
  },
];

export const TERMINAL_PLANS = definitions.map(definition => {
  const original = { ...source.schemes[definition.line], ...(SCHEME_DEVICE_REPLACEMENTS[definition.line] ? { devices: SCHEME_DEVICE_REPLACEMENTS[definition.line] } : {}) };
  const profile = CABINET_PROFILES[definition.line];
  const needsGateway = profile?.uplink === 'FQ31-TX';
  const installed = [...definition.installed, ...(profile ? ['services'] : []), ...(needsGateway ? ['uplink'] : [])];
  const steps = [...definition.steps];
  if (profile) {
    const connectionIndex = steps.findIndex(entry => entry.show.includes('wires'));
    steps.splice(Math.max(0, connectionIndex), 0, step(needsGateway
      ? '卡装 FQ31-TX 通信网关及电表、空开、隔离继电器；I/O 经网关上云，电表接入通信总线。'
      : '补齐电表、控制支路空开和隔离继电器；由 FQ11 统一接入平台，原控制与保护回路保留。',
    needsGateway ? ['uplink', 'services'] : ['services'], 'cabinet', 3.4));
  }
  const recommendation = definition.recommendation + (profile ? ` ${cloudRoute(definition.line, needsGateway ? '现场 I/O' : definition.seq === 10 ? 'FQ31 / FQ23' : '原 BA')}；配齐柜内计量、供电和保护。` : '');
  const plan = {
    ...definition,
    products: [...definition.products, ...cabinetProducts(definition.line)],
    installed,
    steps,
    bom: quantity => [...definition.bom(quantity), ...cabinetBom(definition.line, quantity.cabinets ?? 1)],
    recommendation,
    signal: needsGateway ? definition.signal.map((value, index) => index === 1 ? `FQ31-TX · ${value}` : value) : definition.signal,
    invest: original.invest,
    raw: original.indicator,
    a: original.metric ? parseFloat(original.metric.a) : null,
    b: original.metric?.share ?? null,
    c: original.metric ? parseFloat(original.metric.c) : null,
    source: original,
    roles: { ...Object.fromEntries(original.devices.map(([id, rule]) => [id, rule])), ...definition.roles, 'FQ31-TX': '用户明确：I/O 不独立上云，未配 FQ11 时增配；同柜设备按总线容量共用', '电表': '分项电量和功率，RS485 接入柜内通信链路；型号与接入容量按回路核定' },
    stages: {
      1: { say: definition.before, cam: definition.kind === 'replacement' ? 'replacement' : 'overview', keys: [], quiet: true },
      2: { say: definition.prerequisite, cam: definition.kind === 'room' ? 'rooms' : 'overview', keys: ['existing'], doors: ['original'], quiet: true },
      3: { say: recommendation, cam: definition.seq === 3 ? 'roomSensor' : definition.kind === 'room' ? 'thermostat' : definition.kind === 'replacement' ? 'replacement' : 'recommend', keys: installed, doors: ['original', 'adjacent'], quiet: true },
      4: { say: '先示范首台设备，再同步完成其余同类设备；短动画可逐步回看。', quiet: true },
      5: { say: definition.effect + (needsGateway ? ' 平台通信通过 FQ31-TX，现场模块不直接上云。' : ''), cam: definition.kind === 'replacement' ? 'replacement' : 'effect', keys: [...installed, 'signals'], fx: true, quiet: true },
      6: { say: definition.seq === 9 ? '每个房间一块 F16G，各自控制本房风盘，平台统一配置群组。' : '按右侧数量展开设备、安装位置和控制柜；同类模块分配到各柜，施工仍以首套示范。', cam: 'quantity', keys: installed, quiet: true },
    },
    fx: { text: (original.metric?.basis ? `${original.metric.basis}预计节能 ${original.metric.a}，按占系统 ${original.metric.b} 换算为 ${original.metric.c}；方案预估、非实测。` : '') + definition.effectResult, dur: definition.effectDuration ?? 5.2 },
  };
  const recommendationTours = {
    2: [{ label: '回风测点', cam: 'sensor' }, { label: 'FQ23S 柜内', cam: 'cabinet' }],
    3: [{ label: '室内 4G 温湿度', cam: 'roomSensor' }, { label: '平台执行配套', cam: 'cabinet' }, { label: '盘管电动开关阀', cam: 'valve' }],
    4: [{ label: '比例阀与组空', cam: 'recommend' }, { label: '阀门接口', cam: 'valve' }, { label: '回风测点', cam: 'sensor' }, { label: 'FQ71 柜内', cam: 'cabinet' }],
    5: [{ label: '原有变频器接入 FQ24', cam: 'cabinetPair' }, { label: '回风测点', cam: 'sensor' }],
    6: [{ label: 'EC 与原底座', cam: 'fan' }, { label: 'FQ24 柜内', cam: 'cabinet' }],
    7: [{ label: 'FQ12 与 FQ24', cam: 'cabinet' }, { label: '回风测点', cam: 'sensor' }],
    9: [{ label: 'F16G · 内置 4G', cam: 'thermostat' }, { label: '分组与房间配套', cam: 'rooms' }],
    10: [{ label: '新变频水冷柜机', cam: 'replacement' }, { label: '原厂变频驱动', cam: 'drive' }, { label: 'FQ11 / FQ31 / FQ23', cam: 'cabinet' }],
  };
  if (recommendationTours[definition.seq]) plan.stages[3].tour = recommendationTours[definition.seq].map(view => ({ ...view, hold: 4 }));
  if (definition.ways === true) plan.ways = enclosureWays(steps, definition.prerequisite);
  if (!definition.ways) delete plan.ways;
  return plan;
});

export const TERMINAL_BY_SEQ = Object.fromEntries(TERMINAL_PLANS.map(plan => [plan.seq, plan]));
