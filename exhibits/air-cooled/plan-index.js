// 方案库索引 · 03 风冷模块类小机房（「空调 › 水系统 › 在户外 › 风冷热泵」9 条，2026-11-12 01-1 窗口照 data/index-tree.json 生成，原文数值未改；11-12 W01L 改 W01P、带 W01P 的条加 30W开关电源，照 main ede3f16 同步）。
// seq 就是网址里的 lib=N（首页方案库打开 exhibits/air-cooled/?lib=N）；line 是原文《方案库索引.md》行号（data/index-tree.json 的 schemes 键）。
// raw 原文指标「N%*M%」；a = N（这一条自己省 %），b = M（占空调用电 %），c = a × b（空调用电省 %，推算值，不是实测）。
// 做全了的条在 lib-ac.js 的 PLAN_FILES 里有方案文件；没有方案文件的条只出文字卡。
export const PLAN_PATH = ["系统级", "空调", "水系统"];
export const PLANS = [
 {
  "seq": 1,
  "line": 88,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "小投资",
  "name": "单控主机+天气预报",
  "raw": "5%*50%",
  "a": 5,
  "b": 50,
  "c": 2.5,
  "devices": [
   {
    "name": "W01P",
    "rule": "每台主机一个"
   },
   {
    "name": "30W开关电源",
    "rule": "每台主机一个"
   }
  ],
  "notes": [],
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 2,
  "line": 92,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "小投资",
  "name": "主机+室内温度计",
  "raw": "10%*50%",
  "a": 10,
  "b": 50,
  "c": 5,
  "devices": [
   {
    "name": "W01P",
    "rule": "每台主机一个"
   },
   {
    "name": "30W开关电源",
    "rule": "每台主机一个"
   },
   {
    "name": "4G温湿度",
    "rule": "每个典型房间装一个"
   }
  ],
  "notes": [],
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 3,
  "line": 98,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "小投资",
  "name": "本地风盘温控器更换4G",
  "raw": "10%*20%",
  "a": 10,
  "b": 20,
  "c": 2,
  "devices": [
   {
    "name": "F18G",
    "rule": "每个原温控器一个"
   }
  ],
  "notes": [],
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 4,
  "line": 102,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "小投资",
  "name": "单控水泵已有变频器",
  "raw": "10%*30%",
  "a": 10,
  "b": 30,
  "c": 3,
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
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 5,
  "line": 108,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "小投资",
  "name": "主机+已有变频器+室内温度计",
  "raw": "10%*80%",
  "a": 10,
  "b": 80,
  "c": 8,
  "devices": [
   {
    "name": "W01P",
    "rule": "每台主机一个"
   },
   {
    "name": "30W开关电源",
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
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 6,
  "line": 118,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "小投资",
  "name": "主机+已有变频器+4G风盘温控器",
  "raw": "15%*80%",
  "a": 15,
  "b": 80,
  "c": 12,
  "devices": [
   {
    "name": "W01P",
    "rule": "每台主机一个"
   },
   {
    "name": "30W开关电源",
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
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 7,
  "line": 129,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "中投资",
  "name": "定频泵增加变频器",
  "raw": "10%*30%",
  "a": 10,
  "b": 30,
  "c": 3,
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
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 8,
  "line": 137,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "中投资",
  "name": "实现单台机组启停控制，配合电动阀控制关闭多余水路",
  "raw": "5%*50%",
  "a": 5,
  "b": 50,
  "c": 2.5,
  "devices": [
   {
    "name": "W01P(每个系统一个）",
    "rule": ""
   },
   {
    "name": "30W开关电源（每个系统一个）",
    "rule": ""
   },
   {
    "name": "WTEE（每台一个）",
    "rule": ""
   },
   {
    "name": "电动阀（每台一个）",
    "rule": ""
   },
   {
    "name": "变频器（常用水泵一个）",
    "rule": ""
   }
  ],
  "notes": [],
  "empty": false,
  "where": "屋面风冷模块机房"
 },
 {
  "seq": 9,
  "line": 147,
  "path": [
   "在户外",
   "风冷热泵"
  ],
  "invest": "大投资",
  "name": "10年以上定频机组更换新变频水机产品",
  "raw": "30%*50%",
  "a": 30,
  "b": 50,
  "c": 15,
  "devices": [],
  "notes": [
   "常用主机对应一个（不用全换）",
   "调研之前是否超配，一般可选小一号"
  ],
  "empty": false,
  "where": "屋面风冷模块机房"
 }
];
