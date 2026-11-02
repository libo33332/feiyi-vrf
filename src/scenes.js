// 场景清单：顺序 = 矩阵（data/scenarios.json）的序号，首页和场景页左右箭头都按这个顺序。
// slug 是 exhibits/ 下的目录名（小写英文 + -），name 必须和矩阵里的场景名一字不差。
// owner 是分工表（资料：解决方案矩阵（群控）.xlsx 的 C 列）里的负责人；改分工时同步改这里和 README。
// 新增 / 调整场景属于公共改动，单独提交，改完跑 npm run gen 再提交生成的页面。
export const SCENES = [
  // 01
  { slug: "new-build", name: "新建项目群控", hint: "水冷主机机房 + 多联机 / 分体机 / 风管机 / 风盘末端 + 能源计量", owner: "房" },
  // 02
  { slug: "efficiency-room", name: "高效机房改造/搭建", hint: "机房联控：主机 + 水泵变频 + 冷却塔 + E51 群控策略", owner: "房" },
  // 03
  { slug: "air-cooled", name: "风冷模块类小机房", hint: "屋面风冷模块 + B1 水泵 + 三层客房", owner: "房" },
  // 04
  { slug: "pumps", name: "水泵控制", hint: "B1 冷冻水泵房：三台泵、变频器、温差 / 压差传感器", owner: "房" },
  // 05
  { slug: "tower", name: "冷却塔控制", hint: "屋面三台冷却塔 + B1 水冷主机 + 两层风机盘管", owner: "王海洋" },
  // 06
  { slug: "terminal", name: "末端控制", hint: "组合式空调箱 + 客房风机盘管：门卡、计费、脏堵检测", owner: "王海洋" },
  // 07
  { slug: "valves", name: "阀门控制", hint: "管井里的分层电动阀：执行检测、压差平衡、水力平衡", owner: "王海洋" },
  // 08
  { slug: "efficiency", name: "能效检测", hint: "既有机房非侵入式加装：电压、电流、温度、热量", owner: "刘成宇" },
  // 09
  { slug: "dx", name: "直膨机控制", hint: "屋面风管机外机 + 各层吊顶风管机", owner: "刘成宇" },
  // 10
  { slug: "fan-coil", name: "风管机控制", hint: "吊顶风管机：B25LG 控制器 + 云端或本地闭环", owner: "刘成宇" },
  // 11
  { slug: "vrf", name: "多联机控制", hint: "多联机系统：网关接入云端，可选本地 E51 策略", owner: "王海洋" },
  // 12
  { slug: "split-ac", name: "分体机控制", hint: "挂墙分体机：FD01G 控制器 + 云端管理", owner: "王海洋" },
  // 13
  { slug: "fans", name: "风机控制", hint: "送排风机：FQ24 变频控制 + 4G 开关遥控", owner: "王海洋" },
  // 14
  { slug: "hot-water", name: "生活热水系统", hint: "热水机组 + 循环泵 + W03G 控制器 + 温度监测", owner: "黄大为" },
  // 15
  { slug: "plate-hx", name: "板式换热器", hint: "板换机组：W03G 控制 + 两侧温度压力采集", owner: "黄大为" },
  // 16
  { slug: "floor-heat", name: "地暖系统", hint: "地暖分集水器：分区温控阀 + W03G 控制器", owner: "黄大为" },
  // 17
  { slug: "sump-pit", name: "集水坑", hint: "地下室集水坑：FQ24 液位控制 + 排水泵联锁", owner: "黄大为" },
];
