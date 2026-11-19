// 方案库索引 · 系统级 › 空调 › 水系统（37 条），照《方案库索引.md》（2026-11-09 用户给的新版，577 行）转成数据，原文数值未改。
// 来源：资料/20261109-产品方案库索引/。seq 是方案序号，和《产品方案库索引.html》《方案库索引_审阅清单_新版.xlsx》一一对应；lines 是新版 md 的原文行号。
// raw 原文指标「N%*M%」；a = N（单项节能比例 %），b = M（该单项占空调用电 %），c = a × b（系统整体节能率 %，推算值，不是实测）。
// 新版 md 比 11-08 的 HTML 只多一处：序号 3「单控水泵已有变频器」下加了 FQ31（原文没写配套原则）。
// 另按原文改正 HTML 的两处误判：13「本地系统」的本地服务器是设备、不是备注；24～26 的「备注」是 HTML 重复了方案名，原文没有。
// go：对应园区哪里（A = A 楼 B1，A2 = A 楼 1～2F，A3 = A 楼 3～4F，D = D 楼，null = 园区暂无）。
// 本文件由脚本生成，改原文请重新生成，不要手改数据。
import source from '../../data/index-tree.json';

export const PLAN_PATH = ["系统级", "空调", "水系统"];
export const PLANS = [
  {
   "seq": 1,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "小投资",
   "name": "单控主机+天气预报",
   "raw": "5%*50%",
   "a": 5.0,
   "b": 50.0,
   "c": 2.5,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    }
   ],
   "notes": [],
   "lines": "8-11",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 2,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "小投资",
   "name": "主机+室内温度计",
   "raw": "10%*50%",
   "a": 10.0,
   "b": 50.0,
   "c": 5.0,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    },
    {
     "name": "4G温湿度",
     "rule": "每个典型房间装一个"
    }
   ],
   "notes": [],
   "lines": "12-17",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 3,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "小投资",
   "name": "单控水泵已有变频器",
   "raw": "10%*30%",
   "a": 10.0,
   "b": 30.0,
   "c": 3.0,
   "devices": [
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    },
    {
     "name": "FQ31",
     "rule": ""
    }
   ],
   "notes": [],
   "lines": "18-23",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 4,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "小投资",
   "name": "主机+已有变频器+室内温度计",
   "raw": "10%*80%",
   "a": 10.0,
   "b": 80.0,
   "c": 8.0,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    },
    {
     "name": "4G温湿度",
     "rule": "每个典型房间装一个"
    },
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    }
   ],
   "notes": [],
   "lines": "25-34",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 5,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "中投资",
   "name": "机房群控系统",
   "raw": "20%*100%",
   "a": 20.0,
   "b": 100.0,
   "c": 20.0,
   "devices": [
    {
     "name": "FQ11",
     "rule": "每个项目每800个点一个"
    },
    {
     "name": "W01P",
     "rule": "每台主机一个"
    },
    {
     "name": "4G温湿度",
     "rule": "每个典型房间装一个"
    },
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    }
   ],
   "notes": [],
   "lines": "36-47",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 6,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "中投资",
   "name": "本地风盘温控器更换4G",
   "raw": "10%*20%",
   "a": 10.0,
   "b": 20.0,
   "c": 2.0,
   "devices": [
    {
     "name": "F18G",
     "rule": "每个原温控器一个"
    }
   ],
   "notes": [],
   "lines": "48-51",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 7,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "中投资",
   "name": "定频增加变频器",
   "raw": "10%*30%",
   "a": 10.0,
   "b": 30.0,
   "c": 3.0,
   "devices": [
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "变频器",
     "rule": "常用水泵对应一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    }
   ],
   "notes": [],
   "lines": "52-59",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 8,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "中投资",
   "name": "集水器分区增加电动阀控制",
   "raw": "5%*50%",
   "a": 5.0,
   "b": 50.0,
   "c": 2.5,
   "devices": [
    {
     "name": "电动阀",
     "rule": "每个分区支管一套"
    },
    {
     "name": "FQ71",
     "rule": "每个阀门一个"
    },
    {
     "name": "温度+变送器",
     "rule": "每个分区支管一套"
    }
   ],
   "notes": [],
   "lines": "60-67",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 9,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "大投资",
   "name": "更换老旧的YE3以下能效水泵",
   "raw": "20%*30%",
   "a": 20.0,
   "b": 30.0,
   "c": 6.0,
   "devices": [
    {
     "name": "高效水泵",
     "rule": "常用水泵对应一个"
    }
   ],
   "notes": [],
   "lines": "69-72",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 10,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "大投资",
   "name": "15年以上机组更换新变频水机产品",
   "raw": "30%*50%",
   "a": 30.0,
   "b": 50.0,
   "c": 15.0,
   "devices": [
    {
     "name": "高效水机",
     "rule": "常用主机对应一个（不用全换）"
    }
   ],
   "notes": [
    "调研之前是否超配，一般可选小一号"
   ],
   "lines": "73-77",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 11,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "大投资",
   "name": "自由冷改造",
   "raw": null,
   "a": null,
   "b": null,
   "c": null,
   "devices": [],
   "notes": [],
   "lines": "78",
   "empty": true,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 12,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "大投资",
   "name": "冰/水蓄冷改造",
   "raw": null,
   "a": null,
   "b": null,
   "c": null,
   "devices": [],
   "notes": [],
   "lines": "79",
   "empty": true,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 13,
   "path": [
    "在机房",
    "水冷机组"
   ],
   "invest": "非节能需求",
   "name": "本地系统",
   "raw": null,
   "a": null,
   "b": null,
   "c": null,
   "devices": [
    {
     "name": "本地服务器",
     "rule": ""
    },
    {
     "name": "公网固定IP",
     "rule": ""
    },
    {
     "name": "本地部署机房群控系统",
     "rule": ""
    }
   ],
   "notes": [
    "所有接线均走有线，不能使用4G免接线"
   ],
   "lines": "81-85",
   "empty": false,
   "go": "A",
   "where": "A 楼 B1 制冷机房"
  },
  {
   "seq": 14,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "小投资",
   "name": "单控主机+天气预报",
   "raw": "5%*50%",
   "a": 5.0,
   "b": 50.0,
   "c": 2.5,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    }
   ],
   "notes": [],
   "lines": "89-92",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 15,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "小投资",
   "name": "主机+室内温度计",
   "raw": "10%*50%",
   "a": 10.0,
   "b": 50.0,
   "c": 5.0,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    },
    {
     "name": "4G温湿度",
     "rule": "每个典型房间装一个"
    }
   ],
   "notes": [],
   "lines": "93-98",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 16,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "小投资",
   "name": "本地风盘温控器更换4G",
   "raw": "10%*20%",
   "a": 10.0,
   "b": 20.0,
   "c": 2.0,
   "devices": [
    {
     "name": "F18G",
     "rule": "每个原温控器一个"
    }
   ],
   "notes": [],
   "lines": "99-102",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 17,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "小投资",
   "name": "单控水泵已有变频器",
   "raw": "10%*30%",
   "a": 10.0,
   "b": 30.0,
   "c": 3.0,
   "devices": [
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    }
   ],
   "notes": [],
   "lines": "103-108",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 18,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "小投资",
   "name": "主机+已有变频器+室内温度计",
   "raw": "10%*80%",
   "a": 10.0,
   "b": 80.0,
   "c": 8.0,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    },
    {
     "name": "4G温湿度",
     "rule": "每个典型房间装一个"
    },
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    }
   ],
   "notes": [],
   "lines": "109-118",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 19,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "小投资",
   "name": "主机+已有变频器+4G风盘温控器",
   "raw": "15%*80%",
   "a": 15.0,
   "b": 80.0,
   "c": 12.0,
   "devices": [
    {
     "name": "W01P",
     "rule": "每台主机一个"
    },
    {
     "name": "F18G",
     "rule": "每个原温控器一个"
    },
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    }
   ],
   "notes": [],
   "lines": "119-128",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 20,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "中投资",
   "name": "定频泵增加变频器",
   "raw": "10%*30%",
   "a": 10.0,
   "b": 30.0,
   "c": 3.0,
   "devices": [
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    },
    {
     "name": "变频柜",
     "rule": "常用水泵对应一个"
    }
   ],
   "notes": [],
   "lines": "130-137",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 21,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "中投资",
   "name": "实现单台机组启停控制，配合电动阀控制关闭多余水路",
   "raw": "5%*50%",
   "a": 5.0,
   "b": 50.0,
   "c": 2.5,
   "devices": [
    {
     "name": "W01P",
     "rule": ""
    },
    {
     "name": "WTEE",
     "rule": ""
    },
    {
     "name": "电动阀",
     "rule": ""
    },
    {
     "name": "变频器",
     "rule": ""
    }
   ],
   "notes": [],
   "lines": "138-143",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 22,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "中投资",
   "name": "蒸发冷改造",
   "raw": "10%*50%",
   "a": 10.0,
   "b": 50.0,
   "c": 5.0,
   "devices": [
    {
     "name": "蒸发冷配套设备",
     "rule": ""
    }
   ],
   "notes": [],
   "lines": "144-146",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 23,
   "path": [
    "在户外",
    "风冷热泵"
   ],
   "invest": "大投资",
   "name": "10年以上定频机组更换新变频水机产品",
   "raw": "30%*50%",
   "a": 30.0,
   "b": 50.0,
   "c": 15.0,
   "devices": [],
   "notes": [
    "常用主机对应一个（不用全换）",
    "调研之前是否超配，一般可选小一号"
   ],
   "lines": "148-151",
   "empty": false,
   "go": "D",
   "where": "D 楼 · 风冷模块类小机房（屋面风冷模块）"
  },
  {
   "seq": 24,
   "path": [
    "在每层",
    "水冷柜机",
    "冷却塔"
   ],
   "invest": "小投资",
   "name": "通过天气预报和冷却回水温度控制风机启停",
   "raw": "20%*10%",
   "a": 20.0,
   "b": 10.0,
   "c": 2.0,
   "devices": [
    {
     "name": "回水温度+变送器",
     "rule": "每个冷却水系统一套"
    },
    {
     "name": "FQ23S",
     "rule": "每台风机一个"
    }
   ],
   "notes": [],
   "lines": "156-161",
   "empty": false,
   "go": null,
   "where": "园区里暂时没有水冷柜机"
  },
  {
   "seq": 25,
   "path": [
    "在每层",
    "水冷柜机",
    "冷却塔"
   ],
   "invest": "小投资",
   "name": "通过室外温湿度和冷却回水温度控制风机启停",
   "raw": "22%*10%",
   "a": 22.0,
   "b": 10.0,
   "c": 2.2,
   "devices": [
    {
     "name": "回水温度+变送器",
     "rule": "每个冷却水系统一套"
    },
    {
     "name": "4G室外温湿度计",
     "rule": "每个项目一套"
    },
    {
     "name": "FQ23S",
     "rule": "每台风机一个"
    }
   ],
   "notes": [],
   "lines": "162-169",
   "empty": false,
   "go": null,
   "where": "园区里暂时没有水冷柜机"
  },
  {
   "seq": 26,
   "path": [
    "在每层",
    "水冷柜机",
    "冷却塔"
   ],
   "invest": "小投资",
   "name": "根据逼近度控制已有变频器",
   "raw": "30%*10%",
   "a": 30.0,
   "b": 10.0,
   "c": 3.0,
   "devices": [
    {
     "name": "回水温度+变送器",
     "rule": "每个冷却水系统一套"
    },
    {
     "name": "FQ24",
     "rule": "每2台风机一个"
    }
   ],
   "notes": [],
   "lines": "170-175",
   "empty": false,
   "go": null,
   "where": "园区里暂时没有水冷柜机"
  },
  {
   "seq": 27,
   "path": [
    "在每层",
    "水冷柜机"
   ],
   "invest": "中投资",
   "name": "定频冷却泵加变频器",
   "raw": "10%*30%",
   "a": 10.0,
   "b": 30.0,
   "c": 3.0,
   "devices": [
    {
     "name": "FQ24",
     "rule": "每2台水泵一个"
    },
    {
     "name": "进回水温度+变送器",
     "rule": "每个水系统一套"
    },
    {
     "name": "变频柜",
     "rule": "常用水泵对应一个"
    }
   ],
   "notes": [],
   "lines": "177-184",
   "empty": false,
   "go": null,
   "where": "园区里暂时没有水冷柜机"
  },
  {
   "seq": 28,
   "path": [
    "在每层",
    "水冷柜机"
   ],
   "invest": "大投资",
   "name": "10年以上定频机组更换新变频水机产品",
   "raw": "30%*50%",
   "a": 30.0,
   "b": 50.0,
   "c": 15.0,
   "devices": [],
   "notes": [
    "主机1台对应一个",
    "调研之前是否超配，一般可选小一号"
   ],
   "lines": "186-189",
   "empty": false,
   "go": null,
   "where": "园区里暂时没有水冷柜机"
  },
  {
   "seq": 29,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "小投资",
   "name": "远程统一管理，启停控制",
   "raw": "5%*20%",
   "a": 5.0,
   "b": 20.0,
   "c": 1.0,
   "devices": [
    {
     "name": "FQ23S",
     "rule": "每1台组空风机一个"
    }
   ],
   "notes": [],
   "lines": "192-195",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 30,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "小投资",
   "name": "根据回风温度控制",
   "raw": "10%*20%",
   "a": 10.0,
   "b": 20.0,
   "c": 2.0,
   "devices": [
    {
     "name": "回风温度+变送器",
     "rule": "每个组空一套"
    },
    {
     "name": "FQ23S",
     "rule": "每1台组空风机一个"
    }
   ],
   "notes": [],
   "lines": "196-201",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 31,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "小投资",
   "name": "远程统一管理，启停控制+典型室内温度计",
   "raw": "5%*20%",
   "a": 5.0,
   "b": 20.0,
   "c": 1.0,
   "devices": [
    {
     "name": "4G温湿度",
     "rule": "每个典型区域装一个"
    }
   ],
   "notes": [],
   "lines": "202-205",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 32,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "中投资",
   "name": "回风温度+比例调节阀",
   "raw": "15%*20%",
   "a": 15.0,
   "b": 20.0,
   "c": 3.0,
   "devices": [
    {
     "name": "比例调节阀",
     "rule": "每个组空一套"
    },
    {
     "name": "回风温度+变送器",
     "rule": "每个组空一套"
    },
    {
     "name": "FQ71",
     "rule": "每个阀门一个"
    }
   ],
   "notes": [],
   "lines": "207-214",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 33,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "中投资",
   "name": "风机变频控制",
   "raw": "20%*20%",
   "a": 20.0,
   "b": 20.0,
   "c": 4.0,
   "devices": [
    {
     "name": "回风温度+变送器",
     "rule": "每个组空一套"
    },
    {
     "name": "FQ24",
     "rule": "每1台风机一个"
    }
   ],
   "notes": [],
   "lines": "215-220",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 34,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "大投资",
   "name": "将风机更换为EC风机，增大全压，可取消原回风机（工厂大风机45kW以上）",
   "raw": "30%*20%",
   "a": 30.0,
   "b": 20.0,
   "c": 6.0,
   "devices": [
    {
     "name": "EC风机",
     "rule": "原风机对位替换"
    },
    {
     "name": "FQ24",
     "rule": "每1台风机一个"
    }
   ],
   "notes": [],
   "lines": "222-227",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 35,
   "path": [
    "在每层",
    "组合式空调器"
   ],
   "invest": "非节能需求",
   "name": "本地边缘控制",
   "raw": null,
   "a": null,
   "b": null,
   "c": null,
   "devices": [
    {
     "name": "回风温度+变送器",
     "rule": "每个组空一套"
    },
    {
     "name": "FQ24",
     "rule": "每1台风机一个"
    },
    {
     "name": "FQ12",
     "rule": "每个项目每200个点一个"
    }
   ],
   "notes": [],
   "lines": "229-235",
   "empty": false,
   "go": "A2",
   "where": "A 楼 1F～2F 组合式空调箱"
  },
  {
   "seq": 36,
   "path": [
    "在每层",
    "风机盘管"
   ],
   "invest": "小投资",
   "name": "更换4G温控器联网统一管理",
   "raw": "10%*10%",
   "a": 10.0,
   "b": 10.0,
   "c": 1.0,
   "devices": [
    {
     "name": "F18G",
     "rule": "每个原温控器一个"
    }
   ],
   "notes": [],
   "lines": "238-241",
   "empty": false,
   "go": "A3",
   "where": "A 楼 3F～4F 客房风机盘管"
  },
  {
   "seq": 37,
   "path": [
    "在每层",
    "风机盘管"
   ],
   "invest": "中投资",
   "name": "接入原BA系统联网型温控器",
   "raw": "10%*10%",
   "a": 10.0,
   "b": 10.0,
   "c": 1.0,
   "devices": [
    {
     "name": "FQ11",
     "rule": "每个原BA一个"
    }
   ],
   "notes": [],
   "lines": "243-246",
   "empty": false,
   "go": "A3",
   "where": "A 楼 3F～4F 客房风机盘管"
  }
].map(plan => {
  const line = ({ 6: 47, 8: 59, 31: 201, 32: 206, 33: 214, 34: 221 })[plan.seq];
  const scheme = source.schemes[line];
  if (!scheme) return plan;
  return { ...plan, raw: scheme.indicator, a: parseFloat(scheme.metric.a), b: scheme.metric.share, c: parseFloat(scheme.metric.c), metric: scheme.metric, devices: scheme.devices.map(([name, rule]) => ({ name, rule })) };
});
