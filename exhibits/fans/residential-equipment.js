import { bluetoothTemperature } from "./bluetooth-temperature.js";
import { THREE, ceilingFcu, pipe, tee, SUP, RET, DRAIN, valveBody, actuator, box, mat } from "./kit/equipment.js";
import { buildSocketDevice } from "./socket-device.js";
import { companionEnabled } from "./residential-control.mjs";
export function installResidentialEquipment(exhibit,floors,{kind="terminal"}={}){
 const devices=[],fcus=[];
 floors.forEach((floor,index)=>{
  for(const [horizontal,suffix]of[[-4.1,"01"],[1.05,"02"]]){
   const sensor=buildSocketDevice(exhibit.world,[horizontal,floor+1.18,.05],{rotation:Math.PI/2});
   const sensorTag=exhibit.tag(sensor.group,`蓝牙温度 · 插座供电 · ${index+(kind==="tower"?1:2)}${suffix}`,[0,.28,.1],"tag tag-near");
   exhibit.focusable(sensor.group,{dir:[-.2,.1,-1],dist:.9,tag:sensorTag});devices.push({sensor,index});
  }
  const terminal=ceilingFcu(exhibit.world,[3.6,floor,-2.65]);
  const air=exhibit.airFlow(terminal.outlet);
  const circuit="companion"+index;
  const source=[-7.05,floor+2.72,-2.8];
  const returnRiser=[-7.25,floor+2.6,-1.9];
  pipe(exhibit.world,[source,[-7.05,floor+2.35,source[2]],[-7.05,floor+2.35,.85],[-5.1,floor+2.35,.85],[-5.1,floor+2.88,.85],[4.15,floor+2.88,.85],[4.15,terminal.supPort[1],.85],[4.15,terminal.supPort[1],terminal.supPort[2]],terminal.supPort],.022,SUP,{circuit,gaps:[{at:[-5.73,floor+2.35,.85],length:.3}]});
  pipe(exhibit.world,[terminal.retPort,[4.4,terminal.retPort[1],terminal.retPort[2]],[4.4,floor+2.76,terminal.retPort[2]],[4.4,floor+2.76,1.25],[-7.25,floor+2.76,1.25],[returnRiser[0],floor+2.76,returnRiser[2]],returnRiser],.022,RET,{circuit});
  const top=valveBody(exhibit.world,[-5.73,floor+2.35,.85],{along:"x",r:.022,length:.3});
  const drive=actuator(exhibit.world,top);
  tee(exhibit.world,source,SUP,.055);tee(exhibit.world,returnRiser,RET,.055);
  if(kind==="terminal")pipe(exhibit.world,[terminal.drain,[terminal.drain[0],floor+2.55,terminal.drain[2]],[terminal.drain[0],floor+2.55,1.6],[-7.6,floor+2.5,1.6],[-7.6,floor+2.5,-2.2]],.02,DRAIN,{circuit:circuit+"Drain"});
  const thermostat=exhibit.piece("F18G");thermostat.position.set(1.05,floor+1.3,-.45);thermostat.rotation.y=Math.PI/2;thermostat.userData.permanent=true;thermostat.add(exhibit.product("F18G",1.6));
  bluetoothTemperature(exhibit,exhibit.world,[3.6,floor+2.53,-2.0],{code:"BT-"+(index+2)+"02",screen:"companionTemp"+index});
  const label=exhibit.tag(terminal.g,`FCU-${index+(kind==="tower"?1:2)}02 · 第二间房`,[0,.2,.3],"tag tag-near");
  exhibit.focusable(terminal.g,{dir:[.4,.6,1],dist:3,tag:label});
  exhibit.flowing(circuit,(result,state)=>kind==="tower"?result.rooms[index]:companionEnabled(state,index));
  exhibit.flowing(circuit+"Drain",(result,state)=>companionEnabled(state,index));
  fcus.push({terminal,drive,air,index});
 });
 exhibit.onFrame((delta,result,state,transitionDelta)=>{
  devices.forEach(({sensor,index})=>sensor.reading(result.roomTemperatures[index],result.bluetoothOnline));
  fcus.forEach(({terminal,drive,air,index})=>{const on=kind==="tower"?result.rooms[index]:companionEnabled(state,index);air(delta,on?1:0);terminal.detail.spin(delta,on);drive.pointer.rotation.y=on?0:Math.PI/2;terminal.led.material.emissiveIntensity=on?2:0;});
 });
 if(kind==="terminal"){
  const control=document.createElement("details");control.className="room-power-card";control.innerHTML='<summary>第二间客房 · 独立温控</summary><p>两间房各自有风盘、支路水阀和蓝牙温度测点。</p>'+floors.map((floor,index)=>'<div class="room-power-row"><span>'+String(index+2)+'02 客房 <output data-companion-status="'+index+'">供冷</output></span><button type="button" data-companion="'+index+'" aria-pressed="true">启用</button></div><label class="companion-setpoint">设定 <output data-companion-value="'+index+'">24 ℃</output><input type="range" aria-label="'+String(index+2)+'02 房温度设定" min="18" max="28" value="24" step="1" data-companion-setpoint="'+index+'"></label>').join("")+'<small>室内温度通过蓝牙上报，插座仅提供电源；F18G 本地温控与风盘保护独立保留。</small>';
  document.querySelector("[data-panel]").insertBefore(control,document.querySelector(".presentation-details"));
  control.addEventListener("click",event=>{const button=event.target.closest("button");if(!button)return;document.dispatchEvent(new Event("inspect-cabinet"));const index=Number(button.dataset.companion);exhibit.state.companionEnabled??=[true,true];exhibit.state.companionEnabled[index]=!exhibit.state.companionEnabled[index];const enabled=exhibit.state.companionEnabled[index];button.textContent=enabled?"启用":"停用";button.setAttribute("aria-pressed",String(enabled));});
  exhibit.onFrame((delta,result,state)=>floors.forEach((floor,index)=>{control.querySelector('[data-companion-status="'+index+'"]').textContent=companionEnabled(state,index)?"供冷 · 风机运行":"停供 · 风机停止";}));
  control.addEventListener("input",event=>{const input=event.target.closest("[data-companion-setpoint]");if(!input)return;document.dispatchEvent(new Event("inspect-cabinet"));const index=Number(input.dataset.companionSetpoint);exhibit.state.companionSetpoints??=[24,24];exhibit.state.companionSetpoints[index]=Number(input.value);control.querySelector('[data-companion-value="'+index+'"]').textContent=input.value+" ℃";});
 }
 return {devices,fcus};
}
