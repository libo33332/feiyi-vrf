import { CABINET_PROFILES, cabinetEquipment } from './cabinet-config.js';

const evaporative = [
  { name: '湿帘与布水组件', rule: 'PPT 第 4～7 页；湿帘覆盖及支架按外机进风面设计', origin: 'PPT 构成示意', indicative: '按外机设计' },
  { name: '循环水泵', rule: 'PPT 第 5 页；集中或分组供水及泵数待设计', origin: 'PPT 构成示意', indicative: '按水系统核定' },
  { name: '循环水箱', rule: 'PPT 第 5 页；回收水与储水布置、容积待设计', origin: 'PPT 构成示意', indicative: '按水系统核定' },
  { name: '水处理与过滤', rule: 'PPT 第 5 页要求水处理；粗滤器不能代替软化或阻垢方案', origin: 'PPT 构成示意', indicative: '按水质核定' },
  { name: '电动支阀', id: '电动阀', rule: '演示分路供水；开关类型、供电及接口未定', origin: '工程建议', indicative: '按水路核定' },
  { name: 'Y 型过滤器', rule: '演示粗滤位置，不代表完整水处理', origin: '工程建议', indicative: '按水路核定' },
  { name: '浮球液位检测', rule: 'PPT 第 7 页明确浮球液位、自动补水及缺水保护；型号、动作点和接口待核定', origin: 'PPT 明确要求', indicative: '按水箱及联锁核定' },
  { name: '室外温湿度传感器', id: '室外温湿度传感器', rule: 'PPT 第 5、8 页要求环境参数；具体型号、接口与布点未定', origin: '测点待选型', indicative: '按代表区域核定' },
  { name: '压力表', rule: '水泵出口就地读数示意；机械表不向控制器上传数据', origin: '工程建议', indicative: '按水路核定' },
  { name: 'FQ11', id: 'FQ11', rule: '每个控制柜一个', origin: '工程建议示意', tip: '图示每柜一台，保存本地逻辑并接入平台；PPT 未指定型号，实际数量、采集与执行接口按点表和总线容量核定' },
  { name: '传感器通信适配', rule: '环境和温度测点采用匹配的 RS485 变送器与通信口；模拟量版本另配对应采集转换，不能直接接开关量端子', origin: '方案扩充示意', indicative: '按点表核定' },
];

export const INSTALLATION_EQUIPMENT = {
  78: [
    { name: '蓄冷罐', rule: '水蓄冷或冰蓄冷；按负荷和蓄冷时长核定', origin: '工程选型', indicative: '按设计' },
    { name: '低温制冰主机', rule: '仅冰蓄冷方式；与原末端供冷主机分开，核定制冰工况与防冻液兼容性', origin: '冰蓄冷配套示意', indicative: '冰蓄冷按设计' },
    { name: '防冻液盘管与供回管', rule: '仅冰蓄冷方式；罐内连续盘管接低温主机及板换，防冻液与末端水隔离', origin: '冰蓄冷配套示意', indicative: '冰蓄冷按设计' },
    { name: '板式换热器', rule: '隔离蓄冷与末端水路，核定换热量和压降', origin: '工程选型', indicative: '按设计' },
    { name: '循环泵', rule: '按蓄放冷流量、扬程及介质选型', origin: '工程选型', indicative: '按设计' },
    { name: '充放冷切换阀组', id: '电动阀', rule: '充冷、放冷支路切换与隔离', origin: '工程选型', indicative: '按设计' },
    { name: '温度探头与变送器', id: '温度传感器', rule: '罐体上中下及供回水测点；图中首罐共 5 个测点', origin: '工程选型', indicative: '按点表' },
    { name: '流量计', id: '流量计', rule: '安装在蓄冷回路，预留厂家要求的直管段', origin: '工程选型', indicative: '按点表' },
    { name: 'FQ11', id: 'FQ11', rule: '每个控制柜一个', origin: '建议配置示意', tip: '图示每柜一台，承担本地逻辑与平台接入；实际数量、采集及执行器接口按点表和总线容量核定' },
    { name: '控制柜及电气配套', rule: '电源、断路器、接触器、端子与导轨', origin: '工程选型', indicative: '按回路' },
  ],
  143: [...evaporative, { name: '风冷热泵通信接口', rule: '图中每柜一台接口占位；PPT 只说明读取运行参数，实际数量按热泵品牌、协议和可接入机组数核定', origin: '待选型', indicative: '按机组核定' }],
  185: [
    { name: '新变频水冷柜机', rule: '每台主机一个', origin: '工程选型', tip: '按实测负荷及同系统条件选型' },
    { name: '变频器', id: '变频器', rule: '每台主机一个', origin: '新机原厂配套示意', tip: '随新机成套配置，数量按原厂驱动方案；不在变频压缩机前重复串接普通变频器' },
    { name: 'FQ11', id: 'FQ11', rule: '每个控制柜一个', origin: '用户指定扩充', tip: '保存本地逻辑、接收平台策略并汇总设备状态；按项目点数与柜数核定' },
    { name: 'FQ31', id: 'FQ31', rule: '每台主机一个', origin: '用户指定扩充', tip: '原厂控制器、变频驱动和电表的协议接入，经 FQ11 上云；总线容量、通信版本与可写点表按厂家核定' },
    { name: 'FQ23', id: 'FQ23', rule: '每台主机一个', origin: '用户指定扩充', tip: '接原控制回路启停、运行与故障干接点；经 FQ11 上云，不直接连接电机动力回路' },
    { name: '接管与安装配套', rule: '减振基础、风管软接、供回水、冷凝水及电源接驳', origin: '施工配套', indicative: '按现场' },
  ],
  201: [
    { name: 'FQ71A', id: 'FQ71A', rule: '每个组空一个', origin: '温度联动扩充', tip: '驱动盘管开关型电动阀，经 FQ31-TX 接收平台命令；通信版本、电源和到位反馈按选型核定' },
    { name: '冷热水电动开关阀', id: '电动阀', rule: '每个组空一个', origin: '温度联动扩充', tip: '两管制盘管支路示意；按口径、流向、介质与执行器供电选型，四管制冷热阀分别配置' },
  ],
  263: [...evaporative, { name: 'A02FG 网关', id: 'A02S/F/EG', rule: '用户指定加装，图中每柜一台；实际数量按外机协议、点表、版本和可接入外机数核定', origin: '用户指定示意', indicative: '按接口核定' }],
};

for (const line of Object.keys(CABINET_PROFILES)) {
  INSTALLATION_EQUIPMENT[line] = [...(INSTALLATION_EQUIPMENT[line] ?? []), ...cabinetEquipment(line)];
}

export const SCHEME_PRODUCT_ADDITIONS = {
  185: ['变频器', 'FQ11', 'FQ31', 'FQ23'],
  201: ['FQ71A', '冷热水电动开关阀'],
};

export const SCHEME_DEVICE_REPLACEMENTS = {
  242: [['F16G', '每个房间一个']],
};
