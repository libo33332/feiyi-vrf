import { cabinetBom, cabinetProducts } from '../../data/cabinet-config.js';

const complete = ['foundation', 'tank', 'hydraulics', 'sensors', 'controller', 'wires', 'commission'];

const steps = [
  { text: '核定荷载、机房净高及检修距离，放线定位并完成设备基础、锚栓和减振支承。', show: ['foundation'], cam: 'tank', doors: [], duration: 2.4 },
  { text: '按核定吊装方案用吊耳与吊带平稳落位，固定支脚；同类罐体只示范首台。', show: ['tank'], cam: 'tank', doors: [], duration: 3.2 },
  { text: '蓄冷回路、板换和循环泵按接口接管；安装充放冷切换阀、隔离阀及排水检修接口。', show: ['hydraulics'], cam: 'hydraulics', doors: [], duration: 3.4 },
  { text: '温度探头插入上、中、下测温套管；供回水测温和流量计落在相应管段，按厂家要求预留直管段。', show: ['sensors'], cam: 'sensors', doors: [], duration: 3 },
  { text: '卡装 FQ11、FQ22 状态采集、FQ23 执行模块及电表、空开与电源。I/O 由 FQ11 统一上云；温度流量走匹配通信接口。', show: ['controller'], cam: 'cabinet', doors: ['control'], duration: 3.6 },
  { text: '强弱电分槽接线，端子标识后做耐压、冲洗、保温和联锁验收，再进行夜蓄日放调试。', show: ['wires', 'commission'], cam: 'cabinet', doors: ['control'], duration: 3 },
];

export const STORAGE_PLANS = [{
  seq: 12, line: 78, name: '冰 / 水蓄冷系统', invest: '大投资', item: '蓄冷系统', raw: '',
  a: null, b: null, c: null, noEnergyPromise: true,
  products: ['FQ11', '温度传感器', '流量计', '电动阀', ...cabinetProducts(78)], roles: { FQ11: '扩充配置：本地逻辑与平台接入；原方案未定产品，需核定采集、执行器和机组接口。', FQ22: '采集泵阀运行、故障和许可干接点，经 FQ11 上云', FQ23: '经隔离继电器控制泵阀，原保护串联保留，经 FQ11 上云' },
  calc: [{ key: 'tanks', label: '示意蓄冷罐数量', def: 1, min: 1, max: 3, cam: 'overview' }],
  bom: quantity => [['蓄冷罐（概念示意）', quantity.tanks, '容积、形式与数量按负荷及蓄冷时长设计'], ['低温主机 / 防冻液 / 连续盘管', '冰蓄冷时按设计', '制冰温度、主机能力、浓度、盘管换热及防冻保护待厂家资料核定'], ['板换 / 循环泵 / 切换阀组', '按设计', '图示系统构成，不作为采购定额'], ['温度测点 / 流量计', '按点表', '首罐 5 个温度点及 1 个流量点为演示配置'], ['FQ11', quantity.cabinets ?? 1, '示意每柜一个，本地策略与统一上云；实际按点表和总线容量核定'], ...cabinetBom(78, quantity.cabinets ?? 1)],
  steps,
  ways: [
    { key: 'water', name: '水蓄冷 · 显热储冷', steps },
    { key: 'ice', name: '冰蓄冷 · 相变储冷', steps: steps.map((entry, index) => index === 2 ? { ...entry, text: '接独立低温主机、防冻液泵与连续盘管总管；蓄冰支路通过低温主机，放冷支路通过板换，两对隔离阀切换，末端水路独立。制冰温度、浓度及泵阀保温待选型。' } : entry), stages: {
      2: { say: '冰蓄冷需要满足低温制冰工况的机组、防冻液盘管及板换；不能直接把普通水蓄冷改名为冰蓄冷。' },
      5: { say: '夜间低谷制冰，白天融冰经板换供冷；制冰效率、输配损耗与电价共同决定收益。' },
    } },
  ],
  stages: {
    1: { say: '原系统白天由主机直接承担冷负荷，峰时电力需求集中；机房预留蓄冷改造位置。', keys: [], doors: [], cam: 'overview' },
    2: { say: '先核算蓄冷容量、分时电价、设备效率和输配能耗；本条是工程概念示意，原方案未给定产品型号和节能率。', keys: ['foundation'], doors: [], cam: 'overview' },
    3: { say: '蓄冷设备、切换阀组、温度 / 流量点及控制柜形成完整系统；飞奕 FQ11 为建议接入产品，数量与 I/O 待深化。', keys: complete, doors: ['control'], cam: 'overview', tour: [{ label: '蓄冷与水路设备', cam: 'overview', hold: 3 }, { label: '温度及流量测点', cam: 'sensors', hold: 3 }, { label: '控制柜及 FQ11', cam: 'cabinet', hold: 3 }] },
    4: { say: '基础 → 吊装 → 接管 → 测点 → 控制柜 → 调试。', keys: [], doors: [], cam: 'tank' },
    5: { say: '夜间低谷蓄冷，白天高峰释冷；重点是移峰和降低电费，总用电可能增加，需计量评估。', keys: [...complete, 'effect'], doors: [], cam: 'overview' },
    6: { say: '罐体数量用于展示配置规模，不能据此确定储冷容量；设备和传感器数量以深化设计与控制点表为准。', keys: complete, doors: [], cam: 'overview' },
  },
  fx: { dur: 8, text: '夜间蓄冷 → 白天释冷：管流方向与阀门状态随模式切换，储冷量下降时由主机补足。' },
}];
