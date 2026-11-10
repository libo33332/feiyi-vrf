import { buildRoomFloor } from "./room-layout.js";
import { AIR_NODES } from "./air-paths.mjs";
import { THREE, SUP, RET, DRAIN, CABLE, building, ahu, ceilingFcu, pipe, tee, box, mat, label, inlineHeatMeter, drainRiser, valveBody, actuator } from "./kit/equipment.js";
import { TERMINAL_LAYOUT } from "./layout.mjs";
import { ahuWaterPaths } from "./hydronic-paths.mjs";
import { manualValve, zone, strainer, staticLine, nodeLabel } from "./engineering.js";
import { fitCabinet } from "./kit/cabinet-fitout.js";
import { sensorAsset, signalCable, sensorPulse } from "./kit/sensors.js";
import { buildVentilation } from "./ventilation.js";
import { createMaintenanceRoom } from "./maintenance-room.js";
import { buildSocketDevice } from "./socket-device.js";
import { bluetoothTemperature } from "./bluetooth-temperature.js";

export function buildTerminalScene(exhibit) {
  const {world}=exhibit;
  const floors=[0,3.3,6.6];
  const architecture=building(world,{floors:floors.map(elevation=>({y:elevation})),roof:9.9,b1:false,kind:"terminal"});
  [["1F · 组空与左侧电控间",0],["2F · 两间客房",3.3],["3F · 两间客房",6.6]].forEach(([name,elevation])=>label(world,name,[-1,elevation+.35,3.1],"tag tag-floor"));
  const ahuRoom=createMaintenanceRoom(world,{floor:0,left:-3.65,right:4.1,front:.4,wallSide:"right",name:"空调机房",ports:[{height:1.1,depth:-2.1,radius:.34}],door:2.8});
  const unit=ahu(world,TERMINAL_LAYOUT.ahu);
  unit.tagObj=exhibit.tag(unit.g,'组合式空调箱 · 变频改造 <b data-screen="ahu"></b>',[0,2.1,0],"tag tag-main");
  exhibit.focusable(unit.g,{dir:[.3,.4,1],dist:4.5,tag:unit.tagObj});
  const ventilation=buildVentilation(exhibit);
  pipe(world,[[-7.05,0,-2.8],[-7.05,9.32,-2.8]],.07,SUP);
  pipe(world,[[-7.25,9.2,-1.9],[-7.25,0,-1.9]],.07,RET);
  drainRiser(world,[-7.6,-2.2],9.08);
  label(world,"左侧设备间 · 供回水 / 排水",[-7.2,1.6,-2.4],"tag tag-dim");
  const waterPaths=ahuWaterPaths(unit.coil);
  // 一层方案要去掉的：黄色回水管、白色冷凝水管（建好后由 single-floor.js 的 stripRoofPipes 移除）
  const keep=fn=>fn(); // 冷热水管 2026-11-09 按用户要求加回来（冷凝水管仍去掉）
  const strip=fn=>{const n=world.children.length;fn();world.children.slice(n).forEach(c=>{c.userData.strip=true;});};
  keep(()=>pipe(world,waterPaths.supply,.036,SUP,{circuit:"ahu",gaps:[{at:[-.6,.6,-.75],length:.25}]})); // 蓝色供水管也去掉
  keep(()=>pipe(world,waterPaths.return,.036,RET,{circuit:"ahu",gaps:[{at:[-.55,1.2,-1.0],length:.27}]}));
  keep(()=>tee(world,[-7.05,.6,-2.8],SUP,.07));keep(()=>tee(world,[-7.25,.85,-1.9],RET,.07));
  let ahuValveTop,ahuValve;
  keep(()=>{ahuValveTop=valveBody(world,[-.55,1.2,-1.0],{along:"x",r:.036,length:.27});ahuValve=actuator(world,ahuValveTop);}); // 电动水阀去掉
  exhibit.tag(ahuValve.g,'AHU 水阀 <b data-screen="ahuValve"></b>',[0,.25,0],"tag tag-near tag-node");
  keep(()=>strainer(world,[-.6,.6,-.75]));
  for(const [index,point] of [unit.coil.sup,unit.coil.ret].entries()){
    let sensor;keep(()=>{sensor=sensorAsset(world,"immersion",[point[0],point[1]+.03,point[2]]);}); // 水管上的温度计随水管一起去掉
    exhibit.tag(sensor.group,'TT-AHU-'+(index===0?'S':'R')+' · 盘管水温 <b data-screen="'+(index===0?'ahuSupplyWater':'ahuReturnWater')+'"></b>',[0,.2,0],"tag tag-near tag-node");
  }
  for(const [kind,points] of [["SA",AIR_NODES.diffusers],["RA",AIR_NODES.returnGrilles]]){
    points.forEach((p,index)=>bluetoothTemperature(exhibit,world,[p[0]+.23,p[1]-.03,p[2]+.18],{code:'BT-'+kind+'-'+(201+index),screen:kind==="SA"?"supplyTemp":"returnTemp",scale:.48,title:kind==="SA"?"送入房间":"回至组空"}));
  }
  strip(()=>{pipe(world,[[.15,.28,-1.38],[.15,.28,-.38],[.15,.07,-.38],[.55,.07,-.38],[.55,.2,-.38],[.95,.12,-.38]],.035,DRAIN,{circuit:"ahuDrain"});
  box(world,[.36,.025,.36],[.95,.015,-.38],mat("#53666b"));
  nodeLabel(world,"AHU 水封 · 按负压复核",[.55,.44,-.2]);});
  const ahuAccess=zone(world,[1.7,.8,-.25],[2.1,1.5,1.2]);
  const cabinet=exhibit.cabinet({at:[-7.78,.5,.6],rotY:Math.PI/2,w:1.2,h:1.4,d:.34,fly:true,fitout:true});
  fitCabinet(cabinet,"terminal");
  const driveCanvas=document.createElement("canvas");driveCanvas.width=256;driveCanvas.height=96;
  const driveContext=driveCanvas.getContext("2d");
  const driveTexture=new THREE.CanvasTexture(driveCanvas);
  const driveDisplay=new THREE.Mesh(new THREE.PlaneGeometry(.041,.018),new THREE.MeshBasicMaterial({map:driveTexture}));
  driveDisplay.position.set(.32,.9084,.0136);cabinet.g.add(driveDisplay);
  let previousFrequency="";
  exhibit.onFrame((delta,result)=>{
    const frequency=result.fanHz.toFixed(1);
    if(frequency===previousFrequency)return;previousFrequency=frequency;
    driveContext.fillStyle="#cbd4c4";driveContext.fillRect(0,0,256,96);
    driveContext.fillStyle="#253d37";driveContext.font="bold 64px monospace";driveContext.textAlign="center";driveContext.fillText(frequency,128,72);
    driveTexture.needsUpdate=true;
  });

  exhibit.tag(cabinet.g,'FQ11 / 群控模块 · 本地变频控制 <b data-screen="fq12"></b>',[0,1.6,.2],"tag tag-near");
  exhibit.tag(cabinet.g,'VFD-101 · <b data-screen="vfd"></b>',[.32,.98,.1],"tag tag-near tag-node");
  signalCable(world,[[-8.1,.5,2.8],[-8.8,.5,2.8],[-8.8,2.98,2.7],[2.1,2.98,2.7],[2.1,2.98,-1.15],[2.1,.7,-1.15]],"#405b8e",.009);
  bluetoothTemperature(exhibit,world,[1.7,2.75,-3.65],{code:"BT-RA",screen:"returnTemp",duct:true});
  bluetoothTemperature(exhibit,world,[.25,6.25,2.35],{code:"BT-SA",screen:"supplyTemp",duct:true});
  const staticSensor=sensorAsset(world,"air-dp",[-2,6.18,2.62]);
  signalCable(world,[[-2.022,6.09,2.638],[-2.022,6.05,2.638],[-2.022,6.05,2.5]],"#aa6050");
  exhibit.tag(staticSensor.group,'PT-SA · 主管静压 <b data-screen="staticPressure"></b>',[0,.2,0],"tag tag-near tag-node");
  signalCable(world,[[-1.92,2.85,2.73],[-1.92,2.98,2.73],[-8.1,2.98,2.73],[-8.1,1.5,2.6]]);
  const co2=buildSocketDevice(world,[1.05,4.65,.4],{rotation:Math.PI/2});
  let previousCo2="";
  exhibit.onFrame((delta,result)=>{if(previousCo2!==result.screens.co2){previousCo2=result.screens.co2;co2.display(previousCo2);}});
  exhibit.tag(co2.group,'CO₂-01 · 2F 新风需求 <b data-screen="co2"></b>',[0,.18,0],"tag tag-near tag-node");
  const thermostat=exhibit.piece("F18G");thermostat.position.set(1.05,4.6,-.3);thermostat.rotation.y=Math.PI/2;thermostat.userData.permanent=true;thermostat.add(exhibit.product("F18G",1.6));
  exhibit.tag(thermostat,'F18G · 2F 新风需求 <b data-screen="f18lobby"></b>',[0,.3,0],"tag tag-near");
  const fanProof=sensorAsset(world,"air-dp",[2.35,1.5,-1.365],{scale:1.2});
  signalCable(world,[[2.323,1.392,-1.343],[2.1,1.3,-1.35],[2.1,1.2,-1.5]],"#aa6050");
  signalCable(world,[[2.376,1.392,-1.343],[2.5,1.4,-1.32],[.9,1.4,-1.32],[.9,1.2,-1.5]],"#436a8e");
  exhibit.tag(fanProof.group,'DPS-FAN · 运行证明 <b data-screen="fanProof"></b>',[0,.2,0],"tag tag-near tag-node");
  signalCable(world,[[2.43,1.5,-1.365],[2.43,2.98,-1.365],[-8.1,2.98,-1.365],[-8.1,2.98,2.6],[-8.1,1.5,2.6]]);
  const maintenanceRooms=[3.3,6.6].map((floor,index)=>createMaintenanceRoom(world,{floor,left:-8.1,right:-4.2,front:1.5,name:(index+2)+"F 设备维护间"}));
  const roomFloor=buildRoomFloor(exhibit);
  const linkageMarkers=[sensorPulse(world,[1.05,4.65,.4]),sensorPulse(world,ventilation.damperMotor,.2),sensorPulse(world,[2.35,1.5,-1.365]),sensorPulse(world,ahuValveTop,.19)];
  return {architecture,A:unit,CAB:cabinet,...roomFloor,maintenanceRooms,ahuRoom,ahuAccess,ahuValve,linkageMarkers};
}
