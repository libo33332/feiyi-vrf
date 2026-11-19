const entry = (name, key, max, def = 1) => ({ name, key, min: 1, max, def });
const cabinets = entry('控制柜', 'cabinets', 6);
const ahus = entry('组空', 'ahus', 8);
const fans = entry('风机', 'fans', 8);
const tower = [entry('冷却水系统', 'systems', 6), entry('风机', 'fans', 8, 3), cabinets];
const evaporative = [entry('外机', 'outdoors', 6), cabinets];

export const SCENE_SCALES = {
  47: [entry('原温控器', 'stats', 6)],
  59: [entry('分区支管', 'zones', 6), cabinets],
  78: [entry('蓄冷罐', 'tanks', 3), cabinets],
  143: evaporative,
  155: tower,
  161: tower,
  169: tower,
  185: [entry('主机', 'units', 6), cabinets],
  191: [entry('组空风机', 'ahuFans', 8), cabinets],
  195: [ahus, entry('组空风机', 'ahuFans', 8), cabinets],
  201: [entry('典型区域', 'regions', 8), ahus, cabinets],
  206: [ahus, entry('阀门', 'valves', 8), cabinets],
  214: [ahus, fans, cabinets],
  221: [fans, cabinets],
  228: [ahus, fans, entry('点位数', 'points', 4000, 200), cabinets],
  237: [entry('原温控器', 'thermostats', 8)],
  242: [entry('房间', 'rooms', 12, 4)],
  263: evaporative,
};

export function minimumSceneScale(line, name, scale) {
  if ([155, 161, 169].includes(Number(line)) && name === '风机') return scale['冷却水系统'] ?? 1;
  const equipment = { 195: '组空风机', 206: '阀门', 214: '风机', 228: '风机' }[line];
  return name === equipment ? scale['组空'] ?? 1 : 1;
}
