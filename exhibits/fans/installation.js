import {installGuide} from "./installation-ui.js";

export function installTerminalGuide(exhibit,{architecture,ahu,rooms,zones,ahuAccess,maintenanceRooms,ahuRoom}){
 const activate=(air=false)=>{document.body.dataset.buildingView=air?"air":"rooms";architecture.setInteriorCutaway(!air);architecture.backWall.visible=false;architecture.leftWall.visible=false;ahuRoom.setCutaway(true);maintenanceRooms.forEach(room=>room.setCutaway(false));ahu.detail.xray(air);ahuAccess.visible=false;zones.forEach(shape=>shape.visible=false);rooms.forEach(({f})=>{f.detail.xray(false);f.ceiling.visible=true;});};
 const item=(short,code,at,xy,detail,extra={})=>({short,title:short,code,at,tagAt:[at[0],at[1]+.25,at[2]],xy,screens:[],detail,...extra});
 const airItems=[
  item("组空进出静压","PT-IN / OUT",[3.06,1.34,-1.72],[65,42],"组空进出风侧各一只压力传感器，以相同参考压力求机组压差；风量由独立风量测站采集。",{assembly:"static-pressure",screens:["inletPressure","outletPressure","unitPressureDifference"]}),
  item("盘管供回水温","TT-AHU-S / R",[.1,1.2,-1.44],[190,42],"盘管供水接口和回水接口各一支温度探头，共两支；设置温度套管，保温外留拆装空间。",{assembly:"immersion",screens:["ahuSupplyWater","ahuReturnWater"]}),
  item("送回风温度","BT-SA / RA",[.25,6.25,2.35],[315,42],"主管送风和回风各一只蓝牙温度测点；用于温度反馈，未在柜内设置独立蓝牙接收器，最终无线接入协议需匹配。",{assembly:"wireless-duct",screens:["supplyTemp","returnTemp"]}),
  item("需求与保护","CO₂ / DPS-FAN",[1.05,4.65,.4],[190,150],"CO₂ 提出新风需求；五只风阀到位和送排风各自运行证明成立后再允许水阀开启。",{screens:["co2","fanProof","exhaustProof"]}),
  item("群控与变频","FQ11 / FQ71A / VFD",[-7.78,1.3,.6],[65,238],"左侧控制柜含 FQ11 主机、群控模块 FQ71A、FQ24/31/32/22/23、1 台组空变频器、空开、电源、电表和端子。模块能力及协议按最终选型复核。",{screens:["fq12","vfd"]})
 ];
 const views=[
  {floor:0,id:"air",name:"1F 组空",camera:[10,8.5,24],target:[-.6,3.1,.1],section:6.38,initialItem:0,activate(){activate(true);},subtitle:"1F 组空 → 左侧管井 → 2F 两房；送回风立管分开，控制柜保留在侧墙干区。",items:airItems,links:[],checks:["送回风立管均位于左侧管井，经独立预留洞穿楼板，周边封堵。","进出风阀、静压测点与供回水温度探头分别安装。","按风阀到位 → 风机证明 → 水阀许可逐项调试。"],inventory:"AHU 1；风阀 5；AHU 水阀 1；组空 VFD 1；水温探头 2；蓝牙风管温度 2；机组进出静压 2；主管静压 1；送排风压差证明 2；新排风量测站 2；CO₂ 1。"},
  {floor:3.3,id:"room-2",name:"2F 送回风口",camera:[8,9.2,12],target:[.8,5.4,.7],section:6.38,activate(){activate(true);},subtitle:"两房均由 1F 组空供风，本层没有风机盘管及风盘水支路。",items:[
    item("201 送入房间","BT-SA-201",[-1.17,5.79,-.12],[65,42],"小型蓝牙温度探头固定在送风口边框，不阻挡叶片和气流。",{assembly:"wireless-duct",screens:["supplyTemp"]}),
    item("201 回至组空","BT-RA-201",[.03,5.45,1.53],[190,42],"回风口边框安装蓝牙温度探头，测量离开房间的回风。",{assembly:"wireless-duct",screens:["returnTemp"]}),
    item("202 送入房间","BT-SA-202",[3.48,5.79,-.12],[315,42],"第二间房的送风测点独立编号。",{assembly:"wireless-duct",screens:["supplyTemp"]}),
    item("202 回至组空","BT-RA-202",[4.83,5.45,1.53],[190,150],"第二间房的回风测点独立编号；核对送回风方向。",{assembly:"wireless-duct",screens:["returnTemp"]})
  ],links:[],checks:["共两送两回风口，各安装一只小型探头。","气流箭头：送入房间、回至组空。","本层不再出现风盘、水阀和流量计。"],inventory:"2F：送风口 2、回风口 2、风口蓝牙温度 4；侧墙 CO₂ 1、温控器 1；配电箱 1（4G 开关、普通电表）。风盘 0。"},
  {floor:6.6,id:"room-3",name:"3F 两房风盘",camera:[-14,17,17],target:[-.5,8.4,-.3],section:9.68,activate(){activate();},subtitle:"301 / 302 各一台风盘；室内使用侧与左侧维护区分开。",items:[
    item("旋转温湿度探头","TH-301 / 302",[-4.1,7.78,.05],[65,42],"两间房侧墙各一只通用旋转温湿度探头。插座供电，铰接探头可调整朝向；避免送风直吹，型号后续替换。",{assembly:"socket",screens:["roomEnvironment0","roomEnvironment1"]}),
    item("天花人在检测","PIR-301 / 302",[-3.2,9.555,.25],[190,42],"两间房天花板各一只人在传感器，替代原风盘旁蓝牙温度计。有人、门卡和温控需求共同决定本房风机与水阀。",{screens:["occupancy0","occupancy1"]}),
    item("滤网与风速","DPT / AV",[-3.81,9.39,-2.68],[315,42],"每台风盘各一只滤网差压传感器、一只风速探头。差压按相同风量基线比较；没有出风温度传感器时不冒充实测。",{assembly:"pressure",screens:["filterDp0","airVelocity0"]}),
    item("风盘溢水保护","LS-HH-301 / 302",[-2.75,9.29,-2.345],[315,150],"每台风盘接水盘各一只高液位开关；本房故障只关闭本房水阀、停本房风盘，液位恢复后人工复位。",{assembly:"float",screens:["pan0","pan1"]}),
    item("维护区水阀与水温","CV / TT-S / TT-R",[-5.55,9.2,-1.9],[190,150],"左侧设备间设两套独立阀组，供回水温度每房各一支。流量计已移除，温差不能独立计算冷量；暂停冷量计费。",{assembly:"actuator",screens:["ts0","tr0"]}),
    item("配电与普通电表","DB-3F",[-7.78,7.95,.6],[65,238],"普通电表替代 E90A；柜内不配置独立蓝牙接收器。空开、电源、4G 开关、普通电表及端子有序分区，测控保护常供电。",{})
  ],links:[],checks:["天花人体、侧墙温湿度与风盘保护各自编号。","两房水阀位于左侧维护区，供回水测点各两支。","缺少流量计时，冷量费用保持暂停。"],inventory:"3F 合计：FCU 2、F18G 2、门卡 2、旋转温湿度 2、人在传感器 2、滤网差压 2、风速 2、溢水开关 2、电动水阀 2、供回水温度 4、配电箱 1、4G 开关 1、普通电表 1；流量计 0、风盘旁蓝牙温度 0、柜内蓝牙接收器 0。"}
 ];
 installGuide(exhibit,{title:"风机控制系统 · 安装与测点",views,onClose(){activate(true);exhibit.setSection(6.38);exhibit.setView([10,8.5,24],[-.6,3.1,.1]);}});
}
