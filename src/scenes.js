// 场景清单：顺序 = 矩阵（data/scenarios.json）的顺序，首页和场景页左右箭头都按这个顺序。
// slug 是 exhibits/ 下的目录名（小写英文 + -），name 必须和矩阵里的场景名一字不差。
// 场景编号写在每项的 no 里（分支 scene/<编号>、改动检查都按 no 认），删掉的场景编号空着、不往前挪：
//   原 17 集水坑 11-05 删掉、并进 14 生活热水系统，11-06 新增的蒸发冷系统排 17；
//   02 高效机房改造/搭建 11-06 起首页不显示（方案并入 01，01 改名「全品类空调群控」），场景文件夹和分支 scene/02 都保留：
//   写了 hidden: true 的场景照样打包、照样能直接打开 exhibits/<文件夹>/，只是首页不出卡片、左右箭头跳过它。
// 新增 / 调整场景属于公共改动，单独提交，改完跑 npm run gen 再提交生成的页面。
// 撤掉的编号（文件夹也删了的）：分支用这些编号时，改动检查直接说明去向。现在没有
export const RETIRED = {};
export const SCENES = [
  // 01
  { no: 1, slug: "new-build", name: "全品类空调群控", hint: "六栋楼园区：A 水机、B 多联机、C 分体机、D 风冷模块类小机房、E 风管机、F 直膨机，接进同一个平台" },
  // 02（首页不显示，保留）
  { no: 2, slug: "efficiency-room", name: "高效机房改造/搭建", hint: "机房联控：主机 + 水泵变频 + 冷却塔 + E51 群控策略", hidden: true },
  // 03
  { no: 3, slug: "air-cooled", name: "风冷模块类小机房", hint: "屋面风冷模块 + B1 水泵 + 三层客房" },
  // 04
  { no: 4, slug: "pumps", name: "水泵控制", hint: "B1 冷冻水泵房：三台泵、变频器、温差 / 压差传感器" },
  // 05
  { no: 5, slug: "tower", name: "冷却塔控制", hint: "屋面三台冷却塔 + B1 水冷主机 + 两层风机盘管" },
  // 06
  { no: 6, slug: "terminal", name: "末端控制", hint: "组合式空调箱 + 客房风机盘管：门卡、计费、脏堵检测" },
  // 07
  { no: 7, slug: "valves", name: "阀门控制", hint: "管井里的分层电动阀：执行检测、压差平衡、水力平衡" },
  // 08
  { no: 8, slug: "efficiency", name: "能效检测", hint: "既有机房非侵入式加装：电压、电流、温度、热量" },
  // 09
  { no: 9, slug: "dx", name: "直膨机控制", hint: "屋面风管机外机 + 各层吊顶风管机" },
  // 10
  { no: 10, slug: "fan-coil", name: "风管机控制", hint: "吊顶风管机：B25LG 控制器 + 云端或本地闭环" },
  // 11
  { no: 11, slug: "vrf", name: "多联机控制", hint: "多联机系统：网关接入云端，可选本地 E51 策略" },
  // 12
  { no: 12, slug: "split-ac", name: "分体机控制", hint: "挂墙分体机：FD01G 控制器 + 云端管理" },
  // 13
  { no: 13, slug: "fans", name: "风机控制", hint: "送排风机：FQ24 变频控制 + 4G 开关遥控" },
  // 14
  { no: 14, slug: "hot-water", name: "生活热水系统", hint: "热水机组 + 循环泵 + W01P 控制器 + 温度监测" },
  // 15
  { no: 15, slug: "plate-hx", name: "供暖场景", hint: "锅炉 / 市政热网 / 地源热泵 + 空气源热泵供暖：W01P 天气补偿 + FQ23S 调阀" },
  // 16
  { no: 16, slug: "floor-heat", name: "地暖系统", hint: "地暖分集水器：分区温控阀 + W01P 控制器" },
  // 17
  { no: 17, slug: "evaporative", name: "蒸发冷系统", hint: "多联机外机湿帘预冷：A02FG 通信、FQ11 本地联动与双泵变频" },
];
