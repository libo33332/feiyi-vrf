const thirdFloor = { position:[6.4,15.3,2.8], target:[2.98,13.45,-2.65], section:13.95, center:[2.98,13.45,-2.65], size:[.75,.85,.95] };
const floorPair = {position:[7.1,18.55,9.8],target:[.6,12.6,-1.45],section:13.95,center:[.2,13.45,-2.4],size:[7.4,1.05,1.5],marker:false};
const building = { view:"overview", center:[2.98,11.7,-2.65], size:[1.4,11,1.2] };

export const STORIES = [
  {
    id:"floor-isolation",mode:1,name:"联动 · 一只总阀控制整层",action:"关闭 3F 进水总阀",focus:floorPair,labels:["v2","terminal20","terminal21"],
    intro:"总阀集中在独立维护间。蓝色供水经总阀后穿墙，再分给使用区的两台风盘。点击观察整层停供。",
    steps:[
      {duration:3.5,state:{floors:[true,true,false,true]},text:"3F 总阀逐渐关闭，两台末端的供水量同步下降。",result:result=>`3F 总阀反馈 ${Math.round(result.actual[2]*100)}% · 两台支路共 ${result.q[2].toFixed(2)} L/s。`},
      {duration:4,text:"总阀关到位，3F 两台末端一起停止供水，蓝色水流消失。",labels:["v2","terminal20","terminal21"]},
      {duration:4,text:"1F、2F、4F 继续运行；右侧可分别开关任意楼层。",focus:building,labels:["f0","f1","f2","f3"]}
    ]
  },
  {
    id:"floor-reopen",mode:1,name:"联动 · 总阀打开后整层恢复",action:"打开 3F 进水总阀",initial:{floors:[true,true,false,true]},focus:floorPair,labels:["v2","terminal20","terminal21"],
    intro:"3F 总支路关闭。重新打开唯一的进水总阀，两台末端同时恢复供水。",
    steps:[
      {duration:3.5,state:{floors:[true,true,true,true]},text:"打开 3F 总阀，流量随实际阀位增加。",result:result=>`总阀反馈 ${Math.round(result.actual[2]*100)}% · 每台末端 ${result.terminalFlow[2][0].toFixed(2)} L/s。`},
      {duration:4,text:"两支路同时出现水流，风盘恢复供冷。"},
      {duration:3,text:"整层供水由一个上游总阀统一控制。"}
    ]
  },
  {
    id:"pressure-reversed",mode:2,name:"排查 · 正负取压反接",action:"模拟 H / L 反接",focus:{...thirdFloor,center:[3.1,13.2,-1.8],size:[1.1,.95,1.3]},labels:["dp2"],
    intro:"水侧变送器两根取压管接错，会误导自动调节。",
    steps:[
      {duration:3,text:"H 接进水总阀下游，L 接末端汇合后的回水；两路分别隔离和排气。"},
      {duration:3,state:{event:"reversed"},text:"3F 出现负压差，判为无效测量，不作为真实负荷。",alarm:true},
      {duration:3,text:"仅 3F 回退调试开度，其余楼层继续控制；现场核对 H / L。",alarm:true}
    ]
  },
  {
    id:"strainer-blocked",mode:1,name:"排查 · 阀位正常但流量不足",action:"模拟 3F 支路堵塞",focus:thirdFloor,labels:["v2","ft2"],
    intro:"低流量需要结合位置反馈判断，不能直接认定阀门故障。",
    steps:[
      {duration:3,text:"阀门指令与位置反馈一致，先记录支路流量。"},
      {duration:3,state:{event:"strainer"},text:"增加支路阻力后流量下降，但阀位仍正常。",alarm:true},
      {duration:3,text:"检查过滤器、隔断阀、气堵和压差；隔离泄压后才能拆洗。",alarm:true}
    ]
  },
  {
    id:"stuck", mode:1, name:"01 · 阀门关不上怎么办", action:"关闭 3F 阀门", focus:thirdFloor, labels:["v2"],
    intro:"观察 3F 阀位与支路水流是否一起变化。",
    steps:[
      { duration:3, state:{event:"stuck",floors:[true,true,false,true]}, text:"3F 已收到关闭指令，等待执行反馈。", labels:["v2"] },
      { duration:4, text:"指针仍在开启位置，支路仍有水流。", labels:["v2","ft2"] },
      { duration:3, text:"阀门未关闭，提示检查执行器和阀体。", labels:["v2","ft2"], alarm:true }
    ]
  },
  {
    id:"pressure", mode:2, name:"02 · 压差变化后自动调节", action:"关闭 2F / 3F 支路", focus:building, labels:["f0","f3"],
    intro:"先看四层运行，再减少中间楼层需求。",
    steps:[
      { duration:2.5, text:"撤销中间两层需求，准备调整各层阀位。" },
      { duration:4, state:{floors:[true,false,false,true]}, text:"中间支路关闭，其余阀门调整开度。", labels:["v0","v3"] },
      { duration:3, text:"核对剩余支路的受控段压差。", labels:["dp0","dp3"], result:result=>result.dp[3]<57?"远端压差仍不足，需复核泵与管网。":"剩余支路压差接近目标，完成调节。" }
    ]
  },
  {
    id:"balance", mode:3, name:"03 · 水力平衡调试", action:"应用调试开度", initial:{mode:1}, focus:building, labels:["f0","f3"],
    intro:"比较近端与远端流量，再应用固定调试开度。",
    steps:[
      { duration:3, state:{mode:1}, text:"先看全开阀门时的流量分配差异。" },
      { duration:4, state:{mode:3}, text:"按调试值收小近端阀门，均衡各层流量。", labels:["v0","v3"] },
      { duration:3, text:"流量已接近，但仍低于设计值，需复核输送能力。", labels:["f0","f3"], alarm:true }
    ]
  }
];
