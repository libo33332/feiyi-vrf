import { buildChilledWaterRisers, electricValve } from "./hydronic-headers.js";
import {plantWaterRoutes,PLANT_LAYOUT} from './plant-layout.mjs';
import {strainer} from './engineering.js';
import { THREE, box, cyl, mat, pipe, SUP, RET, COOL_S, COOL_R, chiller, pump, coolingTower, valveBody, actuator } from "./kit/equipment.js";
import { architecturalSign } from "./architecture.js";

export function engineeringValve(parent,position,{kind="globe",scale=1,color="#427f80"}={}){
 const group=new THREE.Group();group.position.set(...position);group.scale.setScalar(scale);group.name="valve-type-"+kind;parent.add(group);
 const body=mat(color,{metal:.45,rough:.38}),steel=mat("#b0bdba",{metal:.75,rough:.3}),dark=mat("#3c5157",{rough:.6});
 const bodyLength=kind==="globe"?.3:.43;
 cyl(group,.075,bodyLength,[0,0,0],body,{axis:"x",segments:32});
 for(const side of [-1,1]){
  cyl(group,.123,.035,[side*(bodyLength/2-.0175),0,0],steel,{axis:"x",segments:32});
  for(let bolt=0;bolt<6;bolt++){const angle=bolt*Math.PI/3;cyl(group,.011,.047,[side*(bodyLength/2-.0175),Math.cos(angle)*.103,Math.sin(angle)*.103],dark,{axis:"x",segments:6});}
 }
 const moving=new THREE.Group();group.add(moving);
 if(kind==="check"){
  cyl(group,.103,.22,[0,0,0],body,{axis:"x",segments:32});
  box(group,[.18,.042,.15],[0,.1,0],steel);
  const flap=cyl(moving,.063,.016,[0,0,0],mat("#af8a45",{metal:.55}),{axis:"x",segments:24});
  group.userData.description="止回阀：泵出口防倒流";
 }else if(kind==="ball"){
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.1,24,16),body);group.add(sphere);
  cyl(group,.022,.17,[0,.13,0],steel,{segments:16});
  box(moving,[.27,.034,.045],[.1,.22,0],mat("#356d9d"));
 }else if(kind==="butterfly"){
  cyl(group,.115,.075,[0,0,0],body,{axis:"x",segments:32});
  cyl(group,.024,.21,[0,.17,0],steel,{segments:16});
  box(group,[.26,.15,.21],[0,.345,0],mat("#c5a05c",{rough:.5}));
  box(moving,[.16,.018,.025],[0,.432,0],dark);
 }else{
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.105,24,16),body);sphere.scale.set(1.3,1,1);group.add(sphere);
  cyl(group,.065,.11,[0,.105,0],body,{segments:24});
  cyl(moving,.019,.20,[0,.22,0],steel,{segments:16});
  if(kind==="balance"){
   const wheel=new THREE.Mesh(new THREE.TorusGeometry(.105,.012,8,32),dark);wheel.rotation.x=Math.PI/2;wheel.position.y=.30;moving.add(wheel);
   for(let spoke=0;spoke<3;spoke++){const beam=box(moving,[.2,.018,.014],[0,.30,0],dark);beam.rotation.y=spoke*Math.PI/3;}
   for(const side of [-1,1])cyl(group,.013,.075,[side*.13,.12,.04],mat("#aa8b53"),{segments:12});
  }else{
   for(const side of [-1,1])box(group,[.027,.22,.05],[side*.1,.22,0],steel);
   box(group,[.27,.18,.22],[0,.40,0],mat("#e1e7df",{rough:.52}));
   box(group,[.14,.06,.012],[0,.405,.116],dark);
  }
 }
 return {group,moving,set(open){if(kind==="globe")moving.position.y=.07*open;else if(kind==="check")moving.rotation.z=-Math.PI*.35*open;else moving.rotation.y=(1-open)*Math.PI/2;}};
}

export function buildValvePlant(exhibit,roof){
 const units=PLANT_LAYOUT.chillers.map((position,index)=>{
  const plant=chiller(exhibit.world,position);
  const chilledPump=pump(exhibit.world,PLANT_LAYOUT.chilledPumps[index]);
  const coolingPump=pump(exhibit.world,PLANT_LAYOUT.coolingPumps[index],{length:1.3});
  plant.g.name='CH-0'+(index+1);chilledPump.g.name='CHWP-0'+(index+1);coolingPump.g.name='CWP-0'+(index+1);
  box(exhibit.world,[3.7,.16,1.75],[position[0],.08,position[2]],mat("#9aa9a5",{rough:.95}));
  const label=exhibit.tag(plant.g,`CH-0${index+1} · 水冷冷水机组`,[0,1.8,0],"tag tag-plant tag-chiller");
  exhibit.tag(chilledPump.g,`CHWP-0${index+1} · 冷冻泵`,[0,1.02,.3],"tag tag-plant tag-pump");
  exhibit.tag(coolingPump.g,`CWP-0${index+1} · 冷却泵`,[0,1.02,.3],"tag tag-plant tag-pump");
  exhibit.running(plant.g,result=>result.bankRunning[index],{on:"#3d9689"});
  for(const device of [chilledPump,coolingPump])exhibit.running(device.g,result=>result.bankRunning[index],{on:"#3c7fa2"});
  return {plant,chilledPump,coolingPump,label,valves:[],checks:[]};
 });
 const tower=coolingTower(exhibit.world,[-4.7,roof+.16,-1.7]);
 const routes=plantWaterRoutes(units,tower,roof);
 const colors={chilledSupply:SUP,chilledReturn:RET,coolingSupply:COOL_S,coolingReturn:COOL_R};
 const commonSupply=electricValve(exhibit.world,PLANT_LAYOUT.supplyIsolation);
 commonSupply.group.name='XV-S';
 const commonReturn=buildChilledWaterRisers(exhibit);
 routes.common.forEach(route=>{
  pipe(exhibit.world,route.points,route.radius,colors[route.network],{circuit:"main",gaps:route.id==='supply-main'?[{at:PLANT_LAYOUT.supplyIsolation,length:.43}]:[]});
 });
 routes.branches.forEach((branchRoutes,index)=>{
  const unit=units[index];
  branchRoutes.forEach(route=>{
   const gaps=[...(route.valves??[]).map(valve=>({at:valve.at,length:.43})),...(route.checks??[]).map(at=>({at,length:.43})),...(route.strainers??[]).map(at=>({at,length:.324}))];
   const color=colors[route.network]??(route.network.startsWith('chilled')?RET:COOL_S);
   pipe(exhibit.world,route.points,route.radius,color,{circuit:'plant-bank-'+index,gaps});
   for(const [valveIndex,definition]of(route.valves??[]).entries()){
    const valve=electricValve(exhibit.world,definition.at,definition.along);
    valve.group.name=route.id+'-XV-'+valveIndex;
    exhibit.tag(exhibit.world,definition.role+' · 电动隔离',definition.at.map((value,axis)=>value+(axis===1?.58:0)),'tag tag-near tag-plant');
    unit.valves.push(valve);
   }
   for(const point of route.checks??[])unit.checks.push(engineeringValve(exhibit.world,point,{kind:'check'}));
   for(const point of route.strainers??[])strainer(exhibit.world,point,1.2);
  });
  exhibit.flowing('plant-bank-'+index,result=>result.bankRunning[index]);
 });
 exhibit.tag(commonSupply.group,'XV-S · 总供水电动隔离',[0,.58,.15],'tag tag-plant tag-riser');
 architecturalSign(exhibit.world,"主备机组 / 电动隔离 / 泵组变频",[-1.8,.24,3.27],4);
 let previous='';
 exhibit.onFrame((delta,result,state)=>{
  commonSupply.set(state.plantIsolated?0:1);commonReturn.set(state.plantIsolated?0:1);
  units.forEach((unit,index)=>{
   unit.valves.forEach(valve=>valve.set(Number(result.bankOpen[index])));
   unit.checks.forEach(check=>check.set(Number(result.bankRunning[index])));
  });
  tower.rotor.rotation.y+=result.pumpOn?delta*5:0;
  const next=JSON.stringify([result.bankRunning,result.bankOpen]);
  if(next!==previous){
   previous=next;
   units.forEach((unit,index)=>{unit.label.element.textContent=`CH-0${index+1} · ${result.bankRunning[index]?'运行':result.bankOpen[index]?'阀开 · 待启':'备用 · 隔离'}`;});
  }
 });
 return {units,routes,plant:units[0].plant,ready:Promise.all(units.flatMap(unit=>[unit.plant.ready,unit.chilledPump.ready,unit.coolingPump.ready]))};
}

export function installValveTypePanel(exhibit,{architecture,plant,cabinet,floors,bodies,actuatorGroups,branch,insulation}){
 const controls=actuatorGroups.map((group,index)=>({group,set(){}}));
 const controlLabels=actuatorGroups.map(group=>group.userData.tag);
 const balance=floors.map(floor=>{
   const group=new THREE.Group();group.position.set(2.55,floor+branch.returnHeight,-1.9);exhibit.world.add(group);
   const top=valveBody(group,[0,0,0],{along:"x",r:.036,length:.429}),drive=actuator(group,top);
   return {group,set(value){drive.pointer.rotation.y=(1-value)*Math.PI/2;}};
 });
 const balanceLabels=balance.map((valve,index)=>exhibit.tag(valve.group,`CV-R${index+1} · 回水调节 <b data-screen="balance${index}"></b>`,[-.35,.73,.45],"tag tag-near tag-balance"));
 const card=document.createElement("section");card.className="valve-type-card";
 card.innerHTML='<h3>阀门类型与用途</h3><nav><button type="button" data-valve-purpose="switch">B1 水路</button><button type="button" data-valve-purpose="control">连续调节</button><button type="button" data-valve-purpose="balance">平衡调试</button><button type="button" data-valve-purpose="check">检修 / 止回</button><button type="button" data-plant-cabinet>六路变频柜</button></nav><p data-valve-purpose-note></p><button type="button" data-plant-isolation>关闭机组隔离阀</button><div data-duty-controls><button type="button" data-plant-duty>切换至备用组</button><p data-duty-status></p><label>循环泵频率 · 模拟 <output data-pump-frequency>50 Hz</output><input data-pump-frequency-input aria-label="循环泵频率" type="range" min="35" max="50" value="50" step="1"></label><small>六路驱动对应两台主机、四台水泵。主机驱动为厂家配套示意；旁通、最小流量和现场时序需按机组选型。</small></div><label data-regulation-target hidden>受控段压差目标 <output>60 kPa</output><input aria-label="调节阀压差目标" type="range" min="25" max="75" value="60" step="5"></label><small>阀体与执行机构为通用结构示意。开关型只作隔离；连续调节需匹配调节型执行机构。</small>';
 document.querySelector("[data-panel]").prepend(card);
 const notes={switch:"两台主机、两台冷冻泵、两台冷却泵组成 A/B 两组，一用一备。备用组支路电动阀关闭；切换时先停机停泵，再关闭原组、打开备用组，最后恢复供水。",control:"楼层电动调节阀按压差反馈连续改变开度；阀位指示、指令与估算流量同步变化。",balance:"调试时进水电动阀保持全开，回水电动调节阀设定各层流量；调定后保持开度。压差模式下回水阀保持全开。",check:"四台泵入口均有电动隔离和 Y 过滤器，出口设止回与电动隔离；两台主机蒸发器、冷凝器两侧均可电动隔离。止回阀保持自动防倒流，低位泄水仍由检修人员操作。"};
 const isolationButton=card.querySelector("[data-plant-isolation]");
 let activeMode=exhibit.state.mode;
 function showPurpose(purpose){
  card.querySelector("[data-valve-purpose-note]").textContent=notes[purpose]||"楼层总阀按需求开关，结合指令、阀位核对执行，支路估算流量辅助说明；供回水均采用通用电动调节阀。";
  card.querySelector("[data-regulation-target]").hidden=purpose!=="control";
  isolationButton.hidden=purpose!=="switch";
  card.querySelector("[data-duty-controls]").hidden=purpose!=="switch";
  card.querySelectorAll("[data-valve-purpose]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.valvePurpose===purpose)));
 }
 function choose(purpose){
  document.dispatchEvent(new Event("close-installation"));document.dispatchEvent(new Event("inspect-cabinet"));
  showPurpose(purpose);
  const floorView=purpose==="control"||purpose==="balance";
  insulation.forEach(jacket=>{jacket.visible=!floorView;});
  architecture.setInteriorCutaway(floorView);
  document.body.dataset.buildingView=floorView?"rooms":"plant";
  document.querySelectorAll(".building-navigation [data-building-view]").forEach((button,index)=>button.setAttribute("aria-pressed",String(index===(floorView?1:2))));
  exhibit.setMode(purpose==="control"?2:purpose==="balance"?3:1);
  activeMode=exhibit.state.mode;
  exhibit.setSection(floorView?floors[0]+3.06:3.8);
  exhibit.setLabelFilter(object=>floorView?[...object.element.querySelectorAll("[data-screen]")].some(element=>["v0","dp0","balance0","ts0","tr0"].includes(element.dataset.screen)):object.element.matches(purpose==="switch"?'.tag-riser, .tag-chiller':'.tag-pump, .tag-chiller'));
  exhibit.setView(floorView?[6.9,floors[0]+5.2,2.8]:purpose==="switch"?[11,9,22]:[9,9,12],floorView?[3.1,floors[0]+2.5,-2.2]:purpose==="switch"?[-1.7,1.5,.1]:[-1.5,1.2,-1.1]);
 }
 card.addEventListener("click",event=>{const purpose=event.target.closest("[data-valve-purpose]");if(purpose)choose(purpose.dataset.valvePurpose);});
 isolationButton.addEventListener("click",()=>{document.dispatchEvent(new Event("inspect-cabinet"));exhibit.state.plantIsolated=!exhibit.state.plantIsolated;isolationButton.textContent=exhibit.state.plantIsolated?"打开机组隔离阀":"关闭机组隔离阀";isolationButton.setAttribute("aria-pressed",String(Boolean(exhibit.state.plantIsolated)));});
 card.querySelector("[data-regulation-target] input").addEventListener("input",event=>{exhibit.state.dpSetpoint=Number(event.target.value);card.querySelector("[data-regulation-target] output").textContent=event.target.value+" kPa";});
 card.querySelector("[data-plant-cabinet]").addEventListener("click",()=>{document.dispatchEvent(new Event("inspect-cabinet"));exhibit.setSection(3.8);cabinet.inspect();});
 const dutyButton=card.querySelector("[data-plant-duty]");
 dutyButton.addEventListener("click",()=>{
  if(exhibit.state.plantTransition)return;
  const target=1-(exhibit.state.plantDuty??0);
  exhibit.state.motion=true;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){exhibit.state.plantDuty=target;}
  else exhibit.state.plantTransition={target,elapsed:0};
 });
 card.querySelector("[data-pump-frequency-input]").addEventListener("input",event=>{exhibit.state.pumpHz=Number(event.target.value);});
 showPurpose(activeMode===2?"control":activeMode===3?"balance":"switch");
 exhibit.onFrame((delta,result,state)=>{
  if(state.mode!==activeMode){activeMode=state.mode;showPurpose(activeMode===2?"control":activeMode===3?"balance":null);}
  const pressureTarget=state.dpSetpoint??60;
  card.querySelector("[data-regulation-target] input").value=pressureTarget;
  card.querySelector("[data-regulation-target] output").textContent=pressureTarget+" kPa";
  card.querySelector("[data-pump-frequency]").textContent=(state.pumpHz??50)+" Hz";
  card.querySelector("[data-pump-frequency-input]").value=state.pumpHz??50;
  const transition=state.plantTransition;
  dutyButton.disabled=Boolean(transition);
  dutyButton.textContent=transition?"主备切换中…":"切换至 "+((state.plantDuty??0)===0?"B":"A")+" 组";
  card.querySelector("[data-duty-status]").textContent=transition?transition.elapsed<1?"① 撤销主机和泵运行许可":transition.elapsed<2?"② 关闭原组电动隔离阀":"③ 打开备用组，准备恢复运行":result.pumpOn?((state.plantDuty??0)===0?"A 组运行 · B 组备用隔离":"B 组运行 · A 组备用隔离"):"两组停机 · 等待运行许可";
  isolationButton.textContent=state.plantIsolated?"打开机组隔离阀":"关闭机组隔离阀";
  isolationButton.setAttribute("aria-pressed",String(Boolean(state.plantIsolated)));
  controls.forEach((control,index)=>{controlLabels[index].userData.hidden=false;balanceLabels[index].userData.hidden=false;control.group.visible=true;control.set(state.mode===3?Number(state.floors[index]):result.actual[index]);bodies[index].group.visible=true;actuatorGroups[index].visible=true;balance[index].set(state.mode===3?result.actual[index]:1);});
 });
}
