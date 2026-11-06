import { installConstruction } from "./construction.js";
import { installDiagnostic } from "./diagnostic.js";
import { buildValvePlant, installValveTypePanel } from "./plant-valves.js";
import { installBuildingViews } from "./architecture.js";
import { createExhibit, ease } from "./kit/exhibit-kit.js";
import { M as MAT, SUP, RET, DRAIN, CABLE, building, pump, ceilingFcu, officeDesk, valveBody, actuator, pipeSensor, tee, pipe, label, THREE, box, cyl, mat } from "./kit/equipment.js";
import { INITIAL, solve, advanceControl, FLOOR_BRANCH } from "./model.mjs";
import {HYDRONIC_FLOORS,HYDRONIC_BRANCHES} from "./hydronic-layout.mjs";
import {PLANT_LAYOUT} from './plant-layout.mjs';
import {installPlantDrives} from './plant-drives.js';
import { installFloorControl } from "./floor-control.js";
import { reviewPanel, manualValve, strainer, zone, staticLine, nodeLabel } from "./engineering.js";
import "./engineering.css";
import "./presentation.css";
import { STORIES } from "./stories.mjs";
import { installEquipmentInspector } from "./kit/equipment-inspector.js";
import { fitCabinet, cabinetAccess } from "./kit/cabinet-fitout.js";
import { sensorAsset, signalCable } from "./kit/sensors.js";
import { installValveGuide } from "./installation.js";
import { createMaintenanceRoom } from "./maintenance-room.js";

const MODES = [
  {id:1,name:"开关控制，自带执行检测，AI 预警分析",short:"执行核对 · 异常分析",targets:["B","E"],products:["FQ71A","FQ31","FQ32","FQ22","FQ23","压力传感器"],rule:"按占用需求开关阀门，结合位置反馈提示执行异常，模型估算流量辅助讲解；不单凭压差判为卡滞。"},
  {id:2,name:"压差平衡",short:"压差调节 · 通用原理",targets:["B","D","F"],products:["FQ71A","FQ31","FQ32","FQ22","FQ23","压力传感器"],rule:"H 取自楼层进水总阀下游，L 取自末端汇合后的回水管，测量两台风盘受控段压差。25–75 kPa 为可调教学目标；FQ71A 连续调节能力待核。"},
  {id:3,name:"水力平衡调节",short:"水力平衡 · 调试开度",targets:["B","D","F"],products:["FQ71A","FQ31","FQ32","FQ22","FQ23","温度传感器"],rule:"保留按全开负荷调试的固定开度，以各层流量比检查平衡；温差只作辅助。电动总阀全开，回水电动调节阀保持调试开度，避免两个闭环同时调节。"}
];
const X = createExhibit({
  modes:MODES,state:structuredClone(INITIAL),
  view:{pos:[34,24,42],target:[-0.4,8.6,-0.6]},
  inputs:[],
  legend:["供水","回水",["H 正压管","#cf6e46"],["L 负压管","#4388b6"],["检修范围","#d59a39"]],
  solve
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = HYDRONIC_FLOORS;
const architecture=building(world, { floors: FLOORS.map((y) => ({ y })), roof: 17.45 });
[["B1 · 水泵房", 0], ...FLOORS.map((y, i) => [`${i + 1}F · 两间客房`, y])].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
const maintenanceRooms=FLOORS.map((floor,index)=>createMaintenanceRoom(world,{floor,left:FLOOR_BRANCH.maintenanceLeft,name:`${index+1}F 管道维护间`,occupied:"办公使用区",ports:[{height:FLOOR_BRANCH.supplyHeight,depth:-2.8},{height:FLOOR_BRANCH.returnHeight,depth:-1.9},{height:2.95,depth:-2.89,radius:.08}]}));
const R = 0.07, RB = 0.036;

const plant=buildValvePlant(X,17.45);



// ---------- 各层：两台风机盘管、支管、电动阀、传感器 ----------
const FCUS = [];
const VALVES = [];
const valveBodies = [];
const actuatorGroups=[];
FLOORS.forEach((y, i) => {
  const RS=[HYDRONIC_BRANCHES[i].supplyEnd[0],-2.8],RR=[HYDRONIC_BRANCHES[i].returnStart[0],-1.9];

  const fcus = FLOOR_BRANCH.fcuXs.map((x) => {
    const f = ceilingFcu(world, [x, y, -2.45]);
    f.air = airFlow(f.outlet);
    return f;
  });
  FCUS.push(fcus);
  for(const [room,x] of [-8.77,-3.48].entries()){
    const panel=piece("F18G");panel.name="F18G-"+(i+1)+"0"+(room+1);panel.position.set(x,y+1.35,.4);panel.rotation.y=Math.PI/2;panel.userData.permanent=true;
    panel.add(X.product("F18G",1.6));
    tag(panel,`F18G · ${i+1}0${room+1} 房间温控`,[0,.30,0],"tag tag-near");
  }
  const ys = y + FLOOR_BRANCH.supplyHeight, yr = y + FLOOR_BRANCH.returnHeight;
  fcus.forEach((f,terminalIndex) => {
    tag(world,`FCU-${i+1}0${terminalIndex+1} <b data-screen="terminal${i}${terminalIndex}"></b>`,[FLOOR_BRANCH.fcuXs[terminalIndex],y+2.05,-1.4],"tag tag-terminal");
    pipe(world, [f.supPort, [f.supPort[0] + 0.18, ys, f.supPort[2]], [f.supPort[0] + 0.18, ys, RS[1]]].reverse(), 0.022, SUP, { circuit: `f${i}` });
    const returnTap=terminalIndex===1?0:f.retPort[0]+.3;
    const returnRoute=terminalIndex===1?[f.retPort,[f.retPort[0]+.3,f.retPort[1],f.retPort[2]],[f.retPort[0]+.3,yr-.24,f.retPort[2]],[f.retPort[0]+.3,yr-.24,RR[1]],[returnTap,yr-.24,RR[1]],[returnTap,yr,RR[1]]]:[f.retPort,[returnTap,yr,f.retPort[2]],[returnTap,yr,RR[1]]];
    pipe(world,returnRoute,0.022,RET,{circuit:`f${i}`});
  });
  pipe(world, [[RS[0], ys, RS[1]], [FLOOR_BRANCH.taps[0], ys, RS[1]]], RB, SUP, { circuit: `f${i}`,gaps:[{at:[FLOOR_BRANCH.isolationX,ys,RS[1]],length:.429},{at:[FLOOR_BRANCH.strainerX,ys,RS[1]],length:.405},{at:[FLOOR_BRANCH.valveX,ys,RS[1]],length:.43}] });
  pipe(world, [[FLOOR_BRANCH.fcuXs[0]+.85, yr, RR[1]], [RR[0], yr, RR[1]]], RB, RET, { circuit: `f${i}`,gaps:[{at:[2.55,yr,RR[1]],length:.429},{at:[3.85,yr,RR[1]],length:.429}] });

  const top = valveBody(world, [FLOOR_BRANCH.valveX, ys, RS[1]], { along: "x", r: RB, length: .43 });
  valveBodies.push(top.detail);
  const a = actuator(world, top);
  const g = a.g;
  VALVES.push(a.pointer);
  actuatorGroups.push(g);
  g.userData.tag = tag(g, `V-${i+1} · ${i+1}F 进水总阀 <b data-screen="v${i}"></b>`, [0, 0.35, 0.1],"tag tag-main");
  focusable(g, { dir: [1, 0.5, 0.9], dist: 1.4, tag: g.userData.tag });
  // 楼层流量牌
  const ft = tag(world, `${i + 1}F <b data-screen="f${i}"></b>`, [-.3, y + 1.6, -1.0], "tag tag-main");
  FCUS[i].tag = ft;
  for (const [horizontal,height,depth] of [[FLOOR_BRANCH.pressureHighX,ys,RS[1]],[3.03,yr,RR[1]]]) {
    cyl(world,.007,.06,[horizontal,height,depth+.05],mat("#b9a67a"),{axis:"z",segments:12});
    cyl(world,.012,.018,[horizontal,height,depth+.088],mat("#a59872"),{axis:"z",segments:6});
  }
  const differential=new THREE.Group();
  differential.position.set(FLOOR_BRANCH.valveX+.23,ys+.29,-2.63);world.add(differential);
  staticLine(world,[[FLOOR_BRANCH.valveX+.07,ys+.18,-2.75],[FLOOR_BRANCH.valveX+.23,ys+.18,-2.75],[FLOOR_BRANCH.valveX+.23,ys+.18,-2.63],[FLOOR_BRANCH.valveX+.23,ys+.2425,-2.63]],"#74888d",.009);
  box(differential,[.18,.095,.09],[0,0,0],mat("#467b78",{metal:.3,rough:.45}));
  box(differential,[.11,.045,.006],[0,.005,.049],mat("#233f45"));
  for(const side of [-1,1])cyl(differential,.012,.04,[side*.055,-.06,0],mat("#b8aa80"),{segments:12});
  tag(differential,`ΔP-${i+1} · 阀载压差 <b data-screen="dp${i}"></b>`,[.36,.05,.28],"tag tag-near tag-node");
  focusable(differential,{dir:[1,.5,1],dist:1.1});
  signalCable(world,[[FLOOR_BRANCH.pressureHighX,ys,-2.71],[FLOOR_BRANCH.pressureHighX,ys+.16,-2.71],[2.925,ys+.16,-2.63],[3.155,ys+.23,-2.63]],"#cf6e46",.004);
  signalCable(world,[[3.03,yr,-1.81],[3.18,yr,-1.81],[3.18,ys+.14,-2.5],[3.035,ys+.14,-2.5],[3.265,ys+.23,-2.63]],"#4388b6",.004);
  const temperature=sensorAsset(world,"immersion",[2.86,yr+RB,-1.9]);
  tag(temperature.group,`TT-R${i+1} · 回水温度 <b data-screen="tr${i}"></b>`,[-.25,.12,.3],"tag tag-near tag-node");
  focusable(temperature.group,{dir:[1,.5,1],dist:.9});
  const supplyTemperature=sensorAsset(world,"immersion",[FLOOR_BRANCH.supplyTemperatureX,ys+RB,-2.8]);
  tag(supplyTemperature.group,`TT-S${i+1} · 供水温度 <b data-screen="ts${i}"></b>`,[-.55,.48,-.1],"tag tag-near tag-node");
  focusable(supplyTemperature.group,{dir:[1,.5,1],dist:.9});
  signalCable(world,[[FLOOR_BRANCH.supplyTemperatureX+.07,ys+.085,-2.8],[FLOOR_BRANCH.supplyTemperatureX+.07,y+2.95,-2.9],[4.6,y+2.95,-2.9]]);
  signalCable(world,[[2.93,yr+.085,-1.9],[2.93,yr+.16,-2.15],[3.4,yr+.16,-2.9],[4.6,y+2.95,-2.9]]);
  signalCable(world,[[4.6,yr-.34,-2.9],[4.6,y+2.95,-2.9],[5.35,y+2.95,-2.9],[6.05,y+2.95,2.7],[6.05,y+1.8,2.7],[5.55,y+1.8,2.55],[5.55,y+1.75,2.55]]);
});

// ---------- B1 控制柜 ----------
const CAB = cabinet({ ...PLANT_LAYOUT.cabinet,plate:["水机主备群控","飞奕变频控制柜"], fly:true, fitout:true });
const plantInterior=fitCabinet(CAB,"valves");
installPlantDrives(X,CAB,plantInterior);
FLOORS.forEach(floor=>signalCable(world,[[4.6,floor+2.95,-2.66],[FLOOR_BRANCH.valveX,floor+2.95,-2.66],[FLOOR_BRANCH.valveX,floor+2.82,-2.8]],"#35484e",.008));
label(world, "通讯线（RS485 / HBS）", [4.6, 2.0, -2.66], "tag tag-dim");

// ---------- 动画 ----------
const open = VALVES.map(() => 1);
onFrame((dt, r, st, transitionDt) => {
  VALVES.forEach((pointer, index) => {
    open[index] = st.mode===3?Number(st.floors[index]):r.actual[index];
    pointer.rotation.y = (1 - open[index]) * Math.PI / 2;
    valveBodies[index].parts.forEach(part => { if (part.userData.role === "disc") part.rotation.y = open[index] * Math.PI / 2; });
  });
  FCUS.forEach((fcus, i) => {
    const on = r.terminalCooling[i];
    fcus.forEach((f) => (f.air(dt, on && r.cap[i] > 0.05), f.detail.spin(dt,on), (f.led.material.emissiveIntensity = on ? 2 : 0)));
    const el = fcus.tag.element;
    el.classList.toggle("tag-alarm", (st.floors[i] && (r.ratio[i] < 0.8 || r.ratio[i] > 1.2)) || (r.alarm && i === 2));
  });
});
// 运行时彩色、停止时灰黑；阀门关到底的楼层支路没有水流（卡滞的阀门关不上，水照流）
FLOORS.forEach((_, i) => X.flowing(`f${i}`, (r) => r.q[i] > 0.001));
FCUS.forEach((fcus, i) => fcus.forEach((f) => X.running(f.g, (r) => r.terminalCooling[i])));


X.flowing("main",result=>result.pumpOn);
const FLOOR_CABINETS=[];
const engineering = new THREE.Group();
world.add(engineering);
const serviceZones=[];
const insulation=[];
FLOORS.forEach((floor,index)=>{
  const supplyHeight=floor+FLOOR_BRANCH.supplyHeight,returnHeight=floor+FLOOR_BRANCH.returnHeight;
  manualValve(engineering,[FLOOR_BRANCH.isolationX,supplyHeight,-2.8],"x",{scale:1.65});
  strainer(engineering,[FLOOR_BRANCH.strainerX,supplyHeight,-2.8],1.5);
  manualValve(engineering,[3.85,returnHeight,-1.9],"x",{scale:1.65});

  const jacket = new THREE.Group();
  engineering.add(jacket);
  cyl(jacket,0.12,0.38,[FLOOR_BRANCH.valveX,supplyHeight,-2.8],mat("#d8e0e1",{metal:0.25}),{axis:"x"});
  box(jacket,[0.04,0.2,0.24],[FLOOR_BRANCH.valveX-.15,supplyHeight,-2.8],mat("#677f87"));
  box(jacket,[0.04,0.2,0.24],[FLOOR_BRANCH.valveX+.15,supplyHeight,-2.8],mat("#677f87"));
  insulation.push(jacket);
  serviceZones.push(zone(engineering,[FLOOR_BRANCH.valveX,supplyHeight+0.25,-2.5],[.75,.8,1.1]));
  const ventX=HYDRONIC_BRANCHES[index].supplyEnd[0];
  cyl(engineering,0.045,0.2,[ventX,supplyHeight+0.22,-2.8],mat("#b39b61"));
  staticLine(engineering,[[ventX,supplyHeight,-2.8],[ventX,supplyHeight+0.15,-2.8]],SUP,0.028);
  for(const hangerX of [2.3,4.05]) {
    staticLine(engineering,[[hangerX,returnHeight-0.12,-2.9],[hangerX,returnHeight-0.12,-1.6]],"#61767e",0.024);
    staticLine(engineering,[[hangerX,returnHeight-0.12,-1.6],[hangerX,floor+3.1,-1.6]],"#61767e",0.016);
  }
  {
    const controllerCabinet=cabinet({at:[5.03,floor+.95,-.2],rotY:-Math.PI/2,w:.7,h:.8,d:.28,plate:["楼层阀门控制","FQ71A"],fly:true,fitout:true});
    fitCabinet(controllerCabinet,"floorValve");
    FLOOR_CABINETS.push(controllerCabinet);
    tag(controllerCabinet.g,`FQ71A-${index+1} · 楼层控制与供电`,[0,1.0,.15],"tag tag-near tag-node");
    staticLine(engineering,[[5.55,floor+1.75,2.55],[5.55,floor+1.8,2.55],[6.05,floor+1.8,2.7],[6.05,floor+2.95,2.7],[6.05,floor+2.95,-2.97],[FLOOR_BRANCH.valveX,floor+2.95,-2.97],[FLOOR_BRANCH.valveX,floor+2.82,-2.8]],"#35484e");
  }
});
X.flowing("drain",()=>false);
reviewPanel(X,{
  stories:STORIES,
  number:"07",modes:MODES,initial:INITIAL,section:true,
  events:[
    {id:"normal",name:"四层正常需求"},
    {id:"stuck",name:"3F 阀门卡开 · 撤销需求",state:{floors:[true,true,false,true]}},
    {id:"all-closed",name:"全部支路关闭 · 泵许可撤销",state:{floors:[false,false,false,false]}},
    {id:"sensor",name:"3F 压差信号失效",mode:2},
    {id:"reversed",name:"3F 正负取压反接",mode:2},
    {id:"strainer",name:"3F 阀位正常 · 支路堵塞"},
    {id:"partial",name:"仅 1F / 4F 有需求",state:{floors:[true,false,false,true]}}
  ],
  views:[
    {id:"overview",name:"整楼",position:[34,24,42],target:[-0.4,8.6,-0.6],title:"四层总支路供水",description:"B1 水冷主机与循环泵服务 4 层、8 台风盘。每层进水总阀位于两台风盘分流之前，统一控制该层供水。",checks:["关一层总阀，两台末端同时停供","其他层仍通水，流量按管网重新分配","全关闭撤销泵许可，最小流量另行设计"],source:"示意模型：定扬程 230 kPa，未接入现场数据"},
    {id:"module",name:"管道维护间",position:[7.7,9.8,3],target:[3.1,6.9,-2.5],title:"V-1 · 独立维护间内的楼层总阀",description:"客房 / 办公与管道维护间由实体隔墙分开，检修门朝公共侧。供水立管 → 隔断 → 过滤器 → 电动总阀 → 两台风盘；回水汇合后设置流量验证点。",checks:["总阀位于两个取水三通上游","执行器上置，前侧留出检修空间","吊架承重，执行器与控制器分开安装"],source:"GB 50243-2016 §9.3.10"},
    {id:"pressure",name:"取压关系",position:[6.3,8.8,2.1],target:[3.1,6.85,-2.25],title:"阀载 ΔP-1 · 受控段",description:"H 正压点在进水总阀下游、分流前；L 负压点在两台末端回水汇合后。阀载模块测量末端受控段，排除总阀压降；独立供回水温度探头仅测温。",checks:["对照流向检查取压侧，避免跨错阀门","自动调节达到上限仍不足时明确提示","流量才是平衡验收核心证据，温差辅助"],source:"控制逻辑示意；取压及传感器安装须现场复核"},
    {id:"service",name:"拆保温",position:[4.5,7.6,0.25],target:[FLOOR_BRANCH.valveX,6.9,-2.8],title:"V-1 · 可拆保温与检修",description:"进入此视角拆开保温罩，露出阀体、执行器和操作空间。点击「设备精看」检查法兰、贯穿螺栓和安装支架。",checks:["铭牌、反馈指示、手动操作位置可见","拆罩后可操作隔断与拆卸执行器","关闭隔断、泄压排水后才进行实际检修"],source:"GB 50243-2016 §10.3.2、§10.3.7"}
  ],
  onView:view=>{architecture.setInteriorCutaway(view!=="overview");maintenanceRooms.forEach(room=>room.setCutaway(false));X.setSection(view==="overview"?Infinity:7.29);serviceZones.forEach((shape,index)=>shape.visible=index===0&&view!=="overview");insulation.forEach((jacket,index)=>jacket.visible=!(index===0&&view==="service"));},
  onStory:(story,step)=>{
    serviceZones.forEach(shape=>{shape.visible=false;});
    insulation.forEach((jacket,index)=>{jacket.visible=!(["floor-isolation","floor-reopen","stuck"].includes(story.id)&&index===2);});
    if(!step){
      const baseline=solve({...X.state,valvePositions:null});
      X.state.valvePositions=[...baseline.actual];
      VALVES.forEach((pointer,index)=>{open[index]=baseline.actual[index];pointer.rotation.y=(1-open[index])*Math.PI/2;});
    }
  },
  boundary:"全部流量、压差、开度为稳态教学模型。控制模块 FQ71A 的连续调节能力尚未确认；通用执行器示意不构成型号选定。最小流量、失效位置和泵停机时序需设计确认。"
});
installEquipmentInspector(X, "valve");
installDiagnostic(X);
cabinetAccess(X,[[CAB,"阀门控制柜 · 柜内细节",3.8],...FLOOR_CABINETS.map((cabinet,index)=>[cabinet,`${index+1}F 管井控制箱`,FLOORS[index]+3.05])]);
installFloorControl(X,FLOORS,insulation,serviceZones,architecture);
installValveGuide(X,{architecture,floors:FLOORS,insulation,serviceZones,maintenanceRooms});
const reducedValveMotion=matchMedia("(prefers-reduced-motion: reduce)");
X.onBeforeFrame((delta,state)=>{if(reducedValveMotion.matches)state.valvePositions=null;advanceControl(state,delta);});
installValveTypePanel(X,{architecture,plant,cabinet:CAB,floors:FLOORS,bodies:valveBodies,actuatorGroups,branch:FLOOR_BRANCH,insulation});
X.start();
installBuildingViews(X,architecture,{floors:FLOORS,roof:17.45,kind:"valves"});
installConstruction(X,architecture,{kind:"valves",floors:FLOORS,roof:17.45,cabinets:{floor:FLOOR_CABINETS,plant:CAB},onSelect(){insulation.forEach(jacket=>{jacket.visible=false;});serviceZones.forEach(zone=>{zone.visible=false;});}});
