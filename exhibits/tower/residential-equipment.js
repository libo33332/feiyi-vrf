import { THREE, ceilingFcu, pipe, tee, SUP, RET, DRAIN, valveBody, actuator, box, mat } from "./kit/equipment.js";
import { buildSocketDevice } from "./socket-device.js";
import { companionEnabled } from "./residential-control.mjs";
export function installResidentialEquipment(exhibit,floors,{kind="terminal"}={}){
 const devices=[],fcus=[];
 floors.forEach((floor,index)=>{
  for(const [horizontal,suffix]of[[1.34,"01"],[-3.81,"02"]]){
   const sensor=buildSocketDevice(exhibit.world,[horizontal,floor+1.18,.05],{rotation:-Math.PI/2});
   const sensorTag=exhibit.tag(sensor.group,`插座传感器 · ${index+(kind==="tower"?1:2)}${suffix}`,[0,.28,.1],"tag tag-near");
   exhibit.focusable(sensor.group,{dir:[-.2,.1,-1],dist:.9,tag:sensorTag});devices.push(sensor);
  }
  const terminal=ceilingFcu(exhibit.world,[-6.35,floor,-2.65]);
  const air=exhibit.airFlow(terminal.outlet);
  const circuit="companion"+index;
  const source=kind==="tower"?[4.3,floor+2.66,1.6]:[4.3,floor+2.72,-2.8];
  const returnRiser=kind==="tower"?[4.6,floor+2.56,1.2]:[4.5,floor+2.6,-1.9];
  pipe(exhibit.world,[source,[4.3,floor+2.35,source[2]],[4.3,floor+2.35,.85],[2.35,floor+2.35,.85],[2.35,floor+2.88,.85],[-5.8,floor+2.88,.85],[-5.8,terminal.supPort[1],.85],[-5.8,terminal.supPort[1],terminal.supPort[2]],terminal.supPort],.022,SUP,{circuit,gaps:[{at:[2.98,floor+2.35,.85],length:.3}]});
  pipe(exhibit.world,[terminal.retPort,[-5.56,terminal.retPort[1],terminal.retPort[2]],[-5.56,floor+2.76,terminal.retPort[2]],[-5.56,floor+2.76,1.25],[4.6,floor+2.76,1.25],[returnRiser[0],floor+2.76,returnRiser[2]],returnRiser],.022,RET,{circuit});
  const top=valveBody(exhibit.world,[2.98,floor+2.35,.85],{along:"x",r:.022,length:.3});
  const drive=actuator(exhibit.world,top);
  tee(exhibit.world,source,SUP,.055);tee(exhibit.world,returnRiser,RET,.055);
  if(kind==="terminal")pipe(exhibit.world,[terminal.drain,[terminal.drain[0],floor+2.55,terminal.drain[2]],[terminal.drain[0],floor+2.55,1.6],[4.85,floor+2.5,1.6],[4.85,floor+2.5,-2.2]],.02,DRAIN,{circuit:circuit+"Drain"});
  const thermostat=exhibit.piece("F18G");thermostat.position.set(-3.81,floor+1.3,-.45);thermostat.rotation.y=-Math.PI/2;thermostat.userData.permanent=true;thermostat.add(exhibit.product("F18G",1.6));
  const label=exhibit.tag(terminal.g,`FCU-${index+(kind==="tower"?1:2)}02 · 第二间房`,[0,.2,.3],"tag tag-near");
  exhibit.focusable(terminal.g,{dir:[.4,.6,1],dist:3,tag:label});
  exhibit.flowing(circuit,(result,state)=>kind==="tower"?result.rooms[index]:companionEnabled(state,index));
  exhibit.flowing(circuit+"Drain",(result,state)=>companionEnabled(state,index));
  fcus.push({terminal,drive,air,index});
 });
 exhibit.onFrame((delta,result,state,transitionDelta)=>{
  fcus.forEach(({terminal,drive,air,index})=>{const on=kind==="tower"?result.rooms[index]:companionEnabled(state,index);air(delta,on?1:0);terminal.detail.spin(delta,on);drive.pointer.rotation.y=on?0:Math.PI/2;terminal.led.material.emissiveIntensity=on?2:0;});
 });
 if(kind==="terminal"){
  const control=document.createElement("details");control.className="room-power-card";control.innerHTML='<summary>第二间客房 · 独立温控</summary><p>两间房各自有风盘、支路阀和插座供电测点。</p>'+floors.map((floor,index)=>'<div class="room-power-row"><span>'+String(index+2)+'02 客房</span><button type="button" data-companion="'+index+'" aria-pressed="true">启用</button></div><label class="companion-setpoint">设定 <output data-companion-value="'+index+'">24 ℃</output><input type="range" aria-label="'+String(index+2)+'02 房温度设定" min="18" max="28" value="24" step="1" data-companion-setpoint="'+index+'"></label>').join("")+'<small>插座传感器为通用外形；F18G 本地温控与风盘保护独立保留。</small>';
  document.querySelector("[data-panel]").insertBefore(control,document.querySelector(".presentation-details"));
  control.addEventListener("click",event=>{const button=event.target.closest("button");if(!button)return;document.dispatchEvent(new Event("inspect-cabinet"));const index=Number(button.dataset.companion);exhibit.state.companionEnabled??=[true,true];exhibit.state.companionEnabled[index]=!exhibit.state.companionEnabled[index];const enabled=exhibit.state.companionEnabled[index];button.textContent=enabled?"启用":"停用";button.setAttribute("aria-pressed",String(enabled));});
  control.addEventListener("input",event=>{const input=event.target.closest("[data-companion-setpoint]");if(!input)return;document.dispatchEvent(new Event("inspect-cabinet"));const index=Number(input.dataset.companionSetpoint);exhibit.state.companionSetpoints??=[24,24];exhibit.state.companionSetpoints[index]=Number(input.value);control.querySelector('[data-companion-value="'+index+'"]').textContent=input.value+" ℃";});
 }
 return {devices,fcus};
}
