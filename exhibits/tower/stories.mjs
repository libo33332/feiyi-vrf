const roof = { view: "roof", center: [-1, 12.6, -1.4], size: [7.9, 3.1, 2.5] };

export const STORIES = [
  {
    id:"water-temperature",mode:1,name:"表格 ① · 温湿度 + 水温启停",action:"播放水温反馈启停",initial:{dry:30,humidity:65,waterFeedback:30,driveHz:null},focus:roof,labels:["wb","tin","tout","t0","t1","t2"],
    intro:"室外温湿度用于计算湿球与目标；回塔水温反馈决定风机投入级数，出塔阀前温度独立显示。数值均为模拟。",
    steps:[
      {duration:4,text:"水温低于目标，风机停转，水路保持可用。"},
      {duration:6,state:{waterFeedback:35.5},text:"模拟回水变热，按温差投入风机，水流与风机状态分开显示。"},
      {duration:6,state:{waterFeedback:30},text:"水温回落，风机停止；并不关闭冷却水支路。"}
    ]
  },
  {
    id:"forecast",mode:2,name:"表格 ② · 天气预报 + 水温",action:"播放天气预报前馈",initial:{dry:30,humidity:65,waterFeedback:34,forecastDry:30,driveHz:null},focus:roof,labels:["fc","tin","tout","t0","t1","t2"],
    intro:"当前天气不变，只改变假设的 1 小时后预报；现场水温反馈始终保留。未连接真实气象服务。",
    steps:[
      {duration:5,text:"当前预报与实测环境相同，按水温误差投入风机。"},
      {duration:6,state:{forecastDry:38},text:"预报转热，前馈下调出塔目标并增加风机投入。",result:result=>`预报湿球 ${result.forecastWet.toFixed(1)} ℃ · 目标 ${result.target.toFixed(1)} ℃ · 风机 ${result.fanCount} 台。`},
      {duration:6,state:{waterFeedback:30},text:"模拟水温已降至目标以下，即使预报仍热也停止风机，避免盲目预冷。"}
    ]
  },
  {
    id: "whole-plant", mode: 4, name: "01 · 房间需求 → 泵塔降频", action: "让 2F 需求减少", initial: { load: 90, dispatch: "parallel" }, focus: roof, labels: ["t0", "t1", "t2"],
    intro: "房间少用冷，泵塔跟着降速。看风机、功率条与水流一起变化。",
    steps: [
      { duration: 7, focus: { view: "terminals", center: [-1.7,8.9,-1.0], size: [14.5,3.1,6.7] }, labels: ["room0", "room1"], state: { rooms: [true, false] }, text: "2F 温控器关机：支管关阀、风盘停风；1F 继续供冷。" },
      { duration: 7, focus: { view: "plant", center: [0, 1.1, 0], size: [8, 3, 5] }, labels: ["plantDemand", "chilledPump"], text: "FQ11 汇总需求，主机减载、冷冻泵降速；云端断开也可执行。" },
      { duration: 7, focus: roof, labels: ["t0", "t1", "t2"], text: "三塔保持通水，风机共同降频。", result: result => `塔群降至 ${Math.round(result.speeds[0] * 50)} Hz，风机输入合计 ${result.totalFanInputKw.toFixed(2)} kW（仿真）。` }
    ]
  },
  {
    id: "weather-response", mode: 3, name: "02 · 环境变凉 → 风机降频", action: "模拟室外变凉", initial: { dry: 35, humidity: 75, load: 70 }, focus: roof, labels: ["t0", "t1", "t2"],
    intro: "负荷保持不变，用环境变化观察连续变频；箭头仍表示水在流动。",
    steps: [
      { duration: 6, text: "初始天气较热：三塔变频运行，查看每台输入功率与状态色。" },
      { duration: 7, state: { dry: 24, humidity: 45 }, text: "湿球温度下降，风机频率逐渐降低；转速环与功率条同步收缩。" },
      { duration: 6, text: "水路保持通水，风机低速运行。", result: result => `湿球约 ${result.wet.toFixed(1)} ℃；三塔反馈约 ${Math.round(result.speeds[0] * 50)} Hz，绿色表示低速。` }
    ]
  },
  {
    id: "local-control", mode: 3, name: "03 · 柜门按钮 → 逐塔响应", action: "演示 CT-01 手动变频", focus: { position: [7.5,12.8,7.6], target: [5.35,12.05,2.7], center: [5.35,12.05,2.7], size: [1.55, 1.45, .55] }, labels: [],
    intro: "防水外门打开后，可点内门旋钮、绿启动和红停止；手动频率在详情里调整。",
    steps: [
      { duration: 6, state: { towerModes: ["hand", "auto", "auto"], manualRuns: [true, false, false], manualHz: [25, 35, 35] }, text: "CT-01 手动 25 Hz，另外两台继续自动；每台功率独立显示。" },
      { duration: 6, state: { manualHz: [45, 35, 35] }, text: "将 CT-01 调到 45 Hz：变频器屏幕、叶轮和功率条同步变化。" },
      { duration: 6, state: { manualRuns: [false, false, false] }, text: "停止 CT-01 风机，保持水路；手动仍服从液位与水流联锁。" }
    ]
  }
];
