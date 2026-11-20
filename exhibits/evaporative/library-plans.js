import { cabinetBom, cabinetProducts } from '../../data/cabinet-config.js';

const mechanicalSteps = [
  { text: '核定外机基础和湿帘标高，让集水槽高于水箱最高工作液位；固定外挂支架，保留检修和进风间距。示例抬高 0.5 m，实际按荷载、坡度和排水设计。', show: ['support'], cam: 'first', doors: [], duration: 2.8 },
  { text: '吊带托住湿帘框，向支架靠拢、落入承托后固定；布水管在顶部，集水槽在底部，不遮挡顶部排风。', show: ['pad'], cam: 'first', doors: [], duration: 3.6 },
  { text: '安放循环水箱与卧式供水泵，吸入口接水箱、出口接布水管；余水从高集水槽沿下坡管进入水箱液位上方，保持重力回水水头。', show: ['station'], cam: 'water', doors: [], duration: 3.8 },
  { text: '按 PPT 第 7 页安装浮球液位检测；水箱半透明以显示浮球位置。阀门、过滤与环境测点按图就位，联锁和信号接口待深化。', show: ['safety'], cam: 'water', doors: [], duration: 3.8 },
];

function cabinetSteps(way, gateway) {
  const destination = way === 'new' ? '与原柜并排的新控制柜' : '原控制柜';
  return [
    ...mechanicalSteps,
    { text: way === 'new' ? '把新控制柜落位在原柜旁边，固定基础；开门后在安装板上固定导轨。' : '打开原控制柜，确认断电和余量，在空安装板上固定导轨。', show: ['cabinet', 'rails'], cam: 'cabinet', doors: [way], duration: 2.8 },
    { text: `将${gateway}、FQ11、FQ22 状态采集与 FQ23 泵阀执行模块装入${destination}，再补齐电表、空开、24V 电源与继电器。`, show: ['products'], cam: 'cabinet', doors: [way], duration: 5.4 },
    { text: '浮球、运行与故障干接点经 FQ22 采集，FQ23 经继电器控制泵阀；两者经 FQ11 接入平台。温湿度经匹配通信接口接入，电源与信号分槽。', show: ['wires'], cam: 'cabinet', doors: [way], duration: 4 },
    { text: '先验证外机制冷许可，再启动供水；模拟高湿停用、低液位停泵，确认保护后完成调试。', show: ['commission'], cam: 'effect', doors: [], duration: 3.8 },
  ];
}

function plan(seq, line, name, kind, share) {
  const heatpump = kind === 'heatpump';
  const gateway = heatpump ? '待选型机组接口' : '用户指定的 A02FG 网关';
  const original = heatpump ? '低矮横向双风机风冷热泵，背面接冷冻水供回水管。' : '高立柜式多联机外机，背面接铜质冷媒气液管。';
  const stages = {
    1: { say: `${original}高温空气直接进入冷凝器，顶部把热风排走。`, keys: [], cam: 'overview', doors: [], quiet: true },
    2: { say: '利用原外机、原控制柜和合格水源；核实进风间距、排水条件、供电余量与通信兼容性。', keys: ['preset'], cam: 'preset', doors: ['old'], quiet: true },
    3: { say: `在原蒸发冷成套方案上扩充${gateway}、FQ11、FQ22、FQ23 及电表与回路保护；I/O 经 FQ11 上云，具体端子和容量按点表核定。`, keys: ['support', 'pad', 'station', 'safety', 'cabinet', 'rails', 'products', 'wires'], cam: 'recommend', tour: [{ label: '湿帘与循环水示意', cam: 'first', hold: 3 }, { label: '完整柜内配套', cam: 'recommend' }], doors: ['old'], quiet: true },
    4: { say: '首台详示，其余同步；按支架、湿帘、水路、柜内导轨卡装和接线的顺序施工。' },
    5: { say: '先确认外机制冷与温湿度，再供水预冷；高湿停用、缺水停泵。能耗估算包含循环泵。', keys: ['support', 'pad', 'station', 'safety', 'cabinet', 'rails', 'products', 'wires', 'commission'], cam: 'effect', doors: [], fx: true, quiet: true },
    6: { say: '成套数量沿用原文每台外机一套；独立水箱和泵仅为布局示例，共用供水、测点和柜内产品数量按系统设计核定。', keys: ['support', 'pad', 'station', 'safety', 'cabinet', 'rails', 'products', 'wires'], cam: 'quantity', doors: [], quiet: true },
  };
  return {
    seq, line, name, kind, mode: seq, invest: '中投资', raw: `10%*${share}%`, a: 10, b: share, c: share / 10, item: '外机',
    products: [...(heatpump ? [] : ['A02S/F/EG']), 'FQ11', '室外温湿度传感器', '浮球液位检测', '电动阀', ...cabinetProducts(line)],
    productAliases: { 'A02S/F/EG': 'A02FG' },
    roles: { 'A02S/F/EG': '用户指定 A02FG；多联机协议、版本和点表待核定', FQ11: '承载本地逻辑及统一上云，FQ22/FQ23 经它接入；总线及容量按点表核定', FQ22: '采集浮球、运行及故障干接点，经 FQ11 上传；模拟量传感器另选匹配接口', FQ23: '经隔离继电器或接触器执行泵阀命令，经 FQ11 上云', '电表': '控制回路分项计量，经匹配通信总线上传', '室外温湿度传感器': '环境测点要求来自 PPT，型号、接口和数量待选型', '浮球液位检测': 'PPT 第 7 页明确要求；当前为通用浮球结构，型号、动作点与接口待核定', '电动阀': '分路供水的工程建议，执行器与控制接口未定' },
    stages,
    steps: cabinetSteps('old', gateway),
    ways: [
      { key: 'old', name: '原柜内加装', stages: { 2: stages[2], 3: stages[3] }, steps: cabinetSteps('old', gateway) },
      { key: 'new', name: '并排新加控制柜', stages: {
        2: { ...stages[2], say: '原柜保留，在其旁边预留新柜位置；从原供电系统按容量和保护要求引入电源。', cam: 'preset', doors: [] },
        3: { ...stages[3], say: `原柜旁新增控制柜；${gateway}、FQ11、FQ22、FQ23、电表、空开和电源分区安装，I/O 经 FQ11 上云。`, doors: ['new'] },
      }, steps: cabinetSteps('new', gateway) },
    ],
    fx: { dur: 6.8, text: '估算示例：改造前主机 100.0 kW → 主机 89.4 kW + 循环泵 0.6 kW = 总计 90.0 kW。净节能约 10%；高湿或缺水时停用预冷。非实测，按当地气象、结垢阻力和实际泵耗核算。', kw: ['100.0 kW', '90.0 kW（含泵）'] },
    calc: [{ key: 'outdoors', label: '外机台数', def: 2, min: 1, max: 6 }],
    bom: quantities => [
      ['蒸发冷配套设备', quantities.outdoors, '原方案：每台外机一套；未给出套内明细'],
      ['湿帘 / 水处理 / 水箱 / 循环水泵', '按设计', 'PPT 系统构成；集中或分组供水需设计'],
      ['电动阀 / 过滤器 / 压力表', '按水路', '工程建议；机械压力表不提供控制信号'],
      ['浮球液位 / 室外温湿度测点', '按点表', '浮球来自 PPT 第 7 页；型号、数量和接口未定'],
      [heatpump ? '机组通信接口' : 'A02FG', quantities.cabinets ?? 1, heatpump ? '示意每柜一个接口；风冷热泵协议和型号另行选型' : '示意每柜一个，用户指定；协议、点表与总线容量待核定'],
      ['FQ11', quantities.cabinets ?? 1, '示意每柜一个，本地逻辑与统一上云，I/O 不独立接入平台；按点表核定容量'],
      ...cabinetBom(line, quantities.cabinets ?? 1),
    ],
  };
}

export const EVAPORATIVE_PLANS = [
  plan(1, 143, '风冷热泵 · 蒸发冷改造', 'heatpump', 50),
  plan(2, 263, '多联机 · 蒸发冷改造', 'vrf', 100),
];
