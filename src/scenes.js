// 8 个场景的顺序（与矩阵一致），全屏页左右箭头按这个顺序切换
export const SCENES = [
  { slug: "new-build", name: "新建项目群控", hint: "水冷主机机房 + 多联机 / 分体机 / 风管机 / 风盘末端 + 能源计量" },
  { slug: "air-cooled", name: "风冷模块类小机房", hint: "屋面风冷模块 + B1 水泵 + 三层客房" },
  { slug: "pumps", name: "水泵控制", hint: "B1 冷冻水泵房：三台泵、变频器、温差 / 压差传感器" },
  { slug: "tower", name: "冷却塔控制", hint: "屋面三台冷却塔 + B1 水冷主机 + 两层风机盘管" },
  { slug: "terminal", name: "末端控制", hint: "组合式空调箱 + 客房风机盘管：门卡、计费、脏堵检测" },
  { slug: "valves", name: "阀门控制", hint: "管井里的分层电动阀：执行检测、压差平衡、水力平衡" },
  { slug: "dx", name: "直膨机控制", hint: "屋面风管机外机 + 各层吊顶风管机" },
  { slug: "efficiency", name: "能效检测", hint: "既有机房非侵入式加装：电压、电流、温度、热量" },
];
