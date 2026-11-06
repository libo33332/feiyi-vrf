// 场景清单：顺序 = 矩阵（data/scenarios.json）的序号，首页和场景页左右箭头都按这个顺序。
// slug 是 exhibits/ 下的目录名（小写英文 + -），name 必须和矩阵里的场景名一字不差。
// 场景编号 = 这里的顺序（01–17；原 17 集水坑 11-05 删掉、并进 14 生活热水系统，11-06 新增的蒸发冷系统接着排 17），和矩阵序号一致；大家按编号认自己的场景。
// 新增 / 调整场景属于公共改动，单独提交，改完跑 npm run gen 再提交生成的页面。
export const SCENES = [
  // 01
  { slug: "new-build", name: "新建项目群控", hint: "A 楼水机（制冷机房 + 组空 + 风盘）+ B 楼多联机（屋面 8 台外机 + 智能控制柜）" },
  // 02
  { slug: "efficiency-room", name: "高效机房改造/搭建", hint: "机房联控：主机 + 水泵变频 + 冷却塔 + E51 群控策略" },
  // 03
  { slug: "air-cooled", name: "风冷模块类小机房", hint: "屋面风冷模块 + B1 水泵 + 三层客房" },
  // 04
  { slug: "pumps", name: "水泵控制", hint: "B1 冷冻水泵房：三台泵、变频器、温差 / 压差传感器" },
  // 05
  { slug: "tower", name: "冷却塔控制", hint: "屋面三台冷却塔 + B1 水冷主机 + 两层风机盘管" },
  // 06
  { slug: "terminal", name: "末端控制", hint: "组合式空调箱 + 客房风机盘管：门卡、计费、脏堵检测" },
  // 07
  { slug: "valves", name: "阀门控制", hint: "管井里的分层电动阀：执行检测、压差平衡、水力平衡" },
  // 08
  { slug: "efficiency", name: "能效检测", hint: "既有机房非侵入式加装：电压、电流、温度、热量" },
  // 09
  { slug: "dx", name: "直膨机控制", hint: "屋面风管机外机 + 各层吊顶风管机" },
  // 10
  { slug: "fan-coil", name: "风管机控制", hint: "吊顶风管机：B25LG 控制器 + 云端或本地闭环" },
  // 11
  { slug: "vrf", name: "多联机控制", hint: "多联机系统：网关接入云端，可选本地 E51 策略" },
  // 12
  { slug: "split-ac", name: "分体机控制", hint: "挂墙分体机：FD01G 控制器 + 云端管理" },
  // 13
  { slug: "fans", name: "风机控制", hint: "送排风机：FQ24 变频控制 + 4G 开关遥控" },
  // 14
  { slug: "hot-water", name: "生活热水系统", hint: "热水机组 + 循环泵 + W03G 控制器 + 温度监测" },
  // 15
  { slug: "plate-hx", name: "供暖场景", hint: "锅炉 / 市政热网 / 地源热泵 + 空气源热泵供暖：W03G 天气补偿 + FQ23S 调阀" },
  // 16
  { slug: "floor-heat", name: "地暖系统", hint: "地暖分集水器：分区温控阀 + W03G 控制器" },
  // 17
  { slug: "evaporative", name: "蒸发冷系统", hint: "多联机外机湿帘预冷：A02FG 通信、FQ11 本地联动与双泵变频" },
];
