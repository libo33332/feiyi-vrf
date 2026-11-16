export const CABINET_PROFILES = {
  59: { uplink: 'FQ31-TX' },
  78: { uplink: 'FQ11', io: ['FQ22', 'FQ23'] },
  143: { uplink: 'FQ11', io: ['FQ22', 'FQ23'] },
  155: { uplink: 'FQ31-TX' },
  161: { uplink: 'FQ31-TX' },
  169: { uplink: 'FQ31-TX' },
  185: { uplink: 'FQ11' },
  191: { uplink: 'FQ31-TX' },
  195: { uplink: 'FQ31-TX' },
  201: { uplink: 'FQ31-TX' },
  206: { uplink: 'FQ31-TX' },
  214: { uplink: 'FQ31-TX' },
  221: { uplink: 'FQ31-TX' },
  228: { uplink: 'FQ31-TX' },
  263: { uplink: 'FQ11', io: ['FQ22', 'FQ23'] },
};

export const CABINET_ELECTRICAL = [
  { name: '电表', id: '电表', rule: '每个控制柜一套', origin: '用户要求扩充', tip: '分项计量；按回路电流选择直入或互感器方式，RS485 经柜内通信链路接入' },
  { name: '空开与回路保护', rule: '每个控制柜一套', origin: '施工配套', tip: '总隔离及控制支路空开；电机接触器、热保护或 VFD 保护按原回路保留和核定' },
  { name: '24V 控制电源', rule: '每个控制柜一套', origin: '施工配套', tip: '按控制器、网关、传感器总功耗及启动余量核定，额定功率不按模型外形推定' },
  { name: '继电器与接线端子', rule: '每个控制柜一套', origin: '施工配套', tip: '中间继电器、熔断端子、PE/N 排、DIN 导轨、线槽、线号和进线密封；具体数量按点表' },
];

export function cabinetEquipment(line) {
  const profile = CABINET_PROFILES[line];
  if (!profile) return [];
  return [
    ...(profile.uplink === 'FQ31-TX' ? [{ name: 'FQ31-TX', id: 'FQ31-TX', rule: '每个控制柜一个', origin: '用户明确配套', tip: 'I/O 模块不独立上云；本组未配 FQ11，增配 FQ31-TX。分组、总线容量及点表核定后可共用；模型为 FQ31 系列外形参考' }] : []),
    ...(profile.io ?? []).map(id => ({ name: id, id, rule: '每个控制柜一个', origin: '方案扩充示意', tip: `${id === 'FQ22' ? '采集运行、故障及液位干接点' : '经中间继电器执行泵阀启停'}；经 FQ11 接入平台，数量按 I/O 点表核定` })),
    ...CABINET_ELECTRICAL,
  ];
}

export function cabinetBom(line, cabinets = 1) {
  return cabinetEquipment(line).map(entry => [entry.name, cabinets, `${entry.rule}；实际按柜数、回路和总线容量核定`]);
}

export function cabinetProducts(line) {
  return cabinetEquipment(line).filter(entry => entry.id).map(entry => entry.id);
}

export function cloudRoute(line, moduleName) {
  const profile = CABINET_PROFILES[line];
  return profile ? `${moduleName} → ${profile.uplink} → 云平台` : '';
}
