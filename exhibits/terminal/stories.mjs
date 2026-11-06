const fcu = { view:"fcu", center:[-3.2,9.28,-2.65], size:[1.6,0.65,1.1] };
const ahu = { view:"ahu", center:[.65,1,-2.1], size:[4.6,2.05,1.7] };
const meter = { view:"meter", center:[-6.25,9.37,-2.3], size:[0.85,0.65,1.35] };
const airflow={view:"ahu",position:[10,8.5,24],target:[-.6,3.1,.1],section:6.38,center:[-.6,3.1,.2],size:[13.6,6.2,7.2],marker:false};
const airLabels=["air-outdoor","air-supply","air-return","air-exhaust"];

export const STORIES = [
  {
    id:"air-route",mode:1,name:"风路 · 看清新风与送回排风",action:"播放空气循环与停机",focus:airflow,labels:airLabels,
    intro:"绿进、蓝送、黄回、橙排。风口箭头显示吸入与吹出，四条路径与机组运行同步。",
    steps:[
      {duration:5,text:"室外新风吸入，与部分回风混合；经过过滤和表冷后送入 2F 两间房。",labels:airLabels},
      {duration:5,text:"蓝色送风向下扩散，黄色回风向上吸入；回风分为再循环与室外排风。",labels:airLabels},
      {duration:4,state:{people:20},text:"撤销需求：风机、水阀停止，所有风路箭头停止并熄灭。",labels:airLabels}
    ]
  },
  {
    id:'linkage',mode:1,name:'联动 · 需求到设备响应',action:'启动末端联动',initial:{people:20,sequenceElapsed:0,sequenceRequest:false},focus:airflow,labels:['co2','outdoor'],
    intro:'人数增加后，确认新风、排风、再循环风阀，以及送排风机，再允许水阀供冷。',
    steps:[
      {duration:2,state:{people:150,sequenceElapsed:0,sequenceRequest:true},text:'采集需求，先打开五只风阀。',labels:['co2','outdoor','exhaustDamper'],result:result=>result.linkageText},
      {duration:3,state:{sequenceElapsed:2},text:'等待各风阀到位与送排风机运行证明。',labels:['outdoor','fanProof','exhaustProof'],result:result=>result.linkageText},
      {duration:3,state:{sequenceElapsed:4.2},text:'反馈成立后水阀开启，新风、送风与回排风同时可见。',labels:airLabels,result:result=>result.linkageText}
    ]
  },
  {
    id:'pan-trip',mode:5,name:'保护 · 301 房 接水盘高液位',action:'模拟排水堵塞',initial:{cards:[true,true]},focus:{...fcu,position:[-.85,10.9,-6.4],target:[-3.15,9.3,-2.65],section:9.64},labels:['r0','pan0'],
    intro:'观察浮子动作、风停阀关，以及液位恢复后的联锁保持。',
    steps:[
      {duration:3,state:{event:'condensate',condensateLatched:true},text:'301 房 浮子触发，关闭本房水阀并停风盘；302 房 独立继续运行。',labels:['pan0','r0'],alarm:true,reveal:true},
      {duration:3,state:{event:'drained'},text:'排水恢复，液位降下；联锁仍保持，设备不会自行重启。',labels:['pan0','r0'],alarm:true,reveal:true},
      {duration:3,text:'检查排水后，点击“301 房 液位恢复后 · 复位联锁”恢复。',labels:['pan0'],alarm:true,reveal:true}
    ]
  },
  {
    id:'pan-trip-3f',mode:5,name:'保护 · 302 房 独立溢水联锁',action:'模拟 302 房 排水堵塞',initial:{cards:[true,true]},focus:{...fcu,position:[7.95,11,3.4],target:[3.95,9.25,-2.4],section:9.7,center:[3.75,9.3,-2.5]},labels:['r1','pan1'],
    intro:'302 房 与 301 房 分别检测、保持和复位，故障不会跨房间传播。',
    steps:[
      {duration:3,state:{event:'condensate3'},text:'302 房 高液位触发，本房风停阀关；301 房 正常。',labels:['pan1','r1'],alarm:true},
      {duration:3,state:{event:'drained'},text:'302 房 液位恢复，保护保持，设备不自动重启。',labels:['pan1','r1'],alarm:true},
      {duration:3,text:'检查本房排水后，使用 302 房 独立复位按钮。',labels:['pan1','r1'],alarm:true}
    ]
  },
  {
    id:'exhaust-proof',mode:3,name:'保护 · 排风故障停止送风',action:'模拟排风机故障',focus:airflow,labels:['exhaustProof','fanProof'],
    intro:'送风与排风分别证明运行，避免只送不排。',
    steps:[
      {duration:3,state:{event:'exhaust-fault'},text:'排风运行证明丢失，停止送风与水阀供冷。',labels:['exhaustProof','ahuValve'],alarm:true},
      {duration:4,state:{event:'normal'},text:'故障解除后重新核对风阀与送排风运行证明。',labels:['fanProof','exhaustProof'],result:result=>result.linkageText},
      {duration:4,text:'许可恢复后才重新通风供冷。',labels:airLabels,result:result=>result.linkageText}
    ]
  },
  {
    id:'local-feedback',mode:3,name:'调节 · 组空变频与双压力反馈',action:'观察本地反馈调节',initial:{fanDrive:.35,coilOpening:.15,staticTarget:180},focus:airflow,labels:['staticPressure','supplyTemp','ahu'],
    intro:'柜内变频器调风机，观察两端静压与风量；蓝牙送风温度调水阀。演示目标 180 Pa、16 ℃。',
    steps:[
      {duration:5,state:{fanDrive:.35,coilOpening:.15},text:'初始静压不足、送风偏热，风机加速、水阀增加开度。',labels:['staticPressure','supplyTemp'],result:result=>`静压 ${result.staticPressure.toFixed(0)} / 180 Pa；送风 ${result.supplyTemperature.toFixed(1)} / 16 ℃。`},
      {duration:5,state:{cloud:false,event:'cloud'},text:'断开云端，本地测点与闭环继续工作。',labels:['staticPressure','supplyTemp'],result:result=>`变频 ${result.fanHz.toFixed(1)} Hz / ${result.fanPowerKw.toFixed(2)} kW；水阀 ${Math.round(result.valve*100)}%；本地继续调节。`},
      {duration:4,text:'流线速度、风机旋转与测点读数同步。',labels:['staticPressure','supplyTemp'],result:result=>`稳态约 ${result.staticPressure.toFixed(0)} Pa、${result.supplyTemperature.toFixed(1)} ℃（教学模型）。`}
    ]
  },
  {
    id:'damper-interlock',mode:1,name:'保护 · 风阀不到位',action:'模拟风阀卡住',focus:ahu,labels:['outdoor','ahu'],
    intro:'启动指令与到位反馈分开，缺少许可时不启动风机。',
    steps:[
      {duration:2,state:{event:'damper'},text:'新风阀收到开指令，但没有到位反馈。',labels:['outdoor'],alarm:true},
      {duration:3,text:'风机启动被联锁阻止，水阀保持关闭。',labels:['fanProof','ahuValve'],alarm:true},
      {duration:3,text:'检查执行器、连杆与反馈触点，不能用指令冒充反馈。',labels:['outdoor'],alarm:true}
    ]
  },
  {
    id:"filter", mode:8, name:"08 · 风盘滤网脏堵", action:"模拟滤网积尘", focus:{...fcu,position:[-.85,10.9,-6.4],target:[-3.15,9.3,-2.65],section:9.64}, labels:["r0"],
    intro:"看滤网积尘后，风量与压差如何变化。",
    steps:[
      { duration:3, state:{filter:85,event:"dirty-filter"}, text:"滤网逐渐积尘，送风流线减弱。", reveal:true },
      { duration:4, text:"301 房 风量下降且压差偏离清洁基线，302 房 独立采集。", labels:["filterDp0","out0"], reveal:true },
      { duration:3, text:"多项信号指向 301 房 滤网，提示停机后检查清理。", labels:["filterDp0"], reveal:true, alarm:true }
    ]
  },
  {
    id:"demand", mode:1, name:"01 · 温度 / CO₂ 需求启停", action:"增加房间新风需求", initial:{people:20}, focus:ahu, labels:["ahu"],
    intro:"人数较少时待机，增加人数后观察机组响应。",
    steps:[
      { duration:3, state:{people:150,sequenceElapsed:0,sequenceRequest:true}, text:"温度与 CO₂ 超过演示阈值，先打开新风阀。", labels:["co2"] },
      { duration:4, state:{sequenceElapsed:2},text:"新风阀到位后启风机，确认运行反馈再开水阀。", labels:["ahu"],result:result=>result.linkageText },
      { duration:3, state:{sequenceElapsed:4.2},text:"机组已运行，还需独立确认新风通路。", labels:["outdoor"] }
    ]
  },
  {
    id:"contact", mode:2, name:"02 · 温控器干接点启停", action:"触发温控需求", initial:{people:20}, focus:ahu, labels:["ahu"],
    intro:"通过温控器接点提出运行需求。",
    steps:[
      { duration:3, state:{people:130,sequenceElapsed:0,sequenceRequest:true}, text:"温控器接点闭合，发出机组启动请求。", labels:["f18lobby"] },
      { duration:4, state:{sequenceElapsed:2},text:"本地联锁允许后，风机与水阀响应。", labels:["ahu"] },
      { duration:3, state:{sequenceElapsed:4.2},text:"已确认运行反馈，温控器完成启停控制。", labels:["ahu"] }
    ]
  },
  {
    id:"cloud", mode:3, name:"03 · 断网后本地继续运行", action:"断开云端连接", focus:ahu, labels:["ahu"],
    intro:"观察断网是否影响本地机组控制。",
    steps:[
      { duration:3, state:{cloud:false,event:"cloud"}, text:"云端连接中断，本地控制仍保留。" },
      { duration:4, text:"风机持续运行，水阀保持本地调节。" },
      { duration:3, text:"断网影响远程监视，本地运行继续。" }
    ]
  },
  {
    id:"schedule", mode:4, name:"04 · 定时供电", action:"进入营业时段", initial:{hour:7}, focus:fcu, labels:["r0"],
    intro:"演示 08:00–23:00 的供电许可。",
    steps:[
      { duration:3, text:"当前 07:00，时段外，风盘没有供电许可。" },
      { duration:4, state:{hour:8}, text:"到达 08:00，供电许可开启，风盘运行。" },
      { duration:3, state:{hour:23}, text:"到达 23:00，供电许可撤销，风盘停止。" }
    ]
  },
  {
    id:"card", mode:5, name:"05 · 门卡联动风盘与水阀", action:"拔出 301 房 门卡", focus:fcu, labels:["r0"],
    intro:"拔卡后等待延时，再观察风机和水阀。",
    steps:[
      { duration:3, text:"门卡拔出，进入延时等待（演示压缩为 3 秒）。", cardRemoved:true },
      { duration:4, state:{cards:[false,true]}, text:"延时结束，301 房 风机停转，水阀关闭。", cardRemoved:true },
      { duration:3, text:"301 房 停供，302 房 保持独立运行。", cardRemoved:true }
    ]
  },
  {
    id:"runtime", mode:6, name:"06 · 时间型计费", action:"演示 1 小时运行", initial:{hours:0}, focus:fcu, labels:["r0"],
    intro:"以已确认的风机运行反馈作为时长依据。",
    steps:[
      { duration:3, text:"确认风机运行反馈，开始时长演算。" },
      { duration:4, state:{hours:0.5}, text:"假设持续运行半小时，按 2.50 元/h 演算 1.25 元。" },
      { duration:3, state:{hours:1}, text:"假设连续运行 1 小时，示例费用 2.50 元；这是假设工况演算。" }
    ]
  },
  {
    id:"energy",mode:7,name:"07 · 冷量计费输入检查",action:"检查计量输入",initial:{hours:1},focus:meter,labels:["ts0","tr0"],
    intro:"温度对保留，流量计已移除。冷量计费必须等待完整计量链。",
    steps:[
      {duration:3,text:"读取供回水温度，但温差本身不能换算冷量。",labels:["ts0","tr0"]},
      {duration:4,text:"未安装流量计，缺少计量输入，暂停冷量计费。",result:r=>r.energyFees.every(v=>v===null)?"冷量费用：暂停计费":"演示计算"},
      {duration:3,text:"柜内普通电表用于电量采集；电量与冷量分别处理。"}
    ]
  }
];
